import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { FocusArea, FocusDraft, Profile } from "../types";

interface AppState {
  profile: Profile | null;
  focus: FocusArea[];
  followed: string[]; // ids of outlets from data/outlets.ts
  nextId: number;
}

const KEY = "ewb-state-v2";
const EMPTY: AppState = { profile: null, focus: [], followed: [], nextId: 1 };

// Browser storage can be unavailable (private windows, sandboxed previews). Then the app simply starts empty.
function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as AppState) : EMPTY;
  } catch {
    return EMPTY;
  }
}
function save(state: AppState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* not persisted; the session still works */
  }
}

function useAppState() {
  const [state, setState] = useState<AppState>(load);
  useEffect(() => save(state), [state]);

  const withNewFocus = (s: AppState, drafts: FocusDraft[]): AppState => ({
    ...s,
    focus: [...s.focus, ...drafts.map((d, i) => ({ ...d, id: `f${s.nextId + i}`, on: true, sources: [] }))],
    nextId: s.nextId + drafts.length,
  });

  return {
    ...state,
    start: (profile: Profile, drafts: FocusDraft[]) => setState(withNewFocus({ ...EMPTY, profile }, drafts)),
    addFocus: (draft: FocusDraft) => setState((s) => withNewFocus(s, [draft])),
    updateFocus: (id: string, patch: Partial<FocusArea>) =>
      setState((s) => ({ ...s, focus: s.focus.map((f) => (f.id === id ? { ...f, ...patch } : f)) })),
    removeFocus: (id: string) => setState((s) => ({ ...s, focus: s.focus.filter((f) => f.id !== id) })),
    toggleFollow: (id: string) =>
      setState((s) => ({ ...s, followed: s.followed.includes(id) ? s.followed.filter((x) => x !== id) : [...s.followed, id] })),
  };
}

type Store = ReturnType<typeof useAppState>;
const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  return <StoreContext.Provider value={useAppState()}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside <StoreProvider>");
  return store;
}

/** For pages that only render once setup is done. */
export function useProfile(): Profile {
  const { profile } = useStore();
  if (!profile) throw new Error("No profile: this page must only render after setup");
  return profile;
}
