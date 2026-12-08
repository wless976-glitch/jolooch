import { createCar, stepCar, type DriveInput } from './carPhysics';
import {
  LANE_LINE,
  LEFT_LANE,
  RIGHT_LANE,
  ROAD_HALF_WIDTH,
  type GameStatus,
  type Indicator,
  type Mistake,
} from './constants';
import { blockedFrom, COURSE, isInRange } from './laneCourse';
import type { createLaneTraffic } from './laneTraffic';
import { locate, type Track } from './track';

type Traffic = ReturnType<typeof createLaneTraffic>;
type Lane = 'left' | 'right';

const WALL_OFFSET = ROAD_HALF_WIDTH + 0.3;
// The car has changed lanes once its centre is this far past the lane line.
const LANE_HYSTERESIS = 0.35;
const SIGNAL_SECONDS = 2;
const INDICATOR_OFF_SECONDS = 5;
const STRADDLE_SECONDS = 4;
const STRADDLE_RANGE = 0.8;
const SPEED_TOLERANCE_KMH = 3;
const SPEEDING_SECONDS = 1;
const KEEP_RIGHT_SECONDS = 10;
const CENTRE_LINE = 0.3;
// A same-direction car this close behind (closing in) or ahead blocks a lane change.
const GAP_BEHIND = 14;
const GAP_AHEAD = 6;

const COAST_INPUT: DriveInput = {
  throttle: false,
  brake: true,
  left: false,
  right: false,
  handbrake: false,
};

const MISTAKES = {
  noSignal: { text: 'Эгнээ солихдоо дохио өгөөгүй', penalty: 20 },
  wrongSignal: { text: 'Буруу тийш дохио өгч эгнээ сольсон', penalty: 20 },
  lateSignal: { text: 'Дохиог хэт хожуу асаасан (2 секундээс өмнө асаах ёстой)', penalty: 10 },
  noGap: { text: 'Шилжих эгнээгээр ирж буй машинд зам тавьж өгөөгүй', penalty: 25 },
  solidLine: { text: 'Үргэлжилсэн шугам давж эгнээ сольсон', penalty: 30 },
  centreLine: { text: 'Төв шугам давж эсрэг урсгал руу гарсан', penalty: 30 },
  straddle: { text: 'Хоёр эгнээний дунд удаан явсан', penalty: 10 },
  indicatorOn: { text: 'Эгнээ сольсны дараа дохиогоо унтраагаагүй', penalty: 5 },
  speeding: { text: 'Хурд хэтрүүлсэн (60 км/ц)', penalty: 10 },
  keepRight: { text: 'Баруун эгнээ чөлөөтэй байхад зүүн эгнээгээр явсан', penalty: 10 },
} as const;

type MistakeId = keyof typeof MISTAKES;

