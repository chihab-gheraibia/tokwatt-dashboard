import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {useLocation} from 'react-router-dom';
import type {ChartState, Dataset, Filters, Row} from '../lib/types';
import {DEFAULT_FILTERS} from '../lib/types';
import {applyFilters, downloadText, enrichRows, toCSV} from '../lib/data';
import {encodeState, readHashState, writeHashState} from '../lib/urlState';

export type Selection = {field: keyof Filters; value: string; label: string};

type Snapshot = {
  filters: Filters;
  chartStates: Record<string, Partial<ChartState>>;
  selection: Selection | null;
};

type DashboardValue = {
  data: Dataset | null;
  error: boolean;
  loading: boolean;
  filters: Filters;
  chartStates: Record<string, Partial<ChartState>>;
  selection: Selection | null;
  allRows: Row[];
  rows: Row[];
  options: Record<string, string[]>;
  patchFilters: (patch: Partial<Filters>) => void;
  setFilters: (filters: Filters) => void;
  patchChartState: (id: string, patch: Partial<ChartState>) => void;
  resetChartState: (id: string) => void;
  applySelection: (selection: Selection) => void;
  clearSelection: () => void;
  resetAll: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  exportRows: () => void;
  shareLink: () => string;
};

const STORAGE_KEY = 'tokwatt-dashboard-state-v1';
const DashboardCtx = createContext<DashboardValue | null>(null);

function storedSnapshot(): Partial<Snapshot> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function initialSnapshot(): Snapshot {
  let hashed: Partial<Snapshot> | null = null;
  try {
    hashed = readHashState<Snapshot>();
  } catch {
    hashed = null;
  }
  const base = hashed || storedSnapshot() || {};
  return {
    filters: {...DEFAULT_FILTERS, ...(base.filters || {})},
    chartStates: base.chartStates || {},
    selection: base.selection || null,
  };
}

export function DashboardProvider({children}: {children: React.ReactNode}) {
  const location = useLocation();
  const [history, setHistory] = useState<Snapshot[]>(() => [initialSnapshot()]);
  const [cursor, setCursor] = useState(0);
  const current = history[cursor] || history[0];

  const [data, setData] = useState<Dataset | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let live = true;
    fetch(`${import.meta.env.BASE_URL}data/dashboard.json`)
      .then(r => {
        if (!r.ok) throw new Error('missing dataset');
        return r.json();
      })
      .then(d => {
        if (live) setData(d);
      })
      .catch(() => {
        if (live) setError(true);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, []);

  const commit = useCallback((next: Snapshot) => {
    setHistory(previous => [...previous.slice(0, cursor + 1), next]);
    setCursor(previous => previous + 1);
  }, [cursor]);

  const setFilters = useCallback((filters: Filters) => commit({...current, filters}), [commit, current]);
  const patchFilters = useCallback((patch: Partial<Filters>) => commit({...current, filters: {...current.filters, ...patch}}), [commit, current]);
  const patchChartState = useCallback((id: string, patch: Partial<ChartState>) => {
    commit({...current, chartStates: {...current.chartStates, [id]: {...(current.chartStates[id] || {}), ...patch}}});
  }, [commit, current]);
  const resetChartState = useCallback((id: string) => {
    const chartStates = {...current.chartStates};
    delete chartStates[id];
    commit({...current, chartStates});
  }, [commit, current]);
  const applySelection = useCallback((selection: Selection) => {
    commit({...current, selection, filters: {...current.filters, [selection.field]: selection.value}});
  }, [commit, current]);
  const clearSelection = useCallback(() => commit({...current, selection: null}), [commit, current]);
  const resetAll = useCallback(() => commit({filters: {...DEFAULT_FILTERS}, chartStates: {}, selection: null}), [commit]);
  const undo = useCallback(() => setCursor(c => Math.max(0, c - 1)), []);
  const redo = useCallback(() => setCursor(c => Math.min(history.length - 1, c + 1)), [history.length]);

  const allRows = useMemo(() => data ? enrichRows(data) : [], [data]);
  const rows = useMemo(() => applyFilters(allRows, current.filters), [allRows, current.filters]);
  const options = useMemo(() => ({
    families: Array.from(new Set(allRows.map(r => r.family).filter(Boolean))).sort(),
    tasks: Array.from(new Set(allRows.map(r => r.task).filter(Boolean))).sort(),
    sources: Array.from(new Set(allRows.map(r => r.source_name || r.source_id).filter(Boolean))).sort(),
    methods: Array.from(new Set(allRows.map(r => r.method || 'Not specified').filter(Boolean))).sort(),
    access: Array.from(new Set(allRows.map(r => r.model_access || 'unknown').filter(Boolean))).sort(),
    peer: Array.from(new Set(allRows.map(r => r.peer_reviewed || 'unknown').filter(Boolean))).sort(),
    years: Array.from(new Set(allRows.map(r => String(r.source_year || '')).filter(Boolean))).sort(),
  }), [allRows]);

  const serialized = useMemo(() => encodeState(current), [current]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, serialized);
    } catch {}
  }, [serialized]);
  useEffect(() => {
    if (!serialized) return;
    const nextHash = `#${location.pathname}?s=${encodeURIComponent(serialized)}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}${nextHash}`);
    }
  }, [serialized, location.pathname]);

  const exportRows = useCallback(() => {
    if (!rows.length) return;
    downloadText('tokwatt-filtered-estimates.csv', toCSV(rows), 'text/csv;charset=utf-8');
  }, [rows]);
  const shareLink = useCallback(() => window.location.href, []);

  const value = useMemo<DashboardValue>(() => ({
    data, error, loading,
    filters: current.filters,
    chartStates: current.chartStates,
    selection: current.selection,
    allRows, rows, options,
    patchFilters, setFilters, patchChartState, resetChartState,
    applySelection, clearSelection, resetAll, undo, redo,
    canUndo: cursor > 0,
    canRedo: cursor < history.length - 1,
    exportRows, shareLink,
  }), [data, error, loading, current, allRows, rows, options, patchFilters, setFilters, patchChartState, resetChartState, applySelection, clearSelection, resetAll, undo, redo, cursor, history.length, exportRows, shareLink]);

  return <DashboardCtx.Provider value={value}>{children}</DashboardCtx.Provider>;
}

export function useDashboard(): DashboardValue {
  const value = useContext(DashboardCtx);
  if (!value) throw new Error('useDashboard must be used inside DashboardProvider');
  return value;
}
