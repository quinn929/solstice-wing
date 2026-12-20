export function createInput(canvas, onAction) {
  const keys = new Set();
  const state = {
    pitch: 0,
    roll: 0,
    yaw: 0,
    throttleDelta: 0,
    brake: false,
    mouseSteer: false,
    mousePitch: 0,
    mouseRoll: 0,
    pointerX: 0,
    pointerY: 0,
  };

  function handleKeyDown(e) {
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (!keys.has(code)) {
      keys.add(code);
      if (code === 'KeyC') onAction('toggleCamera');
      else if (code === 'KeyF') onAction('toggleFlaps');
      else if (code === 'KeyG') onAction('dropSupply');
      else if (code === 'KeyP' || code === 'Escape') onAction('togglePause');
      else if (code === 'KeyM') onAction('toggleMute');
      else if (code === 'KeyR') onAction('restart');
      else if (code === 'Enter') onAction('confirm');
      else if (code === 'Digit1') onAction('selectSortie', 0);
      else if (code === 'Digit2') onAction('selectSortie', 1);
      else if (code === 'Digit3') onAction('selectSortie', 2);
      else if (code === 'Digit4') onAction('selectSortie', 3);
      else if (code === 'Digit5') onAction('selectSortie', 4);
      else if (code === 'Tab') {
        e.preventDefault();
        onAction('cycleSortie');
      }
    }
  }

  function handleKeyUp(e) {
    keys.delete(e.code);
  }

  function handlePointerMove(e) {
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    state.pointerX = nx;
    state.pointerY = ny;
    if (state.mouseSteer) {
      state.mouseRoll = Math.max(-1, Math.min(1, nx * 1.4));
      state.mousePitch = Math.max(-1, Math.min(1, ny * 1.4));
    }
  }

  function handlePointerDown(e) {
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    onAction('pointerClick', { x, y, width: rect.width, height: rect.height });
    if (e.button === 2) {
      state.mouseSteer = !state.mouseSteer;
      if (!state.mouseSteer) {
        state.mousePitch = 0;
        state.mouseRoll = 0;
      }
    }
  }

  function handleWheel(e) {
    onAction('wheelThrottle', e.deltaY < 0 ? 0.06 : -0.06);
  }

  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerdown', handlePointerDown);
  window.addEventListener('wheel', handleWheel, { passive: true });
  window.addEventListener('contextmenu', (e) => e.preventDefault());

  function sample() {
    let pitch = 0;
    let roll = 0;
    let yaw = 0;
    let throttleDelta = 0;

    if (keys.has('KeyS') || keys.has('ArrowDown')) pitch += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) pitch -= 1;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) roll -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) roll += 1;
    if (keys.has('KeyZ')) yaw -= 1;
    if (keys.has('KeyX')) yaw += 1;
    if (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyE')) throttleDelta += 1;
    if (keys.has('ControlLeft') || keys.has('ControlRight') || keys.has('KeyQ')) throttleDelta -= 1;

    state.pitch = pitch !== 0 ? pitch : state.mousePitch;
    state.roll = roll !== 0 ? roll : state.mouseRoll;
    state.yaw = yaw;
    state.throttleDelta = throttleDelta;
    state.brake = keys.has('Space') || keys.has('KeyB');
    return state;
  }

  return { sample, keys, state };
}
