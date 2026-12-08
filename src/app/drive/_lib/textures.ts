import * as THREE from 'three';

function canvasTexture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) paint(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Lane paint for a four-lane road (transparent elsewhere); drawn over the asphalt.
// UVs are in metres, so repeat maps the road width and a 12 m dash cycle onto the canvas.
export function roadMarkingsTexture(anisotropy: number, roadWidth: number) {
  const texture = canvasTexture(256, 512, (ctx) => {
    ctx.clearRect(0, 0, 256, 512);
    ctx.fillStyle = 'rgba(235,235,230,0.92)';
    ctx.fillRect(8, 0, 6, 512);
    ctx.fillRect(242, 0, 6, 512);
    // Double solid yellow centre line between the two directions.
    ctx.fillStyle = 'rgba(233,190,60,0.9)';
    ctx.fillRect(120, 0, 5, 512);
    ctx.fillRect(131, 0, 5, 512);
    // Dashed white lines between the two lanes of each direction (3 m paint, 9 m gap).
    ctx.fillStyle = 'rgba(235,235,230,0.92)';
    ctx.fillRect(61, 0, 6, 128);
    ctx.fillRect(189, 0, 6, 128);
  });
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1 / roadWidth, 1 / 12);
  texture.anisotropy = anisotropy;
  return texture;
}

export function finishTexture() {
  return canvasTexture(512, 128, (ctx) => {
    const cell = 16;
    for (let x = 0; x < 512; x += cell) {
      for (let y = 0; y < 128; y += cell) {
        ctx.fillStyle = (x + y) % (cell * 2) === 0 ? '#111' : '#f4f4f4';
        ctx.fillRect(x, y, cell, cell);
      }
    }
    ctx.fillStyle = '#c4161c';
    ctx.fillRect(96, 24, 320, 80);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 60px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FINISH', 256, 66);
  });
}

export function checkerTexture() {
  const texture = canvasTexture(128, 32, (ctx) => {
    for (let x = 0; x < 128; x += 16) {
      for (let y = 0; y < 32; y += 16) {
        ctx.fillStyle = (x + y) % 32 === 0 ? '#111' : '#f4f4f4';
        ctx.fillRect(x, y, 16, 16);
      }
    }
  });
  return texture;
}
