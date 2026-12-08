import * as THREE from 'three';

// CC0 photo-scanned textures from Poly Haven, stored in /public/textures/drive.
const TEXTURE_FOLDER = '/textures/drive/';

export type SurfaceName = 'asphalt_track' | 'aerial_grass_rock' | 'leather_white';

function loadTexture(
  loader: THREE.TextureLoader,
  fileName: string,
  tileMeters: number,
  anisotropy: number,
  isColor: boolean,
) {
  const texture = loader.load(TEXTURE_FOLDER + fileName, undefined, undefined, () => {
    console.error(`Could not load texture ${fileName}`);
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / tileMeters, 1 / tileMeters);
  texture.anisotropy = anisotropy;
  if (isColor) texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function loadSurface(name: SurfaceName, tileMeters: number, anisotropy: number) {
  const loader = new THREE.TextureLoader();
  return {
    map: loadTexture(loader, `${name}_diff_1k.jpg`, tileMeters, anisotropy, true),
    normalMap: loadTexture(loader, `${name}_nor_gl_1k.jpg`, tileMeters, anisotropy, false),
    roughnessMap: loadTexture(loader, `${name}_rough_1k.jpg`, tileMeters, anisotropy, false),
  };
}
