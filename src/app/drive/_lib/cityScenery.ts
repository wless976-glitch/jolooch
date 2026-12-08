import * as THREE from 'three';
import { buildBuildings, SIDEWALK_WIDTH } from './cityBuildings';
import type { CityLayout } from './cityTrack';
import { ROAD_HALF_WIDTH } from './constants';
import { buildRoad, buildStrip } from './roadMeshes';
import { loadSurface } from './surfaceTextures';

const CROSS_STREET_LENGTH = 170;
const KERB_HEIGHT = 0.14;

function metreUvPlane(width: number, length: number) {
  const geometry = new THREE.PlaneGeometry(width, length);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width, uv.getY(i) * length);
  return geometry.rotateX(-Math.PI / 2);
}

function buildGround(layout: CityLayout) {
  const box = new THREE.Box3().setFromPoints(layout.track.samples.map((sample) => sample.pos));
  const size = box.getSize(new THREE.Vector3()).addScalar(500);
  const center = box.getCenter(new THREE.Vector3());
  const ground = new THREE.Mesh(
    metreUvPlane(size.x, size.z),
    new THREE.MeshStandardMaterial({ color: 0x8a8c86, roughness: 1 }),
  );
  ground.position.set(center.x, -0.2, center.z);
  ground.receiveShadow = true;
  return ground;
}

// Pavements on both sides; they dip to road level where a side street crosses.
function buildSidewalks(layout: CityLayout) {
  const { track, intersections } = layout;
  const lift = (_offset: number, index: number) => {
    const distance = index * track.spacing;
    const isCrossing = intersections.some((at) => Math.abs(at - distance) < ROAD_HALF_WIDTH + 1);
    return isCrossing ? -0.05 : KERB_HEIGHT;
  };
  const material = new THREE.MeshStandardMaterial({ color: 0xb4b1aa, roughness: 0.95 });
  const sides = [-1, 1].map((side) => {
    const near = side * ROAD_HALF_WIDTH;
    const far = side * (ROAD_HALF_WIDTH + SIDEWALK_WIDTH);
    const columns = [near, far]
      .sort((a, b) => a - b)
      .map((offset) => ({ offset, color: 0xffffff }));
    const strip = new THREE.Mesh(
      buildStrip(track, columns, lift, { rowStep: 1, isWorldUv: false }),
      material,
    );
    strip.receiveShadow = true;
    return strip;
  });
  return sides;
}

function buildCrossStreets(layout: CityLayout, anisotropy: number) {
  const material = new THREE.MeshStandardMaterial(loadSurface('asphalt_track', 2.5, anisotropy));
  material.color.setScalar(1.9);
  return layout.intersections.map((at) => {
    const { pos, fwd } = layout.track.samples[Math.round(at / layout.track.spacing)];
    const street = new THREE.Mesh(metreUvPlane(ROAD_HALF_WIDTH * 2, CROSS_STREET_LENGTH), material);
    street.position.set(pos.x, pos.y - 0.02, pos.z);
    street.rotation.y = Math.atan2(fwd.x, fwd.z) + Math.PI / 2;
    street.receiveShadow = true;
    return street;
  });
}

export function buildCityScenery(scene: THREE.Scene, layout: CityLayout, anisotropy: number) {
  scene.add(
    buildGround(layout),
    buildRoad(layout.track, anisotropy),
    ...buildSidewalks(layout),
    ...buildCrossStreets(layout, anisotropy),
    buildBuildings(layout),
  );
  return { update: () => undefined };
}
