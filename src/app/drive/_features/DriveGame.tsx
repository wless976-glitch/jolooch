'use client';

import { Hud } from '@/app/drive/_components/Hud';
import { LaneTestPanel } from '@/app/drive/_components/LaneTestPanel';
import { useDriveGame } from '@/app/drive/_hooks/useDriveGame';

export function DriveGame() {
  const { canvasRef, hud, start } = useDriveGame();

  return (
    <div className="relative h-dvh w-full select-none overflow-hidden bg-black text-white">
      <canvas ref={canvasRef} className="block h-full w-full" />
      <Hud hud={hud} />
      <LaneTestPanel hud={hud} onStart={start} />
    </div>
  );
}
