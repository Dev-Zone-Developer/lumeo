"use client";

type Listener = () => void;
export interface ProgressState {
  visible: boolean;
  value: number; // 0-100
}

let state: ProgressState = { visible: false, value: 0 };
const listeners = new Set<Listener>();
let showTimer: ReturnType<typeof setTimeout> | null = null;
let trickle: ReturnType<typeof setInterval> | null = null;
let hideTimer: ReturnType<typeof setTimeout> | null = null;
let failsafe: ReturnType<typeof setTimeout> | null = null;
let pending = false;

const SHOW_DELAY = 90; // navigations that finish faster than this never show a bar (no flicker)

function set(next: ProgressState) {
  state = next;
  listeners.forEach((l) => l());
}
function clearTimers() {
  if (showTimer) clearTimeout(showTimer);
  if (trickle) clearInterval(trickle);
  if (hideTimer) clearTimeout(hideTimer);
  if (failsafe) clearTimeout(failsafe);
  showTimer = trickle = hideTimer = failsafe = null;
}

export const progress = {
  start() {
    if (pending) return;
    pending = true;
    clearTimers();
    showTimer = setTimeout(() => {
      set({ visible: true, value: 12 });
      trickle = setInterval(() => {
        set({ visible: true, value: state.value + (90 - state.value) * 0.12 });
      }, 180);
    }, SHOW_DELAY);
    failsafe = setTimeout(() => progress.done(), 20000);
  },
  done() {
    if (!pending) return;
    pending = false;
    const wasShown = state.visible;
    clearTimers();
    if (!wasShown) return; // finished before the delay: never displayed
    set({ visible: true, value: 100 });
    hideTimer = setTimeout(() => set({ visible: false, value: 0 }), 280);
  },
  subscribe(l: Listener) {
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  },
  getState: () => state,
};