export function createLaneTest(track: Track, traffic: Traffic) {
  const car = createCar();
  const state = {
    status: 'ready' as GameStatus,
    timeLeft: COURSE.timeLimit,
    countdown: 3,
    elapsed: 0,
    index: 0,
    lateral: COURSE.startLateral,
    isOffRoad: false,
    lane: 'right' as Lane,
    indicator: null as Indicator,
    indicatorSince: 0,
    lastChangeAt: -Infinity,
    laneChanges: 0,
    crashReason: '',
  };
  const mistakes: Mistake[] = [];
  const flagged = new Set<string>();
  const timers = { straddle: 0, speeding: 0, keepRight: 0 };
  // Each new stretch over the limit is its own episode, so it is counted again.
  let speedingEpisode = 0;

  const distance = () => state.index * track.spacing;
  const score = () => Math.max(0, 100 - mistakes.reduce((sum, m) => sum + m.penalty, 0));

  // Records a mistake once per episode (the episode id defaults to the mistake id).
  const record = (id: MistakeId, episode: string = id) => {
    if (flagged.has(episode)) return;
    flagged.add(episode);
    mistakes.push({ id: episode, ...MISTAKES[id], at: state.elapsed });
  };

  const placeAtStart = () => {
    const index = Math.round(COURSE.start / track.spacing);
    const { pos, fwd, right } = track.samples[index];
    car.x = pos.x + right.x * COURSE.startLateral;
    car.z = pos.z + right.z * COURSE.startLateral;
    car.heading = Math.atan2(fwd.x, fwd.z);
    car.speed = 0;
    car.steer = 0;
    state.index = index;
    state.lateral = COURSE.startLateral;
  };

  const reset = () => {
    placeAtStart();
    traffic.reset(COURSE.start);
    mistakes.length = 0;
    flagged.clear();
    speedingEpisode = 0;
    Object.assign(timers, { straddle: 0, speeding: 0, keepRight: 0 });
    Object.assign(state, {
      timeLeft: COURSE.timeLimit,
      countdown: 3,
      elapsed: 0,
      isOffRoad: false,
      lane: 'right',
      indicator: null,
      indicatorSince: 0,
      lastChangeAt: -Infinity,
      laneChanges: 0,
      crashReason: '',
    });
  };

  const toggleIndicator = (side: 'left' | 'right') => {
    state.indicator = state.indicator === side ? null : side;
    state.indicatorSince = state.elapsed;
  };

  const drive = (input: DriveInput, dt: number) => {
    stepCar(car, input, dt, state.isOffRoad);
    const spot = locate(track, car.x, car.z, state.index);
    state.index = spot.index;
    state.lateral = spot.lateral;
    state.isOffRoad = Math.abs(spot.lateral) > ROAD_HALF_WIDTH;
    if (Math.abs(state.lateral) <= WALL_OFFSET) return;
    const push = state.lateral - Math.sign(state.lateral) * WALL_OFFSET;
    const { right } = track.samples[state.index];
    car.x -= right.x * push;
    car.z -= right.z * push;
    car.speed *= 0.95;
  };

  // Judges the moment the car's centre crosses into the other lane of our direction.
  const judgeLaneChange = (to: Lane) => {
    const at = distance();
    const episode = `change-${state.laneChanges}`;
    if (state.indicator !== to) {
      record(state.indicator ? 'wrongSignal' : 'noSignal', `${episode}-signal`);
    } else if (state.elapsed - state.indicatorSince < SIGNAL_SECONDS) {
      record('lateSignal', `${episode}-signal`);
    }
    if (isInRange(COURSE.solidLine, at)) record('solidLine', `${episode}-solid`);
    const lane = to === 'left' ? LEFT_LANE : RIGHT_LANE;
    const isCutOff = traffic.carsInLane(lane, at).some(
      ({ gap, speed }) =>
        (gap < 0 && gap > -GAP_BEHIND && speed > car.speed - 1) ||
        (gap >= 0 && gap < GAP_AHEAD),
    );
    if (isCutOff) record('noGap', `${episode}-gap`);
    state.laneChanges += 1;
    state.lastChangeAt = state.elapsed;
  };

  const trackLane = () => {
    const { lateral } = state;
    if (state.lane === 'right' && lateral < LANE_LINE - LANE_HYSTERESIS) {
      judgeLaneChange('left');
      state.lane = 'left';
    } else if (state.lane === 'left' && lateral > LANE_LINE + LANE_HYSTERESIS) {
      judgeLaneChange('right');
      state.lane = 'right';
    }
  };

  const judgeDriving = (dt: number) => {
    const at = distance();
    const speedKmh = Math.abs(car.speed) * 3.6;

    if (state.lateral < CENTRE_LINE) record('centreLine', `centre-${state.laneChanges}`);

    const isStraddling = Math.abs(state.lateral - LANE_LINE) < STRADDLE_RANGE;
    timers.straddle = isStraddling && speedKmh > 5 ? timers.straddle + dt : 0;
    if (timers.straddle > STRADDLE_SECONDS) record('straddle', `straddle-${state.laneChanges}`);

    const isOver = speedKmh > COURSE.speedLimit + SPEED_TOLERANCE_KMH;
    timers.speeding = isOver ? timers.speeding + dt : 0;
    const episode = `speeding-${speedingEpisode}`;
    if (speedKmh <= COURSE.speedLimit && flagged.has(episode)) speedingEpisode += 1;
    if (timers.speeding > SPEEDING_SECONDS) record('speeding', episode);

    const sinceChange = state.elapsed - state.lastChangeAt;
    const isStillOn = state.indicator !== null && state.indicatorSince <= state.lastChangeAt;
    if (isStillOn && sinceChange > INDICATOR_OFF_SECONDS) {
      record('indicatorOn', `indicator-${state.laneChanges}`);
    }

    const isRightFree = traffic.carsInLane(RIGHT_LANE, at).every(({ gap }) => Math.abs(gap) > 40);
    const isLingering = isInRange(COURSE.keepRight, at) && state.lane === 'left' && isRightFree;
    timers.keepRight = isLingering ? timers.keepRight + dt : 0;
    if (timers.keepRight > KEEP_RIGHT_SECONDS) record('keepRight');
  };

  const crashReason = () => {
    const at = distance();
    const player = { distance: at, lateral: state.lateral, speed: car.speed };
    if (traffic.hits(player)) return 'Өөр машинтай мөргөлдлөө';
    const isIntoObstacle = COURSE.obstacles.some(
      (obstacle) => state.lateral + 0.95 > blockedFrom(obstacle, at),
    );
    return isIntoObstacle ? 'Хаалттай эгнээнд саад мөргөлөө' : '';
  };

  const updateRunning = (input: DriveInput, dt: number) => {
    drive(input, dt);
    state.elapsed += dt;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    traffic.update(dt, { distance: distance(), lateral: state.lateral, speed: car.speed });
    trackLane();
    judgeDriving(dt);
    const reason = crashReason();
    if (reason) {
      state.status = 'crashed';
      state.crashReason = reason;
      car.speed = 0;
      return;
    }
    if (distance() >= COURSE.finish) {
      state.status = score() >= COURSE.passScore ? 'passed' : 'failed';
    } else if (state.timeLeft <= 0) state.status = 'timeout';
  };

  placeAtStart();
  traffic.reset(COURSE.start);

  return {
    car,
    state,
    mistakes,
    score,
    distance,
    toggleIndicator,
    start() {
      reset();
      state.status = 'countdown';
    },
    update(input: DriveInput, dt: number) {
      if (state.status === 'countdown') {
        state.countdown -= dt;
        traffic.update(0, { distance: distance(), lateral: state.lateral, speed: 0 });
        if (state.countdown <= 0) state.status = 'running';
        return;
      }
      if (state.status === 'running') return updateRunning(input, dt);
      if (state.status !== 'ready') {
        drive(COAST_INPUT, dt);
        traffic.update(dt, { distance: distance(), lateral: state.lateral, speed: car.speed });
      }
    },
  };
}
