export const dragState = { active: false, pending: false };

export function startDrag() {
  dragState.active = true;
}

export function endDrag() {
  dragState.active = false;
  dragState.pending = false;
}
