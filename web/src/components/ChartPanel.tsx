import React, {useMemo, useState} from 'react';
import type {ChartCtx, ChartSpec, ChartState, ChartKind, Filters, Row} from '../lib/types';
import type {Selection} from '../state/DashboardContext';
import {downloadBlob, downloadText, fmt, toCSV} from '../lib/data';

const COLORS = ['#8de0c1', '#8bb8ff', '#e9bb77', '#c7a5f5', '#ee8d9d', '#80d4df', '#d4d98b', '#b2b8c5', '#f0a97a', '#9fd39a'];

type BarItem = {label: string; value: number; color?: string; n?: number};

function Bars({items, scale, showLabels, onSelect}: {items: BarItem[]; scale: 'linear' | 'log'; showLabels: boolean; onSelect?: (label: string) => void}) {
  const projected = (value: number) => scale === 'log' ? Math.log10(Math.max(value, 1e-9)) : value;
  const max = Math.max(1, ...items.map(item => projected(item.value)));
  return <div className="chart-bars">
    {items.map((item, i) => {
      const width = Math.max(0, projected(item.value)) / max * 100;
      return <button type="button" className="bar-row" key={`${item.label}:${i}`} onClick={() => onSelect?.(item.label)} title={`Filter by ${item.label}`}>
        <span>{item.label}</span>
        <span className="bar-track"><i style={{width: `${width}%`, background: item.color || COLORS[i % COLORS.length]}}/></span>
        {showLabels && <b>{fmt(item.value, item.value < 1 ? 3 : 2)}{item.n != null ? ` n=${item.n}` : ''}</b>}
      </button>;
    })}
  </div>;
}

function Scatter({items, xlab, ylab, logX, logY, onSelect}: {items: Row[]; xlab: string; ylab: string; logX: boolean; logY: boolean; onSelect?: (label: string) => void}) {
  if (!items.length) return <div className="chart-empty">No numeric records available for this view.</div>;
  const tx = (v: number) => logX ? Math.log10(Math.max(v, 1e-6)) : v;
  const ty = (v: number) => logY ? Math.log10(Math.max(v, 1e-6)) : v;
  const xs = items.map(point => tx(Number(point.x)));
  const ys = items.map(point => ty(Number(point.y)));
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const W = 660, H = 290, P = {l: 58, r: 18, t: 14, b: 42};
  const px = (v: number) => P.l + ((tx(v) - minX) / (maxX - minX || 1)) * (W - P.l - P.r);
  const py = (v: number) => H - P.b - ((ty(v) - minY) / (maxY - minY || 1)) * (H - P.t - P.b);
  const ticks = (min: number, max: number) => [0, .25, .5, .75, 1].map(t => min + (max - min) * t);
  return <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${ylab} against ${xlab}`}>
    <path d={`M${P.l} ${P.t}V${H - P.b}H${W - P.r}`} fill="none" stroke="var(--line)"/>
    {ticks(minX, maxX).map((value, i) => {
      const x = P.l + ((value - minX) / (maxX - minX || 1)) * (W - P.l - P.r);
      const label = logX ? Math.pow(10, value) : value;
      return <g key={`x${i}`}><line x1={x} x2={x} y1={P.t} y2={H - P.b} stroke="rgba(255,255,255,.05)"/><text x={x} y={H - 10} textAnchor="middle">{fmt(label, Math.abs(label) < 1 ? 3 : 1)}</text></g>;
    })}
    {ticks(minY, maxY).map((value, i) => {
      const y = H - P.b - ((value - minY) / (maxY - minY || 1)) * (H - P.t - P.b);
      const label = logY ? Math.pow(10, value) : value;
      return <g key={`y${i}`}><line x1={P.l} x2={W - P.r} y1={y} y2={y} stroke="rgba(255,255,255,.05)"/><text x={P.l - 6} y={y + 4} textAnchor="end">{fmt(label, Math.abs(label) < 1 ? 3 : 1)}</text></g>;
    })}
    <text x={(W + P.l) / 2} y={H - 1} textAnchor="middle">{xlab}</text>
    <text x={12} y={H / 2} transform={`rotate(-90 12 ${H / 2})`} textAnchor="middle">{ylab}</text>
    {items.map((point, i) => <circle key={i} cx={px(Number(point.x))} cy={py(Number(point.y))} r={4} fill={point.color || COLORS[i % COLORS.length]} opacity=".85" onClick={() => onSelect?.(String(point.label || ''))} style={{cursor: onSelect ? 'pointer' : 'default'}}>
      <title>{point.label}: {fmt(Number(point.x), 4)} / {fmt(Number(point.y), 4)}</title>
    </circle>)}
  </svg>;
}

function Line({points, xlab, ylab}: {points: {label: string; value: number}[]; xlab: string; ylab: string}) {
  if (!points.length) return <div className="chart-empty">No values for this view.</div>;
  const W = 660, H = 290, P = {l: 58, r: 18, t: 16, b: 46};
  const values = points.map(point => point.value);
  const min = Math.min(...values), max = Math.max(...values);
  const px = (i: number) => P.l + (points.length === 1 ? 0 : i / (points.length - 1)) * (W - P.l - P.r);
  const py = (v: number) => H - P.b - ((v - min) / (max - min || 1)) * (H - P.t - P.b);
  const path = points.map((point, i) => `${i ? 'L' : 'M'}${px(i).toFixed(1)} ${py(point.value).toFixed(1)}`).join(' ');
  return <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${ylab} by ${xlab}`}>
    <path d={`M${P.l} ${P.t}V${H - P.b}H${W - P.r}`} fill="none" stroke="var(--line)"/>
    <path d={path} fill="none" stroke="#8de0c1" strokeWidth="2"/>
    {points.map((point, i) => <g key={point.label}><circle cx={px(i)} cy={py(point.value)} r="3.5" fill="#8bb8ff"><title>{point.label}: {fmt(point.value, 3)}</title></circle><text x={px(i)} y={H - 12} textAnchor="middle">{point.label}</text></g>)}
    <text x={(W + P.l) / 2} y={H - 1} textAnchor="middle">{xlab}</text>
    <text x={12} y={H / 2} transform={`rotate(-90 12 ${H / 2})`} textAnchor="middle">{ylab}</text>
  </svg>;
}

