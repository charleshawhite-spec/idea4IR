import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Lang } from "./i18n";
import type { Company, FocusArea, FocusDraft, Profile } from "../types";

/** A next step the user plans because of a story. Keeps the story's headline and link, since stories age out after three days. */
export interface Action {
  id: string;
  text: string;
  due: string | null; // "2026-12-03"
  done: boolean;
  story: { title: string; url: string; country: string };
}

/** A notebook folder. "inbox" always exists and receives new clips. */
export interface Folder {
  id: string;
  name: string;
}
/** Something kept in the notebook: the user's own note, or a saved article or source with an optional note. */
export interface Clip {
  id: string;
  folder: string;
  kind: "note" | "article" | "source";
  title: string;
  url: string | null;
  meta: string; // outlet and date, or what a source covers
  text: string; // the user's own words
  added: string; // ISO date
  pinned?: boolean; // shown first in its folder
}
export const INBOX = "inbox";

export type Theme = "light" | "dark";

// First visit: follow the device setting once; after that the reader's choice is kept.
const firstTheme = (): Theme => (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
export interface Delivery {
  digestTime: string; // "07:00"
  instant: "priority" | "all" | "off";
}

/** An article the reader opened. Kept in this browser only. */
export interface Opened {
  article: string; // article id
  outlet: string; // outlet id
  at: string; // ISO time
}
const HISTORY_LIMIT = 1000;

interface AppState {
  profile: Profile | null;
  focus: FocusArea[];
  followed: string[]; // ids of outlets from data/outlets.ts
  read: string[]; // alert ids
  actions: Action[];
  folders: Folder[];
  clips: Clip[];
  history: Opened[]; // articles opened on this device, newest first, for the reading-balance page
  company: Company | null; // the Business tab's exposure profile
  theme: Theme;
  lang: Lang;
  delivery: Delivery;
  nextId: number;
}

const KEY = "ewb-state-v3";
const EMPTY: AppState = {
  profile: null, focus: [], followed: [], read: [], actions: [], folders: [{ id: INBOX, name: "Inbox" }], clips: [], history: [], company: null,
  theme: firstTheme(), lang: "en", delivery: { digestTime: "07:00", instant: "priority" }, nextId: 1,
};
const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

// Browser storage can be unavailable (private windows, sandboxed previews). Then the app simply starts empty.
function load(): AppState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const saved = { ...EMPTY, ...(JSON.parse(raw) as Partial<AppState>) };
    return saved.theme === "light" || saved.theme === "dark" ? saved : { ...saved, theme: firstTheme() };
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
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", state.theme);
  }, [state.theme]);
  useEffect(() => {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  }, [state.lang]);

  const withNewFocus = (s: AppState, drafts: FocusDraft[]): AppState => ({
    ...s,
    focus: [...s.focus, ...drafts.map((d, i) => ({ ...d, id: `f${s.nextId + i}`, on: true, sources: [] }))],
    nextId: s.nextId + drafts.length,
  });

  return {
    ...state,
    start: (profile: Profile, drafts: FocusDraft[]) =>
      setState((s) => withNewFocus({ ...EMPTY, profile, theme: s.theme, lang: s.lang, delivery: s.delivery, folders: s.folders, clips: s.clips, history: s.history, company: s.company, nextId: s.nextId }, drafts)),
    addFocus: (draft: FocusDraft) => setState((s) => withNewFocus(s, [draft])),
    updateFocus: (id: string, patch: Partial<FocusArea>) =>
      setState((s) => ({ ...s, focus: s.focus.map((f) => (f.id === id ? { ...f, ...patch } : f)) })),
    removeFocus: (id: string) => setState((s) => ({ ...s, focus: s.focus.filter((f) => f.id !== id) })),
    toggleFollow: (id: string) => setState((s) => ({ ...s, followed: toggle(s.followed, id) })),
    markRead: (id: string) => setState((s) => (s.read.includes(id) ? s : { ...s, read: [...s.read, id] })),
    addAction: (action: Omit<Action, "id" | "done">) =>
      setState((s) => ({ ...s, actions: [...s.actions, { ...action, id: `a${s.nextId}`, done: false }], nextId: s.nextId + 1 })),
    toggleAction: (id: string) => setState((s) => ({ ...s, actions: s.actions.map((a) => (a.id === id ? { ...a, done: !a.done } : a)) })),
    removeAction: (id: string) => setState((s) => ({ ...s, actions: s.actions.filter((a) => a.id !== id) })),
    addFolder: (name: string) => setState((s) => ({ ...s, folders: [...s.folders, { id: `d${s.nextId}`, name }], nextId: s.nextId + 1 })),
    renameFolder: (id: string, name: string) => setState((s) => ({ ...s, folders: s.folders.map((f) => (f.id === id ? { ...f, name } : f)) })),
    removeFolder: (id: string) => {
      if (id === INBOX) throw new Error("The inbox cannot be removed");
      setState((s) => ({ ...s, folders: s.folders.filter((f) => f.id !== id), clips: s.clips.filter((c) => c.folder !== id) }));
    },
    addClip: (clip: Omit<Clip, "id" | "added">) =>
      setState((s) => ({ ...s, clips: [{ ...clip, id: `c${s.nextId}`, added: new Date().toISOString() }, ...s.clips], nextId: s.nextId + 1 })),
    updateClip: (id: string, patch: Partial<Pick<Clip, "folder" | "title" | "text" | "pinned">>) =>
      setState((s) => ({ ...s, clips: s.clips.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
    removeClip: (id: string) => setState((s) => ({ ...s, clips: s.clips.filter((c) => c.id !== id) })),
    addOpened: (article: string, outlet: string) =>
      setState((s) => ({ ...s, history: [{ article, outlet, at: new Date().toISOString() }, ...s.history.filter((h) => h.article !== article)].slice(0, HISTORY_LIMIT) })),
    clearHistory: () => setState((s) => ({ ...s, history: [] })),
    setCompany: (company: Company | null) => setState((s) => ({ ...s, company })),
    setTheme: (theme: Theme) => setState((s) => ({ ...s, theme })),
    setLang: (lang: Lang) => setState((s) => ({ ...s, lang })),
    setDelivery: (delivery: Delivery) => setState((s) => ({ ...s, delivery })),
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
