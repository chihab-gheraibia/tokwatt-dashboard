import React, {useMemo} from 'react';
import type {ChartCtx, ChartSpec, ChartState, Filters, Row} from './lib/types';
import {useDashboard} from './state/DashboardContext';
import {groupAgg, hasNum, n, unique} from './lib/data';
import {ChartPanel} from './components/ChartPanel';

const FAM: Record<string, string> = {classic: '#91a0b2', text: '#4299e1', image: '#48bb78', video: '#ed8936', agentic: '#d53f8c'};

type Metric = ChartState['metric'];
const baseState = (metric: Metric, overrides: Partial<ChartState> = {}): ChartState => ({
  kind: 'bar', metric, agg: 'count', bins: 12, scale: 'linear', sort: 'desc', topN: 20,
  showLabels: true, normalize: false, ...overrides,
});
const sortItems = (items: {label: string; value: number; color?: string; n?: number}[], state: ChartState) => items
  .filter(item => Number.isFinite(item.value))
  .sort((a, b) => state.sort === 'label' ? a.label.localeCompare(b.label) : state.sort === 'asc' ? a.value - b.value : b.value - a.value)
  .slice(0, state.topN);
const positive = (rows: Row[], key: string) => rows.filter(row => hasNum(row[key]) && n(row[key]) > 0);