function Histogram({values, bins, log, color}: {values: number[]; bins: number; log: boolean; color?: string}) {
  const raw = values.filter(value => value > 0 && Number.isFinite(value));
  const transformed = log ? raw.map(Math.log10) : raw;
  if (!transformed.length) return <div className="chart-empty">No positive values for this view.</div>;
  const lo = Math.min(...transformed), hi = Math.max(...transformed), counts = Array(bins).fill(0);
  transformed.forEach(value => counts[Math.min(bins - 1, Math.floor((value - lo) / (hi - lo || 1) * bins))]++);
  const max = Math.max(...counts, 1);
  return <div className="histogram">{counts.map((count, i) => {
    const a = lo + (hi - lo) * i / bins, b = lo + (hi - lo) * (i + 1) / bins;
    const lower = log ? Math.pow(10, a) : a, upper = log ? Math.pow(10, b) : b;
    return <div key={i} title={`${count} records [${fmt(lower, 3)}, ${fmt(upper, 3)})`}><i style={{height: `${count / max * 100}%`, background: color || '#8de0c1'}}/><small>{fmt(lower, lower < 1 ? 3 : 1)}</small></div>;
  })}</div>;
}

function Heat({rows, cols, values}: {rows: string[]; cols: string[]; values: Record<string, number>}) {
  const present = Object.values(values).filter(value => Number.isFinite(value));
  if (!present.length) return <div className="chart-empty">No values.</div>;
  const max = Math.max(...present), min = Math.min(...present);
  const logMax = Math.log10(Math.max(max, 1e-9)), logMin = Math.log10(Math.max(min, 1e-9));
  return <div className="heat-wrap"><div className="heat-grid" style={{gridTemplateColumns: `minmax(95px,1.2fr) repeat(${cols.length},minmax(52px,1fr))`}}>
    <b></b>{cols.map(col => <b key={col} title={col}>{col}</b>)}
    {rows.map(row => <React.Fragment key={row}>
      <b title={row}>{row}</b>
      {cols.map(col => {
        const value = values[`${row}|${col}`];
        const t = value == null ? 0 : (Math.log10(Math.max(value, 1e-9)) - logMin) / (logMax - logMin || 1);
        return <span key={col} title={`${row} / ${col}: ${value == null ? 'no data' : fmt(value, 3)}`} style={{background: value == null ? 'var(--surface2)' : `rgba(237,137,54,${0.10 + 0.82 * t})`, color: value != null && t > .55 ? '#111' : 'var(--text)'}}>{value == null ? '-' : fmt(value, value < 1 ? 2 : 1)}</span>;
      })}
    </React.Fragment>)}
  </div></div>;
}

