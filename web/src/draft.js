// Shared timing helpers for tiles. Timers live in card._timers so the
// registry can cancel them on dispose; drafts keep what the user just sent on
// screen until the device confirms it or the draft expires.

function later(card, key, fn, ms) {
  const timers = card._timers || (card._timers = {});
  clearTimeout(timers[key]);
  timers[key] = setTimeout(fn, ms);
}

function clearTimers(card) {
  for (const key in card._timers) clearTimeout(card._timers[key]);
  card._timers = null;
}

// Remember optimistic values; after `ms` they are dropped and the tile is
// redrawn from the last state received (card._refresh).
function hold(card, values, ms = 3000) {
  card._draft = { ...card._draft, ...values };
  later(card, "draft", () => { card._draft = null; card._refresh?.(); }, ms);
}

// Value to show for `key`: the draft until the device reports the same value.
function pick(card, key, server, same = (a, b) => a === b) {
  const draft = card._draft;
  if (!draft || !(key in draft)) return server;
  if (server != null && same(draft[key], server)) { delete draft[key]; return server; }
  return draft[key];
}

export { later, clearTimers, hold, pick };
