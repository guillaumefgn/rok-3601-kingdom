export function finishLevel(state, status, events) {
  state.status = status;
  events.push({ type: status === "won" ? "levelWon" : "levelLost", x: state.soul.x, y: state.soul.y });
}