function svgSource(id: string) {
  const svg = document.getElementById(id)?.querySelector('svg');
  if (!svg) return null;
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  return new XMLSerializer().serializeToString(clone);
}

function exportSVG(id: string, name: string) {
  const source = svgSource(id);
  if (!source) return;
  downloadText(name, `<?xml version="1.0" encoding="UTF-8"?>\n${source}`, 'image/svg+xml;charset=utf-8');
}

function exportPNG(id: string, name: string) {
  const source = svgSource(id);
  if (!source) return;
  const url = URL.createObjectURL(new Blob([source], {type: 'image/svg+xml;charset=utf-8'}));
  const image = new Image();
  image.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = image.width || 1200;
    canvas.height = image.height || 600;
    const context = canvas.getContext('2d');
    if (context) {
      context.fillStyle = '#0e1117';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0);
      canvas.toBlob(blob => blob && downloadBlob(name, blob), 'image/png');
    }
    URL.revokeObjectURL(url);
  };
  image.onerror = () => URL.revokeObjectURL(url);
  image.src = url;
}

function selectionFor(spec: ChartSpec, label: string): Selection {
  const field = spec.id.includes('task') ? 'task'
    : spec.id.includes('source') ? 'source'
      : spec.id.includes('family') ? 'family'
        : spec.id.includes('method') ? 'method'
          : spec.id.includes('access') ? 'modelAccess'
            : spec.id.includes('peer') ? 'peerReviewed'
              : spec.id.includes('year') ? 'year' : 'q';
  return {field: field as keyof Filters, value: label, label};
}

