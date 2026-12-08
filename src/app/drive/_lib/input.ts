import type { DriveInput } from './carPhysics';

const KEY_MAP: Record<string, keyof DriveInput> = {
  KeyW: 'throttle',
  ArrowUp: 'throttle',
  KeyS: 'brake',
  ArrowDown: 'brake',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
  Space: 'handbrake',
};

export function createKeyboard() {
  const input: DriveInput = {
    throttle: false,
    brake: false,
    left: false,
    right: false,
    handbrake: false,
  };
  let isEnterPressed = false;
  let indicatorPress: 'left' | 'right' | null = null;

  const setKey = (event: KeyboardEvent, isDown: boolean) => {
    if (event.code === 'Enter' && isDown) isEnterPressed = true;
    if (event.code === 'KeyQ' && isDown && !event.repeat) indicatorPress = 'left';
    if (event.code === 'KeyE' && isDown && !event.repeat) indicatorPress = 'right';
    const action = KEY_MAP[event.code];
    if (!action) return;
    event.preventDefault();
    input[action] = isDown;
  };
  const onKeyDown = (event: KeyboardEvent) => setKey(event, true);
  const onKeyUp = (event: KeyboardEvent) => setKey(event, false);
  const releaseAll = () => {
    (Object.keys(input) as (keyof DriveInput)[]).forEach((key) => (input[key] = false));
  };

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', releaseAll);

  return {
    input,
    consumeEnter: () => {
      const wasPressed = isEnterPressed;
      isEnterPressed = false;
      return wasPressed;
    },
    // The turn-signal key pressed since the last call (Q left, E right), if any.
    consumeIndicator: () => {
      const pressed = indicatorPress;
      indicatorPress = null;
      return pressed;
    },
    dispose: () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', releaseAll);
    },
  };
}
