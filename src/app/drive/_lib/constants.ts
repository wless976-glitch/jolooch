export const ROAD_HALF_WIDTH = 8.5;
export const EYE_HEIGHT = 1.15;

// Four lanes, two each way. Positive lateral is right of the road centre (our direction).
export const LANE_WIDTH = ROAD_HALF_WIDTH / 2;
export const LANE_LINE = LANE_WIDTH;
export const LEFT_LANE = LANE_WIDTH / 2;
export const RIGHT_LANE = LANE_WIDTH * 1.5;
export const ONCOMING_LANES = [-LEFT_LANE, -RIGHT_LANE];

export type Indicator = 'left' | 'right' | null;

export type GameStatus = 'ready' | 'countdown' | 'running' | 'passed' | 'failed' | 'crashed' | 'timeout';

export type Mistake = { id: string; text: string; penalty: number; at: number };

export type HudState = {
  status: GameStatus;
  speedKmh: number;
  speedLimit: number;
  timeLeft: number;
  progress: number;
  countdown: number;
  indicator: Indicator;
  lane: 'left' | 'right' | 'between' | 'oncoming';
  task: string;
  score: number;
  passScore: number;
  mistakes: Mistake[];
  laneChanges: number;
};

export const INITIAL_HUD: HudState = {
  status: 'ready',
  speedKmh: 0,
  speedLimit: 60,
  timeLeft: 0,
  progress: 0,
  countdown: 3,
  indicator: null,
  lane: 'right',
  task: '',
  score: 100,
  passScore: 70,
  mistakes: [],
  laneChanges: 0,
};
