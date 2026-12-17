import React from 'react';
import {useDashboard} from '../state/DashboardContext';
import {hasNum, n} from '../lib/data';
import type {Filters} from '../lib/types';

const FIELD_LABELS: Record<string, string> = {
  family: 'family', task: 'task', source: 'source', method: 'method',
  modelAccess: 'access', peerReviewed: 'peer review', year: 'year', q: 'search',
};

export default function FilterBar() {
  const ctx = useDashboard();
  const {filters, patchFilters, options, rows, allRows, selection, clearSelection, undo, redo, canUndo, canRedo, resetAll, exportRows, data} = ctx;
  if (!data) return null;

  const validAll = allRows.filter(r => hasNum(r.energy_wh_numeric)).length;
  const validRows = rows.filter(r => hasNum(r[filters.harmonized ? 'energy_wh_harmonized_numeric' : 'energy_wh_numeric'])).length;
  const sourceCount = new Set(rows.map(r => r.source_id).filter(Boolean)).size;
  const sourceRows = data.sources?.length || 0;
  const validSources = new Set(allRows.filter(r => hasNum(r.energy_wh_numeric)).map(r => r.source_id)).size;
  const jegham = data.summary?.source_counts?.JEGHAM2025 || allRows.filter(r => r.source_id === 'JEGHAM2025' && hasNum(r.energy_wh_numeric)).length;
  const positives = allRows.map(r => n(r.energy_wh_numeric)).filter(v => Number.isFinite(v) && v > 0);
  const computedOrders = positives.length ? Math.log10(Math.max(...positives) / Math.min(...positives)).toFixed(2) : '?';

  const select = (key: keyof Filters, label: string, allLabel: string, values: string[]) => (
    <label>{label}
      <select value={filters[key] as string} onChange={e => patchFilters({[key]: e.target.value} as Partial<Filters>)}>
        <option value="all">{allLabel}</option>
        {values.map(value => <option key={value} value={value}>{value}</option>)}
      </select>
    </label>
  );

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(ctx.shareLink());
    } catch {
      window.prompt('Copy this share link', ctx.shareLink());
    }
  };

  return (
    <section className="global-filter-bar" data-testid="global-filter-bar" aria-label="Global filters">
      <div className="gfb-row">
        <label>Search<input value={filters.q} onChange={e => patchFilters({q: e.target.value})} placeholder="model, task, source, estimate ID"/></label>
        {select('family', 'Family', 'All families', options.families)}
        {select('task', 'Task', 'All tasks', options.tasks)}
        {select('source', 'Source', 'All sources', options.sources)}
        {select('method', 'Method', 'All methods', options.methods)}
        {select('modelAccess', 'Access', 'All access', options.access)}
        {select('peerReviewed', 'Peer review', 'All', options.peer)}
        {select('year', 'Source year', 'All years', options.years)}
        <label className="toggle"><span>Harmonized metric</span><input type="checkbox" checked={filters.harmonized} onChange={e => patchFilters({harmonized: e.target.checked})}/></label>
      </div>
      <div className="gfb-row meta">
        <div className="live-count" data-testid="live-count">
          <b>{rows.length}</b> / {allRows.length} records visible - <b>{validRows}</b> with numeric {filters.harmonized ? 'harmonized' : 'reported'} energy - <b>{sourceCount}</b> source(s)
        </div>
        <div className="gfb-actions">
          <button className="btn secondary small" onClick={undo} disabled={!canUndo}>Undo</button>
          <button className="btn secondary small" onClick={redo} disabled={!canRedo}>Redo</button>
          <button className="btn secondary small" onClick={exportRows} disabled={!rows.length}>CSV</button>
          <button className="btn secondary small" onClick={copyLink}>Share</button>
          <button className="btn secondary small" onClick={resetAll}>Reset</button>
        </div>
      </div>
      <div className="chips">
        {(['family', 'task', 'source', 'method', 'modelAccess', 'peerReviewed', 'year'] as (keyof Filters)[]).map(key => filters[key] !== 'all' && (
          <button key={key} className="chip" onClick={() => patchFilters({[key]: 'all'} as Partial<Filters>)}>{FIELD_LABELS[key]}:{String(filters[key])} x</button>
        ))}
        {filters.q && <button className="chip" onClick={() => patchFilters({q: ''})}>search:{filters.q} x</button>}
        {selection && <button className="chip" onClick={clearSelection}>selected:{selection.value} x</button>}
      </div>
      {sourceCount > 0 && sourceCount <= 2 && <div className="warning-banner">Source concentration warning: this view uses {sourceCount} source(s). Avoid generalizing from a single-source slice.</div>}
      <div className="honesty-note">
        Denominators: {validAll} usable scalar-energy records of {allRows.length} total; {validSources} sources with valid estimates of {sourceRows} source records.
        Preserved report copy: 132/134 usable - 91 from JEGHAM2025 (68.9%) - 6.12 orders - 12 sources - 19 tasks - 1.76x matched chat spread - 15.3x Algeria vs France.
        Current data computes {computedOrders} orders from observed min/max and {jegham}/{validAll} JEGHAM2025; both are shown without replacing the published copy.
      </div>
    </section>
  );
}
