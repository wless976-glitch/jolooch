export const GAUGE_WIDTH = 768;
export const GAUGE_HEIGHT = 256;

const START_ANGLE = Math.PI * 0.75;
const SWEEP = Math.PI * 1.5;
const NEEDLE_COLOR = '#ff7a1a';

type Dial = {
  x: number;
  max: number;
  step: number;
  labelEvery: number;
  redFrom: number;
  labelScale: number;
};

export type GaugeReading = {
  speedKmh: number;
  rpm: number;
  gear: string;
  // The turn signal whose green arrow is lit right now (it blinks).
  arrow: 'left' | 'right' | null;
};

function drawArrow(ctx: CanvasRenderingContext2D, side: -1 | 1, isLit: boolean) {
  const x = 384 + side * 70;
  ctx.fillStyle = isLit ? '#36e06a' : '#1c2a20';
  ctx.beginPath();
  ctx.moveTo(x + side * 26, 40);
  ctx.lineTo(x, 18);
  ctx.lineTo(x, 30);
  ctx.lineTo(x - side * 22, 30);
  ctx.lineTo(x - side * 22, 50);
  ctx.lineTo(x, 50);
  ctx.lineTo(x, 62);
  ctx.closePath();
  ctx.fill();
}

const TACHO: Dial = {
  x: 150,
  max: 8000,
  step: 500,
  labelEvery: 1000,
  redFrom: 6500,
  labelScale: 0.001,
};
const SPEEDO: Dial = {
  x: 618,
  max: 260,
  step: 10,
  labelEvery: 40,
  redFrom: 999,
  labelScale: 1,
};
const DIAL_Y = 132;
const RADIUS = 112;

function angleOf(dial: Dial, value: number) {
  return START_ANGLE + (Math.max(0, Math.min(value, dial.max)) / dial.max) * SWEEP;
}

function drawDial(ctx: CanvasRenderingContext2D, dial: Dial, value: number) {
  ctx.lineCap = 'round';
  for (let mark = 0; mark <= dial.max; mark += dial.step) {
    const angle = angleOf(dial, mark);
    const isMajor = mark % dial.labelEvery === 0;
    const inner = RADIUS - (isMajor ? 18 : 9);
    ctx.strokeStyle = mark >= dial.redFrom ? '#ff3b30' : '#e9eef5';
    ctx.lineWidth = isMajor ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(dial.x + Math.cos(angle) * inner, DIAL_Y + Math.sin(angle) * inner);
    ctx.lineTo(dial.x + Math.cos(angle) * RADIUS, DIAL_Y + Math.sin(angle) * RADIUS);
    ctx.stroke();
    if (!isMajor) continue;
    ctx.fillStyle = '#b9c2cf';
    ctx.font = '600 19px sans-serif';
    ctx.fillText(
      String(Math.round(mark * dial.labelScale)),
      dial.x + Math.cos(angle) * (RADIUS - 36),
      DIAL_Y + Math.sin(angle) * (RADIUS - 36),
    );
  }

  const angle = angleOf(dial, value);
  ctx.save();
  ctx.shadowColor = NEEDLE_COLOR;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = NEEDLE_COLOR;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(dial.x - Math.cos(angle) * 14, DIAL_Y - Math.sin(angle) * 14);
  ctx.lineTo(dial.x + Math.cos(angle) * (RADIUS - 6), DIAL_Y + Math.sin(angle) * (RADIUS - 6));
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#16181c';
  ctx.beginPath();
  ctx.arc(dial.x, DIAL_Y, 12, 0, Math.PI * 2);
  ctx.fill();
}

export function drawGauges(ctx: CanvasRenderingContext2D, reading: GaugeReading) {
  const background = ctx.createRadialGradient(384, 128, 40, 384, 128, 420);
  background.addColorStop(0, '#15171c');
  background.addColorStop(1, '#050607');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, GAUGE_WIDTH, GAUGE_HEIGHT);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  drawDial(ctx, TACHO, reading.rpm);
  drawDial(ctx, SPEEDO, reading.speedKmh);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 64px sans-serif';
  ctx.fillText(String(reading.speedKmh), 384, 112);
  ctx.fillStyle = '#8d96a3';
  ctx.font = '500 18px sans-serif';
  ctx.fillText('km/h', 384, 152);
  ctx.fillStyle = NEEDLE_COLOR;
  ctx.font = '700 34px sans-serif';
  ctx.fillText(reading.gear, 384, 200);
  drawArrow(ctx, -1, reading.arrow === 'left');
  drawArrow(ctx, 1, reading.arrow === 'right');
}
