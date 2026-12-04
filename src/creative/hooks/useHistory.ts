import { useCallback, useReducer } from "react";

type Hist<T> = {
  past: T[];
  present: T;
  future: T[];
  lastKey: string | null;
  lastAt: number;
};

type Action<T> =
  | { type: "set"; update: (prev: T) => T; key?: string; now: number }
  | { type: "undo" }
  | { type: "redo" };

const LIMIT = 60;
const COALESCE_MS = 1000;

function reducer<T>(h: Hist<T>, a: Action<T>): Hist<T> {
  switch (a.type) {
    case "set": {
      // Digitação contínua no mesmo campo vira um único passo de "desfazer".
      const next = a.update(h.present);
      if (a.key && a.key === h.lastKey && a.now - h.lastAt < COALESCE_MS) {
        return { ...h, present: next, lastAt: a.now };
      }
      return {
        past: [...h.past, h.present].slice(-LIMIT),
        present: next,
        future: [],
        lastKey: a.key ?? null,
        lastAt: a.now,
      };
    }
    case "undo": {
      if (!h.past.length) return h;
      return {
        past: h.past.slice(0, -1),
        present: h.past[h.past.length - 1],
        future: [h.present, ...h.future],
        lastKey: null,
        lastAt: 0,
      };
    }
    case "redo": {
      if (!h.future.length) return h;
      return {
        past: [...h.past, h.present],
        present: h.future[0],
        future: h.future.slice(1),
        lastKey: null,
        lastAt: 0,
      };
    }
  }
}

export function useHistory<T>(initial: T) {
  const [h, dispatch] = useReducer(reducer as (h: Hist<T>, a: Action<T>) => Hist<T>, {
    past: [],
    present: initial,
    future: [],
    lastKey: null,
    lastAt: 0,
  });

  const set = useCallback(
    (update: (prev: T) => T, key?: string) =>
      dispatch({ type: "set", update, key, now: Date.now() }),
    []
  );

  return {
    state: h.present,
    set,
    undo: useCallback(() => dispatch({ type: "undo" }), []),
    redo: useCallback(() => dispatch({ type: "redo" }), []),
    canUndo: h.past.length > 0,
    canRedo: h.future.length > 0,
  };
}
