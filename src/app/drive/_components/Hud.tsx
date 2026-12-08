import type { HudState } from '@/app/drive/_lib/constants';

const LANE_LABEL: Record<HudState['lane'], string> = {
  left: 'Зүүн эгнээ',
  right: 'Баруун эгнээ',
  between: 'Эгнээний шугам дээр',
  oncoming: 'Эсрэг урсгал!',
};

function Arrow({ side, isOn }: { side: 'left' | 'right'; isOn: boolean }) {
  return (
    <div
      className={`flex h-10 w-12 items-center justify-center rounded-md text-2xl font-black ${
        isOn ? 'animate-pulse bg-green-500 text-black' : 'bg-black/55 text-zinc-500'
      }`}
    >
      {side === 'left' ? '◀' : '▶'}
    </div>
  );
}

export function Hud({ hud }: { hud: HudState }) {
  const isActive = hud.status === 'running' || hud.status === 'countdown';
  if (!isActive) return null;
  const isSpeeding = hud.speedKmh > hud.speedLimit;
  const lastMistake = hud.mistakes.at(-1);

  return (
    <div className="pointer-events-none absolute inset-0">
      <div className="absolute left-1/2 top-4 w-[min(40rem,90%)] -translate-x-1/2 rounded-xl bg-black/65 px-5 py-3 text-center">
        <div className="text-xs uppercase tracking-widest text-amber-300">Даалгавар</div>
        <div className="mt-1 text-lg font-semibold leading-snug">{hud.task}</div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-amber-400"
            style={{ width: `${Math.round(hud.progress * 100)}%` }}
          />
        </div>
      </div>

      <div className="absolute left-4 top-4 space-y-2 font-mono text-sm">
        <div className="rounded-md bg-black/65 px-3 py-2">
          Оноо <span className="text-xl font-bold">{hud.score}</span>
          <span className="text-zinc-400"> / тэнцэх {hud.passScore}</span>
        </div>
        <div className="rounded-md bg-black/65 px-3 py-2">
          Хугацаа <span className="font-bold">{hud.timeLeft.toFixed(0)}</span> с
        </div>
      </div>

      <div className="absolute right-4 top-4 flex items-center gap-3 rounded-md bg-black/65 px-3 py-2 font-mono">
        <div className="flex h-12 w-12 items-center justify-center rounded-full border-4 border-red-600 bg-white text-lg font-bold text-black">
          {hud.speedLimit}
        </div>
        <div className={`text-3xl font-bold ${isSpeeding ? 'text-red-400' : ''}`}>
          {hud.speedKmh}
          <span className="ml-1 text-sm text-zinc-400">км/ц</span>
        </div>
      </div>

      <div className="absolute bottom-6 left-6 flex items-center gap-2">
        <Arrow side="left" isOn={hud.indicator === 'left'} />
        <div className="rounded-md bg-black/65 px-3 py-2 text-sm">
          <div className="font-semibold">{LANE_LABEL[hud.lane]}</div>
          <div className="text-xs text-zinc-400">Q / E — дохио</div>
        </div>
        <Arrow side="right" isOn={hud.indicator === 'right'} />
      </div>

      {lastMistake && (
        <div
          key={lastMistake.id}
          className="absolute bottom-6 right-6 max-w-sm rounded-md bg-red-600/90 px-4 py-2 text-sm font-semibold"
        >
          −{lastMistake.penalty} · {lastMistake.text}
        </div>
      )}

      {hud.status === 'countdown' && (
        <div className="absolute inset-0 flex items-center justify-center text-8xl font-black drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]">
          {Math.ceil(hud.countdown)}
        </div>
      )}
    </div>
  );
}
