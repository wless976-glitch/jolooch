import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ROAD_HALF_WIDTH } from './constants';
import type { CityLayout } from './cityTrack';
import type { Track } from './track';

export const SIDEWALK_WIDTH = 4.5;
const FRONT_GAP = SIDEWALK_WIDTH + 1.5;
const STEP = 24;
const INTERSECTION_CLEARANCE = 17;
const FACADE_COLORS = [0xd9d2c5, 0xb9b2a6, 0x9c9a96, 0xc9b79c, 0x8f9aa3, 0xe4dfd6, 0xa58f7c];

function windowsTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 64, 64);
    ctx.fillStyle = '#3b4652';
    ctx.fillRect(14, 16, 36, 30);
    ctx.fillStyle = '#5d6c7a';
    ctx.fillRect(14, 16, 36, 6);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function isClear(track: Track, x: number, z: number, radius: number) {
  const minDistance = (ROAD_HALF_WIDTH + FRONT_GAP + radius * 0.75) ** 2;
  return track.samples.every(
    (sample, i) => i % 4 !== 0 || (sample.pos.x - x) ** 2 + (sample.pos.z - z) ** 2 >= minDistance,
  );
}

function building(width: number, height: number, depth: number, color: THREE.Color) {
  const geometry = new THREE.BoxGeometry(width, height, depth);
  const uv = geometry.getAttribute('uv');
  const normal = geometry.getAttribute('normal');
  for (let i = 0; i < uv.count; i++) {
    const across = Math.abs(normal.getX(i)) > 0.5 ? depth : width;
    uv.setXY(i, (uv.getX(i) * across) / 4, (uv.getY(i) * height) / 3.4);
  }
  const colors = new Float32Array(uv.count * 3).map((_, i) => [color.r, color.g, color.b][i % 3]);
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

// Blocks of flats on both sides of the route, merged into one mesh (one draw call).
export function buildBuildings(layout: CityLayout) {
  const { track, intersections } = layout;
  const parts: THREE.BufferGeometry[] = [];
  const color = new THREE.Color();
  for (let distance = 10; distance < track.length - 10; distance += STEP) {
    if (intersections.some((at) => Math.abs(at - distance) < INTERSECTION_CLEARANCE)) continue;
    const { pos, fwd, right } = track.samples[Math.round(distance / track.spacing)];
    [-1, 1].forEach((side) => {
      const width = 16 + Math.random() * 6;
      const depth = 14 + Math.random() * 10;
      const height = 9 + Math.floor(Math.random() * 9) * 3.2;
      const lateral = side * (ROAD_HALF_WIDTH + FRONT_GAP + depth / 2);
      const x = pos.x + right.x * lateral;
      const z = pos.z + right.z * lateral;
      if (!isClear(track, x, z, Math.max(width, depth) / 2)) return;
      color.setHex(FACADE_COLORS[Math.floor(Math.random() * FACADE_COLORS.length)]);
      const geometry = building(width, height, depth, color);
      geometry.rotateY(Math.atan2(fwd.x, fwd.z));
      geometry.translate(x, pos.y + height / 2 - 0.1, z);
      parts.push(geometry);
    });
  }
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  const material = new THREE.MeshStandardMaterial({
    map: windowsTexture(),
    vertexColors: true,
    roughness: 0.85,
  });
  const mesh = new THREE.Mesh(merged ?? new THREE.BufferGeometry(), material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
