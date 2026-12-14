// Small helpers for data the app keeps on this device (localStorage, with an
// in-memory fallback when storage is blocked) and for CSV downloads.
import { useEffect, useState } from 'react';

export const PREFIX = 'mldsp-sim:';
/** Fired whenever stored data changes; same event the test results use. */
export const CHANGE_EVENT = 'mldsp-results-changed';

const memory = new Map<string, string>();

export function readJSON<T>(key: string): T | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(PREFIX + key);
  } catch {
    /* fall back to memory */
  }
  raw = raw ?? memory.get(PREFIX + key) ?? null;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function writeJSON(key: string, value: unknown | null, notify = true) {
  const k = PREFIX + key;
  if (value === null) memory.delete(k);
  else memory.set(k, JSON.stringify(value));
  try {
    if (value === null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(value));
  } catch {
    /* memory copy is enough for this session */
  }
  if (notify) window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Clears every key this module stored in memory (localStorage is cleared by the caller). */
export function clearMemory() {
  memory.clear();
}

export function useStoreVersion() {
  const [v, setV] = useState(0);
  useEffect(() => {
    const on = () => setV((x) => x + 1);
    window.addEventListener(CHANGE_EVENT, on);
    return () => window.removeEventListener(CHANGE_EVENT, on);
  }, []);
  return v;
}

// ---- Participant ID: an anonymous code that links tests and surveys in the exports ----

export const getParticipantId = () => readJSON<string>('participant') ?? '';
export const setParticipantId = (id: string) => writeJSON('participant', id.trim() ? id.trim() : null);

// ---- CSV ----

export function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  // Leading BOM so Excel opens accented characters and symbols (σ, ≥, —) correctly.
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
