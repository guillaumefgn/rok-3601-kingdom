// Merges the keyboard and the touch controls into the input read by the rules.
const MOVE_KEYS = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
const FIRE_KEYS = ["Space", "ArrowUp", "KeyW"];

export function createInput({ movePad, fireButton }) {
  const heldKeys = new Set();
  let touchDirection = 0;
  let isTouchFiring = false;

  function press(code) {
    heldKeys.add(code);
  }

  function release(code) {
    return heldKeys.delete(code);
  }

  function releaseAll() {
    heldKeys.clear();
    movePointer.forget();
    firePointer.forget();
  }

  function setTouchDirection(direction) {
    touchDirection = direction;
    movePad.dataset.direction = String(direction);
  }

  function setTouchFiring(isFiring) {
    isTouchFiring = isFiring;
    fireButton.classList.toggle("is-pressed", isFiring);
  }

  // The thumb can slide from one side of the pad to the other without lifting.
  const movePointer = trackPointer(movePad, {
    onMove: (event) => {
      const { left, width } = movePad.getBoundingClientRect();
      setTouchDirection(event.clientX < left + width / 2 ? -1 : 1);
    },
    onEnd: () => setTouchDirection(0),
  });
  const firePointer = trackPointer(fireButton, { onMove: () => setTouchFiring(true), onEnd: () => setTouchFiring(false) });

  function read() {
    const keyDirection = [...heldKeys].reduce((sum, code) => sum + (MOVE_KEYS[code] ?? 0), 0);
    return {
      direction: Math.max(-1, Math.min(1, keyDirection + touchDirection)),
      fire: isTouchFiring || FIRE_KEYS.some((code) => heldKeys.has(code)),
    };
  }

  return { press, release, releaseAll, read };
}

export function isGameKey(code) {
  return code in MOVE_KEYS || FIRE_KEYS.includes(code);
}

// Follows one finger per element, so that the two thumbs never interfere.
function trackPointer(element, { onMove, onEnd }) {
  let pointerId = null;
  element.addEventListener("pointerdown", (event) => {
    if (pointerId !== null) return;
    event.preventDefault();
    pointerId = event.pointerId;
    element.setPointerCapture(pointerId);
    onMove(event);
  });
  element.addEventListener("pointermove", (event) => {
    if (event.pointerId === pointerId) onMove(event);
  });
  const forget = () => {
    pointerId = null;
    onEnd();
  };
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    element.addEventListener(type, (event) => {
      if (event.pointerId === pointerId) forget();
    });
  }
  return { forget };
}
