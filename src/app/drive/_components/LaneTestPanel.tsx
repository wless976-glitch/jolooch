import type { HudState } from '@/app/drive/_lib/constants';

const STEPS = [
  'Толиор хойд болон хажуу талаа шалга.',
  'Шилжих тал руугаа дохио өг — шилжихээс дор хаяж 2 секундийн өмнө.',
  'Тухайн эгнээгээр ирж буй машинд зам тавьж өг, зай гарахыг хүлээ.',
  'Жигд шилжээд, эгнээндээ ормогц дохиогоо унтраа.',
  'Үргэлжилсэн шугам дээр эгнээ бүү соль, 60 км/ц-аас бүү хэтрүүл.',
];

const CONTROLS = [
  ['W / ↑', 'Хурдлах'],
  ['S / ↓', 'Тоормос'],
  ['A D / ← →', 'Жолоо'],
  ['Q', 'Зүүн дохио'],
  ['E', 'Баруун дохио'],
  ['Enter', 'Эхлэх'],
];

const RESULT_TITLE: Partial<Record<HudState['status'], string>> = {
  passed: 'Тэнцлээ!',
  failed: 'Тэнцсэнгүй',
  crashed: 'Осол гарлаа',
  timeout: 'Хугацаа дууслаа',
};

function Results({ hud }: { hud: HudState }) {
  const isPassed = hud.status === 'passed';
  return (
    <div className="space-y-4">
      <div className="text-center">
        <div className={`text-3xl font-black ${isPassed ? 'text-green-400' : 'text-red-400'}`}>
          {RESULT_TITLE[hud.status]}
        </div>
        {hud.status === 'crashed' && <div className="mt-1 text-zinc-300">{hud.task}</div>}
        <div className="mt-2 text-lg">
          Оноо <span className="font-bold">{hud.score}</span>
          <span className="text-zinc-400"> / тэнцэх {hud.passScore}</span>
          <span className="text-zinc-400"> · {hud.laneChanges} удаа эгнээ сольсон</span>
        </div>
      </div>
      {hud.mistakes.length === 0 ? (
        <div className="rounded-lg bg-green-900/40 px-4 py-3 text-center text-green-200">
          Алдаа гаргасангүй. Сайн байна!
        </div>
      ) : (
        <ul className="space-y-1.5">
          {hud.mistakes.map((mistake) => (
            <li
              key={mistake.id}
              className="flex justify-between gap-3 rounded-md bg-red-950/50 px-3 py-2 text-sm"
            >
              <span>{mistake.text}</span>
              <span className="shrink-0 font-bold text-red-300">−{mistake.penalty}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Briefing() {
  return (
    <div className="space-y-4">
      <p className="text-zinc-300">
        Олон эгнээтэй замаар явж, саадыг тойрохын тулд аюулгүйгээр эгнээ солино. 100 онооноос
        алдаа бүрт хасагдана.
      </p>
      <ol className="list-decimal space-y-1 pl-5 text-sm text-zinc-200">
        {STEPS.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <div className="grid grid-cols-3 gap-2 text-sm">
        {CONTROLS.map(([key, label]) => (
          <div key={key} className="rounded-md bg-white/5 px-3 py-2">
            <div className="font-mono text-amber-300">{key}</div>
            <div className="text-zinc-300">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function LaneTestPanel({ hud, onStart }: { hud: HudState; onStart: () => void }) {
  if (hud.status === 'running' || hud.status === 'countdown') return null;
  const isFinished = hud.status !== 'ready';

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-full w-full max-w-xl overflow-y-auto rounded-2xl border border-white/10 bg-zinc-900/95 p-6 shadow-2xl">
        <div className="mb-4 text-center">
          <div className="text-xs uppercase tracking-[0.3em] text-zinc-400">Тест</div>
          <h1 className="text-2xl font-bold">Эгнээ солих</h1>
        </div>
        {isFinished ? <Results hud={hud} /> : <Briefing />}
        <button
          type="button"
          onClick={onStart}
          className="mt-5 w-full rounded-lg bg-red-600 py-3 text-lg font-bold hover:bg-red-500"
        >
          {isFinished ? 'Дахин оролдох' : 'Эхлэх'} <span className="text-sm opacity-70">(Enter)</span>
        </button>
      </div>
    </div>
  );
}
