import * as THREE from 'three';
import { roundedBox, type CockpitMaterials } from './cockpitMaterials';
import { drawGauges, GAUGE_HEIGHT, GAUGE_WIDTH, type GaugeReading } from './gaugeCanvas';

// Upper speed (km/h) of each gear; a gear's rpm range starts at a quarter of the last one.
const GEAR_TOPS = [42, 78, 115, 155, 200, 999];
const IDLE_RPM = 850;
const SHIFT_RPM = 6800;
const LOW_RPM = 1400;

export function gearbox(speed: number): Omit<GaugeReading, 'arrow'> {
  const speedKmh = Math.round(Math.abs(speed) * 3.6);
  if (speed < -0.3) return { speedKmh, rpm: 1200 + speedKmh * 60, gear: 'R' };
  if (speedKmh < 1) return { speedKmh, rpm: IDLE_RPM, gear: '1' };
  const index = Math.max(
    0,
    GEAR_TOPS.findIndex((top) => speedKmh < top),
  );
  const low = index === 0 ? 0 : GEAR_TOPS[index - 1] * 0.25;
  const ratio = (speedKmh - low) / (GEAR_TOPS[index] - low);
  return {
    speedKmh,
    rpm: LOW_RPM + ratio * (SHIFT_RPM - LOW_RPM),
    gear: String(index + 1),
  };
}

// A pod on the dash with a live canvas display, seen through the top of the wheel.
export function buildInstrumentCluster(materials: CockpitMaterials) {
  const canvas = document.createElement('canvas');
  canvas.width = GAUGE_WIDTH;
  canvas.height = GAUGE_HEIGHT;
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;

  const pod = new THREE.Group();
  pod.position.set(-0.05, -0.27, -0.9);
  pod.rotation.x = -0.25;
  pod.add(roundedBox([0.44, 0.15, 0.12], 0.03, materials.softTouch, [0, 0, -0.03]));
  // Hood over the dials that keeps glare off them.
  pod.add(roundedBox([0.48, 0.03, 0.18], 0.012, materials.softTouch, [0, 0.075, 0.01]));
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.4 * (GAUGE_HEIGHT / GAUGE_WIDTH)),
    new THREE.MeshBasicMaterial({ map: texture }),
  );
  screen.position.z = 0.032;
  pod.add(screen);

  let shownKey = '';
  return {
    pod,
    update(speed: number, arrow: GaugeReading['arrow']) {
      if (!ctx) return;
      const reading = { ...gearbox(speed), arrow };
      const key = `${reading.speedKmh}|${reading.gear}|${Math.round(reading.rpm / 50)}|${arrow}`;
      if (key === shownKey) return;
      shownKey = key;
      drawGauges(ctx, reading);
      texture.needsUpdate = true;
    },
  };
}
