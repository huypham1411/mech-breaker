/** Snapshot undo/redo. `take` returns a restorable copy, `restore` applies one. */
export function createHistory(take, restore, limit = 60) {
  let past = [], future = [], now = take();
  const key = (s) => JSON.stringify(s, (k, v) => (k === "glbScene" || k === "glbData" ? undefined : v));
  return {
    commit() {
      const next = take();
      if (key(next) === key(now)) return;
      past.push(now);
      if (past.length > limit) past.shift();
      now = next;
      future = [];
    },
    undo() {
      if (!past.length) return false;
      future.push(now);
      now = past.pop();
      restore(now);
      return true;
    },
    redo() {
      if (!future.length) return false;
      past.push(now);
      now = future.pop();
      restore(now);
      return true;
    },
    get size() { return [past.length, future.length]; },
  };
}
