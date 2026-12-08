import * as THREE from 'three';
import { roundedBox, type CockpitMaterials, type Vec3 } from './cockpitMaterials';
import { CABIN_CENTRE_X } from './cockpitShell';

// One camera looks back over the car; each mirror shows its own slice of that view,
// flipped left to right as a real mirror would.
const VIEW_WIDTH = 768;
const VIEW_HEIGHT = 256;
const RENDER_EVERY = 2;
// Depth of the right door mirror: far enough forward to sit clear of the right A-pillar.
const RIGHT_MIRROR_Z = -1.75;
// Width and height of the left door mirror (the right one is scaled to match on screen).
const DOOR_MIRROR = [0.3, 0.19] as const;

type Slice = { uLeft: number; uRight: number; vBottom: number; vTop: number };

// A rounded-rectangle mirror face whose UVs map onto one slice of the rear view.
function mirrorFace(width: number, height: number, radius: number, slice: Slice) {
  const w = width / 2;
  const h = height / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-w + radius, -h);
  shape.lineTo(w - radius, -h);
  shape.quadraticCurveTo(w, -h, w, -h + radius);
  shape.lineTo(w, h - radius);
  shape.quadraticCurveTo(w, h, w - radius, h);
  shape.lineTo(-w + radius, h);
  shape.quadraticCurveTo(-w, h, -w, h - radius);
  shape.lineTo(-w, -h + radius);
  shape.quadraticCurveTo(-w, -h, -w + radius, -h);
  const geometry = new THREE.ShapeGeometry(shape, 6);
  const position = geometry.getAttribute('position');
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < position.count; i += 1) {
    const across = (position.getX(i) + w) / width;
    const up = (position.getY(i) + h) / height;
    uv.setXY(
      i,
      slice.uLeft + across * (slice.uRight - slice.uLeft),
      slice.vBottom + up * (slice.vTop - slice.vBottom),
    );
  }
  return geometry;
}

function mirror(
  size: [number, number],
  slice: Slice,
  view: THREE.Material,
  housing: THREE.Material,
  at: Vec3,
  turn: Vec3,
) {
  const group = new THREE.Group();
  const [width, height] = size;
  group.add(roundedBox([width + 0.03, height + 0.03, 0.06], 0.03, housing, [0, 0, -0.03]));
  const face = new THREE.Mesh(mirrorFace(width, height, Math.min(width, height) * 0.3, slice), view);
  face.position.z = 0.002;
  group.add(face);
  group.position.set(...at);
  group.rotation.set(...turn);
  return group;
}

export function buildMirrors(materials: CockpitMaterials) {
  // Half-float, like the main scene pass, so the bright sky is not clipped to white.
  const target = new THREE.WebGLRenderTarget(VIEW_WIDTH, VIEW_HEIGHT, {
    type: THREE.HalfFloatType,
  });
  const rearCamera = new THREE.PerspectiveCamera(55, VIEW_WIDTH / VIEW_HEIGHT, 0.5, 600);
  rearCamera.position.set(CABIN_CENTRE_X, 0.25, 0.5);
  rearCamera.rotation.set(-0.08, Math.PI, 0, 'YXZ');

  // Mirror glass reflects a bit less light than it receives, which also keeps the bright
  // sky from blooming.
  const view = new THREE.MeshBasicMaterial({ map: target.texture, color: 0x8c8c8c });
  const group = new THREE.Group();
  group.add(rearCamera);

  // Interior mirror: the middle of the rear view.
  const rear = mirror(
    [0.3, 0.09],
    { uLeft: 0.78, uRight: 0.22, vBottom: 0.2, vTop: 0.7 },
    view,
    materials.trim,
    [CABIN_CENTRE_X + 0.05, 0.34, -0.8],
    [0.06, -0.22, 0],
  );
  rear.add(roundedBox([0.03, 0.12, 0.03], 0.012, materials.trim, [0, 0.08, -0.03]));
  // Door mirrors, outside the side windows: each shows its own side of the road behind.
  // The right one sits further away (past the A-pillar), so its position, size and tilt
  // are scaled by that depth to look on screen exactly like a mirror image of the left.
  const leftSpot: Vec3 = [CABIN_CENTRE_X - 1.45, -0.1, -1.3];
  const left = mirror(
    [DOOR_MIRROR[0], DOOR_MIRROR[1]],
    { uLeft: 1, uRight: 0.62, vBottom: 0.12, vTop: 0.62 },
    view,
    materials.trim,
    leftSpot,
    [0, 0.35, 0],
  );
  const depth = RIGHT_MIRROR_Z / leftSpot[2];
  const right = mirror(
    [DOOR_MIRROR[0] * depth, DOOR_MIRROR[1] * depth],
    // Aimed a little more at the road than the left one: the near kerb side is mostly wall.
    { uLeft: 0.46, uRight: 0.08, vBottom: 0.05, vTop: 0.55 },
    view,
    materials.trim,
    [-leftSpot[0] * depth, leftSpot[1] * depth, RIGHT_MIRROR_Z],
    [0, -0.35, 0],
  );
  group.add(rear, left, right);

  let frame = 0;
  return {
    group,
    // Renders the rear view with the cockpit hidden, reusing this frame's shadow maps.
    render(renderer: THREE.WebGLRenderer, scene: THREE.Scene, cockpit: THREE.Object3D) {
      frame += 1;
      if (frame % RENDER_EVERY !== 0) return;
      const autoShadows = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = false;
      cockpit.visible = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, rearCamera);
      renderer.setRenderTarget(null);
      cockpit.visible = true;
      renderer.shadowMap.autoUpdate = autoShadows;
    },
    dispose: () => target.dispose(),
  };
}