export default function Charts() {
  const ctx = useDashboard();
  const {data, filters, chartStates, rows, allRows, patchChartState, resetChartState, applySelection} = ctx;
  if (!data) return null;
  const metric: Metric = filters.harmonized ? 'energy_wh_harmonized_numeric' : 'energy_wh_numeric';

  const specs: ChartSpec[] = useMemo(() => [
    {
      id: 'energy-ladder', title: 'Reference energy ladder', desc: 'Curated central Wh by task, sorted by magnitude.', layer: 'REFERENCE', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'median', scale: 'log', sort: 'asc', topN: 30}),
      getData: ({state}: ChartCtx) => {
        const items = (data.task_defaults || []).map((task: Row) => ({label: task.label || task.task_id, value: n(task.central_wh), color: FAM[task.family], n: n(task.n_estimates)})).filter(item => item.value > 0);
        return {kind: 'bar', items: sortItems(items, state), n: items.length, csvRows: items};
      },
    },
    {
      id: 'task-reference-range', title: 'Task reference ranges', desc: 'Low, central and high reference Wh for each in-app task.', layer: 'REFERENCE', kinds: ['table'],
      defaultState: baseState(metric, {agg: 'median', sort: 'asc', topN: 30}),
      getData: () => {
        const table = (data.task_defaults || []).filter((task: Row) => task.in_app === 'yes').map((task: Row) => ({
          task: task.label || task.task_id, low_wh: n(task.low_wh), central_wh: n(task.central_wh), high_wh: n(task.high_wh), n_estimates: n(task.n_estimates), n_sources: n(task.n_sources),
        }));
        return {kind: 'table', columns: ['task', 'low_wh', 'central_wh', 'high_wh', 'n_estimates', 'n_sources'], rows: table, n: table.length, csvRows: table};
      },
    },
    {
      id: 'distribution', title: 'Energy distribution', desc: 'Histogram of visible positive energy values.', layer: 'EMPIRICAL', kinds: ['histogram'],
      defaultState: baseState(metric, {kind: 'histogram', bins: 14, scale: 'log'}),
      getData: ({rows, state}: ChartCtx) => {
        const values = positive(rows, state.metric).map(row => n(row[state.metric]));
        return {kind: 'histogram', values, n: values.length, color: '#8de0c1', csvRows: values.map((value, i) => ({i, value_wh: value}))};
      },
    },
    {
      id: 'task-mean', title: 'Mean energy by task', desc: 'Arithmetic mean of the selected metric in the filtered view.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'mean', scale: 'log'}),
      getData: ({rows, state}: ChartCtx) => {
        const items = groupAgg(positive(rows, state.metric), state.groupBy || 'task', state.metric, 'mean');
        return {kind: 'bar', items: sortItems(items, state), n: items.reduce((sum, item) => sum + item.n, 0), csvRows: items};
      },
    },
    {
      id: 'task-median', title: 'Median energy by task', desc: 'Robust central tendency for each task in the filtered view.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'median', scale: 'log'}),
      getData: ({rows, state}: ChartCtx) => {
        const items = groupAgg(positive(rows, state.metric), state.groupBy || 'task', state.metric, 'median');
        return {kind: 'bar', items: sortItems(items, state), n: items.reduce((sum, item) => sum + item.n, 0), csvRows: items};
      },
    },
    {
      id: 'task-grouped', title: 'Grouped energy comparison', desc: 'Use the Group by control to compare tasks, families, sources, methods or years.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'median', scale: 'log', groupBy: 'family'}),
      getData: ({rows, state}: ChartCtx) => {
        const key = state.groupBy || 'family';
        const items = groupAgg(positive(rows, state.metric), key, state.metric, state.agg)
          .map(item => ({...item, color: key === 'family' ? FAM[item.label] : undefined}));
        return {kind: 'bar', items: sortItems(items, state), n: items.reduce((sum, item) => sum + item.n, 0), csvRows: items};
      },
    },
    {
      id: 'family-metric', title: 'Family energy profile', desc: 'Selected metric aggregated by workload family.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'median', scale: 'log'}),
      getData: ({rows, state}: ChartCtx) => {
        const items = groupAgg(positive(rows, state.metric), 'family', state.metric, state.agg).map(item => ({...item, color: FAM[item.label]}));
        return {kind: 'bar', items: sortItems(items, state), n: items.reduce((sum, item) => sum + item.n, 0), csvRows: items};
      },
    },
    {
      id: 'source-count', title: 'Evidence concentration by source', desc: 'Visible record counts by source. Concentrated evidence is flagged.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'count', topN: 12}),
      getData: ({rows, state}: ChartCtx) => {
        const items = groupAgg(rows, 'source_name', state.metric, 'count');
        return {kind: 'bar', items: sortItems(items, state), n: rows.length, csvRows: items};
      },
      caveat: ({rows}: ChartCtx) => {
        const counts = groupAgg(rows, 'source_id', metric, 'count').sort((a, b) => b.value - a.value);
        const share = counts.length && rows.length ? counts[0].value / rows.length * 100 : 0;
        return share > 50 ? `One source contributes ${share.toFixed(1)}% of visible records.` : '';
      },
    },
    {
      id: 'source-metric', title: 'Energy by source', desc: 'Selected metric aggregated by source with valid numeric values.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'median', scale: 'log', topN: 12}),
      getData: ({rows, state}: ChartCtx) => {
        const items = groupAgg(positive(rows, state.metric), 'source_name', state.metric, state.agg);
        return {kind: 'bar', items: sortItems(items, state), n: items.reduce((sum, item) => sum + item.n, 0), csvRows: items};
      },
    },
    {
      id: 'model-top', title: 'Top models in filtered view', desc: 'Highest model-level median of the selected metric.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'median', scale: 'log', topN: 12}),
      getData: ({rows, state}: ChartCtx) => {
        const items = groupAgg(positive(rows, state.metric), 'model', state.metric, 'median');
        return {kind: 'bar', items: sortItems(items, state), n: items.reduce((sum, item) => sum + item.n, 0), csvRows: items};
      },
    },
    {
      id: 'evidence-concentration', title: 'Source share of visible records', desc: 'Percentage contribution of each source to the filtered view.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'count', topN: 12}),
      getData: ({rows, state}: ChartCtx) => {
        const total = rows.length || 1;
        const items = groupAgg(rows, 'source_name', state.metric, 'count').map(item => ({...item, value: item.value / total * 100}));
        return {kind: 'bar', items: sortItems(items, state), n: rows.length, csvRows: items};
      },
    },
    {
      id: 'reported-vs-harmonized', title: 'Reported vs harmonized energy', desc: 'Log-log scatter of records with both scalar values.', layer: 'EMPIRICAL', kinds: ['scatter'],
      defaultState: baseState(metric, {kind: 'scatter', scale: 'log', showLabels: false, topN: 800}),
      getData: ({rows, state}: ChartCtx) => {
        const items = rows.filter(row => hasNum(row.energy_wh_numeric) && hasNum(row.energy_wh_harmonized_numeric) && n(row.energy_wh_numeric) > 0 && n(row.energy_wh_harmonized_numeric) > 0)
          .slice(0, state.topN)
          .map(row => ({x: n(row.energy_wh_numeric), y: n(row.energy_wh_harmonized_numeric), label: row.estimate_id || row.model || 'estimate', color: FAM[row.family] || '#8bb8ff'}));
        return {kind: 'scatter', items, logX: true, logY: true, xlab: 'Reported Wh', ylab: 'Harmonized Wh', n: items.length, csvRows: items};
      },
    },
    {
      id: 'token-vs-energy', title: 'Tokens vs harmonized energy', desc: 'Log-log scatter for records with token counts and scalar energy.', layer: 'EMPIRICAL', kinds: ['scatter'],
      defaultState: baseState(metric, {kind: 'scatter', scale: 'log', showLabels: false, topN: 800}),
      getData: ({rows, state}: ChartCtx) => {
        const items = positive(rows, 'energy_wh_harmonized_numeric').filter(row => hasNum(row.tokens_in) && n(row.tokens_in) > 0).slice(0, state.topN)
          .map(row => ({x: n(row.tokens_in), y: n(row.energy_wh_harmonized_numeric), label: `${row.estimate_id} ${row.task || ''}`, color: FAM[row.family] || '#8bb8ff'}));
        return {kind: 'scatter', items, logX: true, logY: true, xlab: 'Tokens in', ylab: 'Harmonized Wh', n: items.length, csvRows: items};
      },
    },
    {
      id: 'task-grid-heat', title: 'Task x grid emissions', desc: 'Reference: task central Wh multiplied by grid carbon intensity.', layer: 'REFERENCE', kinds: ['heatmap'],
      defaultState: baseState(metric, {kind: 'heatmap', scale: 'log', topN: 20}),
      getData: () => {
        const rowNames = unique((data.tasks || []).map((task: Row) => task.task_id)).slice(0, 14);
        const cols = unique((data.grid_carbon || []).map((grid: Row) => grid.region)).slice(0, 8);
        const values: Record<string, number> = {};
        rowNames.forEach(taskId => cols.forEach(region => {
          const taskDefault = (data.task_defaults || []).find((task: Row) => task.task_id === taskId);
          const grid = (data.grid_carbon || []).find((item: Row) => item.region === region);
          if (taskDefault && grid && hasNum(taskDefault.central_wh) && hasNum(grid.carbon_intensity_gco2e_per_kwh)) {
            values[`${taskId}|${region}`] = n(taskDefault.central_wh) / 1000 * n(grid.carbon_intensity_gco2e_per_kwh);
          }
        }));
        const csvRows = Object.entries(values).map(([key, value]) => {
          const [task, region] = key.split('|');
          return {task, region, gco2e_per_task: value};
        });
        return {kind: 'heatmap', rows: rowNames, cols, values, n: csvRows.length, csvRows};
      },
    },
    {
      id: 'method-family-heat', title: 'Method x family coverage', desc: 'Visible record counts by method and workload family.', layer: 'EMPIRICAL', kinds: ['heatmap'],
      defaultState: baseState(metric, {kind: 'heatmap', topN: 20}),
      getData: ({rows}: ChartCtx) => {
        const families = unique(rows.map(row => row.family)).slice(0, 6);
        const methods = unique(rows.map(row => row.method || 'Not specified')).slice(0, 7);
        const values: Record<string, number> = {};
        families.forEach(family => methods.forEach(method => {
          values[`${family}|${method}`] = rows.filter(row => row.family === family && (row.method || 'Not specified') === method).length;
        }));
        const csvRows = Object.entries(values).map(([key, value]) => {
          const [family, method] = key.split('|');
          return {family, method, records: value};
        });
        return {kind: 'heatmap', rows: families, cols: methods, values, n: rows.length, csvRows};
      },
    },
    {
      id: 'peer-family-heat', title: 'Peer review x family coverage', desc: 'Visible record counts by source peer-review status and family.', layer: 'EMPIRICAL', kinds: ['heatmap'],
      defaultState: baseState(metric, {kind: 'heatmap', topN: 20}),
      getData: ({rows}: ChartCtx) => {
        const families = unique(rows.map(row => row.family)).slice(0, 6);
        const peer = unique(rows.map(row => String(row.peer_reviewed || 'unknown'))).slice(0, 5);
        const values: Record<string, number> = {};
        families.forEach(family => peer.forEach(status => {
          values[`${family}|${status}`] = rows.filter(row => row.family === family && String(row.peer_reviewed || 'unknown') === status).length;
        }));
        const csvRows = Object.entries(values).map(([key, value]) => {
          const [family, status] = key.split('|');
          return {family, peer_reviewed: status, records: value};
        });
        return {kind: 'heatmap', rows: families, cols: peer, values, n: rows.length, csvRows};
      },
    },
    {
      id: 'method-coverage', title: 'Method coverage', desc: 'Visible records by reported measurement or estimation method.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'count'}),
      getData: ({rows, state}: ChartCtx) => {
        const items = groupAgg(rows, 'method', state.metric, 'count');
        return {kind: 'bar', items: sortItems(items, state), n: rows.length, csvRows: items};
      },
    },
    {
      id: 'model-access', title: 'Model access coverage', desc: 'Visible records by model access type.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'count'}),
      getData: ({rows, state}: ChartCtx) => {
        const items = groupAgg(rows, 'model_access', state.metric, 'count');
        return {kind: 'bar', items: sortItems(items, state), n: rows.length, csvRows: items};
      },
    },
    {
      id: 'peer-review', title: 'Peer-review coverage', desc: 'Visible records by source peer-review status.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'count'}),
      getData: ({rows, state}: ChartCtx) => {
        const items = groupAgg(rows, 'peer_reviewed', state.metric, 'count');
        return {kind: 'bar', items: sortItems(items, state), n: rows.length, csvRows: items};
      },
    },
    {
      id: 'source-year-trend', title: 'Evidence by source year', desc: 'Line view of visible records by source publication year.', layer: 'EMPIRICAL', kinds: ['line', 'bar'],
      defaultState: baseState(metric, {kind: 'line', agg: 'count', sort: 'label'}),
      getData: ({rows, state}: ChartCtx) => {
        const counts = groupAgg(rows.filter(row => row.source_year), 'source_year', state.metric, 'count')
          .sort((a, b) => a.label.localeCompare(b.label));
        return {kind: 'line', points: counts.map(item => ({label: item.label, value: item.value})), xlab: 'Source year', ylab: 'Visible records', n: rows.length, csvRows: counts};
      },
    },
    {
      id: 'year-coverage', title: 'Source year coverage', desc: 'Visible records by publication year.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'count', sort: 'label', topN: 30}),
      getData: ({rows, state}: ChartCtx) => {
        const items = groupAgg(rows.filter(row => row.source_year), 'source_year', state.metric, 'count');
        return {kind: 'bar', items: sortItems(items, state), n: rows.length, csvRows: items};
      },
    },
    {
      id: 'grid-carbon', title: 'Grid carbon intensity', desc: 'Highest and lowest reference grid carbon intensities.', layer: 'REFERENCE', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'mean', sort: 'desc', topN: 16}),
      getData: ({state}: ChartCtx) => {
        const all = (data.grid_carbon || []).filter((grid: Row) => hasNum(grid.carbon_intensity_gco2e_per_kwh))
          .sort((a: Row, b: Row) => n(b.carbon_intensity_gco2e_per_kwh) - n(a.carbon_intensity_gco2e_per_kwh));
        const selected = [...all.slice(0, 8), ...all.slice(-6)].filter((grid, i, array) => array.findIndex(item => item.region === grid.region) === i);
        const items = selected.map(grid => ({label: grid.region, value: n(grid.carbon_intensity_gco2e_per_kwh), n: 1}));
        return {kind: 'bar', items: sortItems(items, state), n: all.length, csvRows: all.map(grid => ({region: grid.region, iso: grid.iso_code, gco2e_per_kwh: n(grid.carbon_intensity_gco2e_per_kwh)}))};
      },
    },
    {
      id: 'top-records', title: 'Top energy records', desc: 'Highest selected-metric records in the filtered view.', layer: 'EMPIRICAL', kinds: ['bar', 'hbar'],
      defaultState: baseState(metric, {agg: 'max', scale: 'log', topN: 12}),
      getData: ({rows, state}: ChartCtx) => {
        const items = positive(rows, state.metric).sort((a, b) => n(b[state.metric]) - n(a[state.metric])).slice(0, state.topN)
          .map(row => ({label: String(row.task || row.estimate_id || 'record').slice(0, 28), value: n(row[state.metric]), color: FAM[row.family] || '#8bb8ff', n: 1}));
        return {kind: 'bar', items, n: items.length, csvRows: items};
      },
    },
    {
      id: 'reference-tables', title: 'Reference parameter tables', desc: 'Equivalents, macro benchmarks, parameters, boundary components and token factors.', layer: 'REFERENCE', kinds: ['table'],
      defaultState: baseState(metric, {topN: 40}),
      getData: () => {
        const table = [
          ...(data.equivalents || []).map((item: Row) => ({table: 'equivalents', id: item.eq_id, label: item.label, value: item.energy_wh, notes: item.notes})),
          ...(data.macro || []).map((item: Row) => ({table: 'macro', id: item.macro_id, label: `${item.indicator} / ${item.region}`, value: `${item.value} ${item.unit}`, notes: item.notes})),
          ...(data.parameters || []).map((item: Row) => ({table: 'parameters', id: item.parameter, label: item.parameter, value: item.value, notes: item.notes})),
          ...(data.boundary_components || []).map((item: Row) => ({table: 'boundary', id: item.component, label: item.component, value: item.values, notes: item.meaning})),
          ...(data.token_factors || []).map((item: Row) => ({table: 'token_factors', id: item.factor_id, label: `${item.model} / ${item.token_type}`, value: item.wh_per_million_tokens, notes: item.notes})),
        ].slice(0, 60);
        return {kind: 'table', columns: ['table', 'id', 'label', 'value', 'notes'], rows: table, n: table.length, csvRows: table};
      },
    },
  ], [data, metric]);

  const getState = (spec: ChartSpec): ChartState => ({...spec.defaultState, ...(chartStates[spec.id] || {})} as ChartState);

  return <div className="content">
    <div className="page-head">
      <div className="eyebrow">INTERACTIVE VISUAL LABORATORY | SPEC-DRIVEN CHARTS</div>
      <h1>Charts & visual analysis.</h1>
      <p>Every chart uses the shared filter state and shareable URL. Open Controls on any panel to change metric, aggregation, scale, bins, sorting and chart type. Click bars or points to cross-filter the dashboard.</p>
    </div>
    <div className="chart-grid">
      {specs.map(spec => {
        const state = getState(spec);
        return <ChartPanel key={spec.id} spec={spec} ctx={{data, rows, allRows, filters, state}} state={state} onChange={(patch: Partial<ChartState>) => patchChartState(spec.id, patch)} onReset={() => resetChartState(spec.id)} onSelect={applySelection}/>;
      })}
    </div>
    <div className="note">URL state saves filters and chart settings. Each panel exports CSV/PNG/SVG/JSON. Reference panels use curated tables; empirical panels use real estimate rows only.</div>
  </div>;
}
