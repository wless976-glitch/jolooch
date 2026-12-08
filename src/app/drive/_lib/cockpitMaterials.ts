import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { LIFTBACK_BLUE } from './carShapes';
import { loadSurface } from './surfaceTextures';

export type Vec3 = [number, number, number];

// The white CC0 leather scan is tinted dark; its normal map supplies the grain.
function leather(color: number, tileMeters: number, anisotropy: number, normalScale: number) {
  const material = new THREE.MeshStandardMaterial({
    ...loadSurface('leather_white', tileMeters, anisotropy),
    color,
  });
  material.normalScale.setScalar(normalScale);
  return material;
}

export function createCockpitMaterials(anisotropy: number) {
  return {
    wheelLeather: leather(0x1c1c1f, 0.12, anisotropy, 1.2),
    softTouch: leather(0x2c2d30, 0.25, anisotropy, 0.5),
    trim: new THREE.MeshStandardMaterial({ color: 0x202124, roughness: 0.5 }),
    buttons: new THREE.MeshStandardMaterial({ color: 0x4a4e55, roughness: 0.45 }),
    headliner: new THREE.MeshStandardMaterial({
      color: 0x1e1e20,
      roughness: 1,
    }),
    brushedMetal: new THREE.MeshStandardMaterial({
      color: 0xa7abb2,
      metalness: 1,
      roughness: 0.32,
    }),
    mirror: new THREE.MeshStandardMaterial({
      color: 0xdfe6ee,
      metalness: 1,
      roughness: 0.04,
    }),
    paint: new THREE.MeshPhysicalMaterial({
      color: LIFTBACK_BLUE,
      metalness: 0.3,
      roughness: 0.5,
      clearcoat: 0.3,
      clearcoatRoughness: 0.3,
    }),
    accent: new THREE.MeshBasicMaterial({ color: 0xd8322a }),
    screenDim: new THREE.MeshBasicMaterial({ color: 0x1d6a7a }),
  };
}

export type CockpitMaterials = ReturnType<typeof createCockpitMaterials>;

export function roundedBox(
  size: Vec3,
  radius: number,
  material: THREE.Material,
  at: Vec3,
  tilt: Vec3 = [0, 0, 0],
) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(...size, 3, radius), material);
  mesh.position.set(...at);
  mesh.rotation.set(...tilt);
  return mesh;
}
