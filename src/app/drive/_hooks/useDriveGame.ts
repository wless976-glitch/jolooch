import { useEffect, useRef, useState } from 'react';
import { INITIAL_HUD, type HudState } from '@/app/drive/_lib/constants';
import { createDriveEngine, type DriveEngine } from '@/app/drive/_lib/engine';

export function useDriveGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<DriveEngine | null>(null);
  const [hud, setHud] = useState<HudState>(INITIAL_HUD);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = createDriveEngine(canvas, setHud);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  return { canvasRef, hud, start: () => engineRef.current?.start() };
}
