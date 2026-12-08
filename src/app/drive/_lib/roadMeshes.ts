import * as THREE from 'three';
import { ROAD_HALF_WIDTH } from './constants';
import { loadSurface } from './surfaceTextures';
import { TERRAIN_COLUMNS, terrainHeight } from './terrain';
import { roadMarkingsTexture } from './textures';
import type { Track } from './track';

export type Column = { offset: number; color: number };
type StripOptions = { rowStep: number; isWorldUv: boolean };
type Lift = (offset: number, index: number) => number;

// UVs are in metres: across/along the road, or world x/z for terrain.
export function buildStrip(track: Track, columns: Column[], lift: Lift, options: StripOptions) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const color = new THREE.Color();
  const rows: number[] = [];
  for (let i = 0; i < track.samples.length; i += options.rowStep) rows.push(i);

  rows.forEach((sampleIndex) => {
    const { pos, right } = track.samples[sampleIndex];
    columns.forEach((column) => {
      const x = pos.x + right.x * column.offset;
      const z = pos.z + right.z * column.offset;
      positions.push(x, pos.y + lift(column.offset, sampleIndex), z);
      if (options.isWorldUv) uvs.push(x, z);
      else uvs.push(column.offset + ROAD_HALF_WIDTH, sampleIndex * track.spacing);
      color.setHex(column.color);
      colors.push(color.r, color.g, color.b);
    });
  });

  const width = columns.length;
  for (let row = 0; row < rows.length - 1; row++) {
    for (let c = 0; c < width - 1; c++) {
      const a = row * width + c;
      indices.push(a, a + 1, a + width, a + 1, a + width + 1, a + width);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function buildRoad(track: Track, anisotropy: number) {
  const columns = [
    { offset: -ROAD_HALF_WIDTH, color: 0xffffff },
    { offset: ROAD_HALF_WIDTH, color: 0xffffff },
  ];
  const geometry = buildStrip(track, columns, () => 0, {
    rowStep: 1,
    isWorldUv: false,
  });
  const asphalt = new THREE.MeshStandardMaterial({
    ...loadSurface('asphalt_track', 2.5, anisotropy),
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  asphalt.color.setScalar(1.9);
  const markings = new THREE.MeshStandardMaterial({
    map: roadMarkingsTexture(anisotropy, ROAD_HALF_WIDTH * 2),
    transparent: true,
    depthWrite: false,
    roughness: 0.55,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
  });

  const road = new THREE.Group();
  const surface = new THREE.Mesh(geometry, asphalt);
  surface.receiveShadow = true;
  const paint = new THREE.Mesh(geometry, markings);
  paint.receiveShadow = true;
  road.add(surface, paint);
  return road;
}

export function buildTerrain(track: Track, anisotropy: number) {
  const geometry = buildStrip(track, TERRAIN_COLUMNS, terrainHeight, {
    rowStep: 2,
    isWorldUv: true,
  });
  const material = new THREE.MeshStandardMaterial({
    ...loadSurface('aerial_grass_rock', 15, anisotropy),
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  const terrain = new THREE.Mesh(geometry, material);
  terrain.receiveShadow = true;
  return terrain;
}
