import * as THREE from 'three';
import { buildCentreConsole } from './centreConsole';
import { createCockpitMaterials } from './cockpitMaterials';
import { buildCockpitShell } from './cockpitShell';
import { buildInstrumentCluster } from './instrumentCluster';
import { buildMirrors } from './mirrors';
import { buildSteeringWheel } from './steeringWheel';

// The driver's view: everything here is attached to the camera.
export function buildCockpit(anisotropy: number) {
  const materials = createCockpitMaterials(anisotropy);
  const group = new THREE.Group();
  const cluster = buildInstrumentCluster(materials);
  const { column, wheel } = buildSteeringWheel(materials);
  const mirrors = buildMirrors(materials);
  group.add(
    buildCockpitShell(materials),
    buildCentreConsole(materials),
    cluster.pod,
    column,
    mirrors.group,
  );

  group.traverse((part) => {
    part.castShadow = true;
    part.receiveShadow = true;
  });

  return {
    group,
    wheel,
    update: (speed: number, arrow: 'left' | 'right' | null) => cluster.update(speed, arrow),
    renderMirrors: (renderer: THREE.WebGLRenderer, scene: THREE.Scene) =>
      mirrors.render(renderer, scene, group),
    dispose: () => mirrors.dispose(),
  };
}
