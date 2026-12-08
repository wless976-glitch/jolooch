import * as THREE from 'three';
import { roundedBox, type CockpitMaterials } from './cockpitMaterials';
import { CABIN_CENTRE_X } from './cockpitShell';

const SCREEN_WIDTH = 512;
const SCREEN_HEIGHT = 320;

// A navigation screen: a map with the route on the left, a list of places on the right,
// and a row of shortcut icons along the bottom.
function drawNavigation(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#0d1218';
  ctx.fillRect(0, 0, SCREEN_WIDTH, SCREEN_HEIGHT);

  ctx.fillStyle = '#dfe3da';
  ctx.fillRect(10, 30, 230, 235);
  ctx.fillStyle = '#b9d8a6';
  ctx.fillRect(150, 50, 70, 60);
  ctx.fillRect(30, 180, 60, 70);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 9;
  [
    [10, 140, 240, 120],
    [120, 30, 105, 265],
    [10, 70, 240, 90],
    [180, 30, 200, 265],
  ].forEach(([x1, y1, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  });
  ctx.strokeStyle = '#2f7bf0';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(112, 265);
  ctx.lineTo(118, 132);
  ctx.lineTo(190, 126);
  ctx.lineTo(196, 30);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(112, 238);
  ctx.lineTo(102, 258);
  ctx.lineTo(122, 258);
  ctx.fill();

  ctx.fillStyle = '#1b232d';
  ctx.fillRect(250, 30, 252, 235);
  ctx.font = '600 22px sans-serif';
  ctx.fillStyle = '#f2b544';
  ctx.fillText('96.3', 262, 60);
  ctx.fillStyle = '#d6dde6';
  ctx.font = '18px sans-serif';
  ['Төв талбай', 'Дэлгүүр', 'Гэр', 'Утас'].forEach((label, i) => {
    const y = 100 + i * 42;
    ctx.fillText(label, 262, y);
    ctx.fillStyle = '#2a3440';
    ctx.fillRect(262, y + 12, 228, 2);
    ctx.fillStyle = '#d6dde6';
  });

  ctx.fillStyle = '#9aa6b4';
  ctx.font = '600 16px sans-serif';
  ctx.fillText('3:05', 14, 22);
  ctx.fillText('22°', 460, 22);
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i === 2 ? '#2f7bf0' : '#56616e';
    ctx.beginPath();
    ctx.arc(45 + i * 84, 292, 11, 0, Math.PI * 2);
    ctx.fill();
  }
}

function screenMesh() {
  const canvas = document.createElement('canvas');
  canvas.width = SCREEN_WIDTH;
  canvas.height = SCREEN_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (ctx) drawNavigation(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.24 * (SCREEN_HEIGHT / SCREEN_WIDTH)),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
}

function knob(x: number, ring: THREE.Material, materials: CockpitMaterials) {
  const group = new THREE.Group();
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.032, 0.025, 24), materials.trim);
  cap.rotation.x = Math.PI / 2;
  const glow = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.004, 8, 32, Math.PI), ring);
  glow.rotation.z = Math.PI / 2;
  glow.position.z = 0.006;
  group.add(cap, glow);
  group.position.set(x, 0, 0.02);
  return group;
}

// Climate panel: two temperature knobs (warm red, cool blue) and a row of buttons.
function climatePanel(materials: CockpitMaterials) {
  const panel = new THREE.Group();
  panel.add(roundedBox([0.3, 0.1, 0.03], 0.012, materials.trim, [0, 0, 0]));
  panel.add(knob(-0.105, materials.accent, materials));
  panel.add(knob(0.105, new THREE.MeshBasicMaterial({ color: 0x3a8dff }), materials));
  [-0.045, -0.015, 0.015, 0.045].forEach((x) => {
    panel.add(roundedBox([0.024, 0.016, 0.01], 0.004, materials.buttons, [x, 0.02, 0.018]));
    panel.add(roundedBox([0.024, 0.016, 0.01], 0.004, materials.buttons, [x, -0.02, 0.018]));
  });
  panel.add(roundedBox([0.07, 0.02, 0.008], 0.004, materials.screenDim, [0, 0.042, 0.018]));
  return panel;
}

// The centre stack: navigation screen on top of the dash, climate controls below it.
export function buildCentreConsole(materials: CockpitMaterials) {
  const centre = new THREE.Group();
  centre.position.set(CABIN_CENTRE_X, 0, 0);

  const bezel = roundedBox([0.27, 0.17, 0.04], 0.015, materials.trim, [0, -0.28, -0.86], [
    -0.18, 0, 0,
  ]);
  const screen = screenMesh();
  screen.position.set(0, -0.28, -0.837);
  screen.rotation.x = -0.18;
  centre.add(bezel, screen);

  const stack = roundedBox([0.36, 0.5, 0.1], 0.03, materials.softTouch, [0, -0.63, -0.88], [
    -0.12, 0, 0,
  ]);
  const climate = climatePanel(materials);
  climate.position.set(0, -0.48, -0.82);
  climate.rotation.x = -0.12;
  centre.add(stack, climate);
  return centre;
}
