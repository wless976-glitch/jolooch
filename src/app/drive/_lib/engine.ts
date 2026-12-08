import * as THREE from 'three';
import { createAtmosphere } from './atmosphere';
import { createCameraRig } from './cameraRig';
import { buildCityScenery } from './cityScenery';
import { buildCityLayout } from './cityTrack';
import { buildCockpit } from './cockpit';
import { LANE_LINE, type HudState } from './constants';
import { COURSE, taskAt } from './laneCourse';
import { buildLaneProps } from './laneProps';
import { createLaneTest } from './laneTest';
import { createLaneTraffic } from './laneTraffic';
import { createKeyboard } from './input';
import { createPostEffects } from './postEffects';

export type DriveEngine = {
  start: () => void;
  dispose: () => void;
};

const HUD_INTERVAL_MS = 50;
const BLINK_HZ = 1.5;

function disposeScene(scene: THREE.Scene) {
  scene.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    const materials: THREE.Material[] = [object.material].flat();
    materials.forEach((material) => material.dispose());
  });
}

function laneOf(lateral: number): HudState['lane'] {
  if (lateral < 0.3) return 'oncoming';
  if (Math.abs(lateral - LANE_LINE) < 0.8) return 'between';
  return lateral < LANE_LINE ? 'left' : 'right';
}

export function createDriveEngine(
  canvas: HTMLCanvasElement,
  onHud: (hud: HudState) => void,
): DriveEngine {
  const renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 1500);
  scene.add(camera);

  const atmosphere = createAtmosphere(scene, renderer);
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const layout = buildCityLayout();
  const { track } = layout;
  buildCityScenery(scene, layout, anisotropy);
  const props = buildLaneProps(scene, track);
  const cockpit = buildCockpit(anisotropy);
  camera.add(cockpit.group);
  const cameraRig = createCameraRig(camera, cockpit, track);
  const post = createPostEffects(renderer, scene, camera);
  const traffic = createLaneTraffic(scene, track);
  const keyboard = createKeyboard();
  const test = createLaneTest(track, traffic);
  const { car, state } = test;

  let frameId = 0;
  let lastFrame = performance.now();
  let lastHud = 0;
  let lastStatus = state.status;

  const emitHud = (now: number, arrow: HudState['indicator']) => {
    const isStatusChange = state.status !== lastStatus;
    if (!isStatusChange && now - lastHud < HUD_INTERVAL_MS) return;
    lastHud = now;
    lastStatus = state.status;
    const travelled = test.distance() - COURSE.start;
    onHud({
      status: state.status,
      speedKmh: Math.round(Math.abs(car.speed) * 3.6),
      speedLimit: COURSE.speedLimit,
      timeLeft: state.timeLeft,
      progress: Math.max(0, Math.min(1, travelled / (COURSE.finish - COURSE.start))),
      countdown: state.countdown,
      indicator: arrow,
      lane: laneOf(state.lateral),
      task: state.status === 'crashed' ? state.crashReason : taskAt(test.distance()),
      score: test.score(),
      passScore: COURSE.passScore,
      mistakes: [...test.mistakes],
      laneChanges: state.laneChanges,
    });
  };

  const resize = () => {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x === width && size.y === height) return;
    renderer.setSize(width, height, false);
    post.setSize(width, height);
    camera.aspect = width / Math.max(1, height);
  };

  const start = () => {
    if (state.status === 'running' || state.status === 'countdown') return;
    test.start();
  };

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (keyboard.consumeEnter()) start();
    const signal = keyboard.consumeIndicator();
    const isDriving = state.status === 'running' || state.status === 'countdown';
    if (signal && isDriving) test.toggleIndicator(signal);
    test.update(keyboard.input, dt);
    resize();
    const speedFactor = cameraRig.update(car, state, dt, now);
    atmosphere.follow(camera.position);
    props.update(now / 1000);
    const isBlinkOn = Math.sin((now / 1000) * Math.PI * 2 * BLINK_HZ) > 0;
    const arrow = isBlinkOn ? state.indicator : null;
    cockpit.update(car.speed, arrow);
    cockpit.renderMirrors(renderer, scene);
    post.render(speedFactor, now / 1000);
    emitHud(now, state.indicator);
    frameId = requestAnimationFrame(frame);
  };
  frameId = requestAnimationFrame(frame);

  return {
    start,
    dispose: () => {
      cancelAnimationFrame(frameId);
      keyboard.dispose();
      cockpit.dispose();
      disposeScene(scene);
      post.dispose();
      renderer.dispose();
    },
  };
}
