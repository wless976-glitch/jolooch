import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';

const SUN_ELEVATION = 24;
const SUN_AZIMUTH = 150;
const SUN_DISTANCE = 300;
const SHADOW_RANGE = 70;
const HAZE_COLOR = 0xc9d6e0;

function createSun(direction: THREE.Vector3) {
  const sun = new THREE.DirectionalLight(0xfff0d8, 3.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const shadowCamera = sun.shadow.camera;
  shadowCamera.left = -SHADOW_RANGE;
  shadowCamera.right = SHADOW_RANGE;
  shadowCamera.top = SHADOW_RANGE;
  shadowCamera.bottom = -SHADOW_RANGE;
  shadowCamera.near = 1;
  shadowCamera.far = SUN_DISTANCE * 2;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.04;
  sun.position.copy(direction).multiplyScalar(SUN_DISTANCE);
  return sun;
}

function createSky(direction: THREE.Vector3) {
  const sky = new Sky();
  sky.scale.setScalar(2000);
  const uniforms = sky.material.uniforms;
  uniforms.turbidity.value = 4.5;
  uniforms.rayleigh.value = 1.2;
  uniforms.mieCoefficient.value = 0.004;
  uniforms.mieDirectionalG.value = 0.86;
  uniforms.sunPosition.value.copy(direction);
  return sky;
}

export function createAtmosphere(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const direction = new THREE.Vector3().setFromSphericalCoords(
    1,
    THREE.MathUtils.degToRad(90 - SUN_ELEVATION),
    THREE.MathUtils.degToRad(SUN_AZIMUTH),
  );
  const sky = createSky(direction);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const skyOnly = new THREE.Scene();
  skyOnly.add(sky);
  scene.environment = pmrem.fromScene(skyOnly, 0.02, 0.1, 5000).texture;
  scene.environmentIntensity = 0.7;
  pmrem.dispose();

  const sun = createSun(direction);
  scene.add(sky, sun, sun.target);
  scene.add(new THREE.HemisphereLight(0xdcecff, 0x55703a, 0.45));
  scene.fog = new THREE.Fog(HAZE_COLOR, 90, 650);

  return {
    follow(position: THREE.Vector3) {
      sky.position.copy(position);
      sun.target.position.copy(position);
      sun.position.copy(direction).multiplyScalar(SUN_DISTANCE).add(position);
    },
  };
}