export function ChartPanel({spec, ctx, state, onChange, onReset, onSelect}: {spec: ChartSpec; ctx: ChartCtx; state: ChartState; onChange: (patch: Partial<ChartState>) => void; onReset: () => void; onSelect?: (selection: Selection) => void}) {
  const [open, setOpen] = useState(false);
  const [explain, setExplain] = useState(false);
  const out = useMemo(() => spec.getData({...ctx, state}), [spec, ctx, state]);
  const panelId = `panel-${spec.id}`;
  const nSources = useMemo(() => new Set(ctx.rows.map(row => row.source_id).filter(Boolean)).size, [ctx.rows]);
  const nObs = typeof out?.n === 'number' ? out.n : Array.isArray(out?.items) ? out.items.length : ctx.rows.length;
  const caveat = spec.caveat?.({...ctx, state}) || (nSources <= 2 ? `Source concentration warning: this view uses ${nSources} source(s).` : nObs < 5 ? `Low-n warning: n=${nObs}.` : '');
  const click = (label: string) => onSelect?.(selectionFor(spec, label));

  const exportCSV = () => {
    const rows = out?.csvRows || (out?.items || []).map((item: Row) => ({label: item.label, value: item.value, n: item.n, x: item.x, y: item.y}));
    downloadText(`${spec.id}.csv`, toCSV(rows.length ? rows : ctx.rows.slice(0, 500)), 'text/csv;charset=utf-8');
  };
  const exportJSON = () => downloadText(`${spec.id}.state.json`, JSON.stringify({spec: spec.id, state, filters: ctx.filters, layer: spec.layer, n: nObs, nSources, generatedAt: new Date().toISOString()}, null, 2), 'application/json');
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {
      window.prompt('Copy this share link', window.location.href);
    }
  };

  return <article className="chart-panel" id={panelId} data-chart-id={spec.id} data-chart-kind={state.kind} data-n={nObs} data-sources={nSources} data-testid="chart-panel">
    <div className="chart-head">
      <div>
        <span className="eyebrow">{spec.layer} | n={nObs} | {nSources} source(s) | INTERACTIVE</span>
        <h3>{spec.title}</h3>
        <p>{spec.desc}</p>
      </div>
      <div className="panel-actions">
        <button className="icon-btn" onClick={() => setExplain(value => !value)} title="Explain this chart">Info</button>
        <button className="icon-btn" onClick={() => setOpen(value => !value)} title="Chart controls" data-testid="chart-controls">Controls</button>
        <button className="icon-btn" onClick={copyLink} title="Copy share link">Link</button>
        <button className="icon-btn" onClick={exportCSV} title="Export CSV">CSV</button>
        <button className="icon-btn" onClick={() => exportSVG(panelId, `${spec.id}.svg`)} title="Export SVG">SVG</button>
        <button className="icon-btn" onClick={() => exportPNG(panelId, `${spec.id}.png`)} title="Export PNG">PNG</button>
        <button className="icon-btn" onClick={exportJSON} title="Export chart state JSON">JSON</button>
      </div>
    </div>
    {explain && <div className="explain-box"><b>How to read</b><p>Layer: {spec.layer}. N={nObs} visible records from {nSources} source(s). {spec.layer === 'EMPIRICAL' ? 'Uses real estimate rows only.' : 'Uses curated/reference inputs, not empirical observations.'} {caveat}</p></div>}
    {caveat && <div className={`caveat ${nSources <= 2 ? 'warn' : ''}`}>{caveat}</div>}
    {open && <div className="control-drawer" data-testid="control-drawer">
      <label>Chart type<select value={state.kind} onChange={e => onChange({kind: e.target.value as ChartKind})}>{spec.kinds.map(kind => <option key={kind} value={kind}>{kind}</option>)}</select></label>
      <label>Metric<select value={state.metric} onChange={e => onChange({metric: e.target.value as ChartState['metric']})}><option value="energy_wh_harmonized_numeric">Harmonized Wh</option><option value="energy_wh_numeric">Reported Wh</option></select></label>
      <label>Group by<select value={state.groupBy || 'task'} onChange={e => onChange({groupBy: e.target.value})}><option value="task">task</option><option value="family">family</option><option value="source_name">source</option><option value="method">method</option><option value="peer_reviewed">peer review</option><option value="source_year">year</option></select></label>
      <label>Color by<select value={state.colorBy || 'family'} onChange={e => onChange({colorBy: e.target.value})}><option value="family">family</option><option value="source_name">source</option><option value="task">task</option></select></label>
      <label>Aggregation<select value={state.agg} onChange={e => onChange({agg: e.target.value as ChartState['agg']})}>{['mean', 'median', 'sum', 'count', 'min', 'max'].map(key => <option key={key}>{key}</option>)}</select></label>
      <label>Scale<select value={state.scale} onChange={e => onChange({scale: e.target.value as ChartState['scale']})}><option value="linear">Linear</option><option value="log">Log10</option></select></label>
      <label>Sort<select value={state.sort} onChange={e => onChange({sort: e.target.value as ChartState['sort']})}><option value="desc">Value desc</option><option value="asc">Value asc</option><option value="label">Label</option></select></label>
      {state.kind === 'histogram' && <label>Bins<input type="range" min={6} max={30} value={state.bins} onChange={e => onChange({bins: Number(e.target.value)})} data-testid="bins-control"/><span>{state.bins}</span></label>}
      {state.topN != null && <label>Top N<input type="range" min={5} max={40} value={state.topN} onChange={e => onChange({topN: Number(e.target.value)})} data-testid="top-n-control"/><span>{state.topN}</span></label>}
      <label className="toggle"><span>Show labels</span><input type="checkbox" checked={state.showLabels} onChange={e => onChange({showLabels: e.target.checked})}/></label>
      <label className="toggle"><span>Normalize</span><input type="checkbox" checked={state.normalize} onChange={e => onChange({normalize: e.target.checked})}/></label>
      <button className="btn secondary small" onClick={onReset}>Reset chart</button>
    </div>}
    <div className="chart-body" data-render-kind={state.kind} data-testid="chart-body">
      {out?.kind === 'bar' && <Bars items={out.items || []} scale={state.scale} showLabels={state.showLabels} onSelect={onSelect ? click : undefined}/>}
      {out?.kind === 'scatter' && <Scatter items={out.items || []} xlab={out.xlab || 'x'} ylab={out.ylab || 'y'} logX={!!out.logX} logY={!!out.logY} onSelect={onSelect ? click : undefined}/>}
      {out?.kind === 'histogram' && <Histogram values={out.values || []} bins={state.bins || 12} log={state.scale === 'log'} color={out.color}/>}
      {out?.kind === 'heatmap' && <Heat rows={out.rows || []} cols={out.cols || []} values={out.values || {}}/>}
      {out?.kind === 'line' && <Line points={out.points || []} xlab={out.xlab || 'x'} ylab={out.ylab || 'y'}/>}
      {out?.kind === 'table' && <div className="macro-table"><table><thead><tr>{(out.columns || []).map((column: string) => <th key={column}>{column}</th>)}</tr></thead><tbody>{(out.rows || []).map((row: Row, i: number) => <tr key={i}>{(out.columns || []).map((column: string) => <td key={column}>{String(row[column] ?? '-')}</td>)}</tr>)}</tbody></table></div>}
      {out?.kind === 'note' && <div className="chart-empty">{out.message}</div>}
    </div>
  </article>;
}
