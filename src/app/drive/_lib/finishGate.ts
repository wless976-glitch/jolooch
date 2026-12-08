import * as THREE from 'three';
import { ROAD_HALF_WIDTH } from './constants';
import { checkerTexture, finishTexture } from './textures';
import type { Track } from './track';

// Chequered line and banner across the road at a level's finish distance.
export function addFinishGate(parent: THREE.Object3D, track: Track, distance: number) {
  const index = Math.min(track.samples.length - 1, Math.round(distance / track.spacing));
  const { pos, fwd } = track.samples[index];
  const gate = new THREE.Group();
  const poleMaterial = new THREE.MeshStandardMaterial({ color: 0xdddddd });
  const span = ROAD_HALF_WIDTH + 1.2;
  [-1, 1].forEach((side) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 7, 8), poleMaterial);
    pole.position.set(side * span, 3.5, 0);
    gate.add(pole);
  });
  const bannerMaterial = new THREE.MeshStandardMaterial({
    map: finishTexture(),
  });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(span * 2, 1.8, 0.2), bannerMaterial);
  banner.position.y = 6.4;
  const lineMaterial = new THREE.MeshStandardMaterial({
    map: checkerTexture(),
  });
  const line = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, 2), lineMaterial);
  line.rotation.x = -Math.PI / 2;
  line.position.y = 0.03;
  gate.add(banner, line);
  gate.position.copy(pos);
  gate.rotation.y = Math.atan2(fwd.x, fwd.z);
  parent.add(gate);
}
