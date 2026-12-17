import React, {useMemo, useState} from 'react';
import {HashRouter, NavLink, Route, Routes, useLocation} from 'react-router-dom';
import './style.css';
import Charts from './Charts';
import {DashboardProvider, useDashboard} from './state/DashboardContext';
import FilterBar from './components/FilterBar';
import CommandPalette from './components/CommandPalette';
import Guide from './components/Guide';
import {downloadText, fmt, geomean, hasNum, mean, median, n, quantile, toCSV} from './lib/data';

type Row = Record<string, any>;
const positive = (rows: Row[], key: string) => rows.filter(row => hasNum(row[key]) && n(row[key]) > 0);
const money = (value: number, digits = 2) => Number(value).toLocaleString(undefined, {maximumFractionDigits: digits});
const Layer = ({kind}: {kind: 'EMPIRICAL' | 'REFERENCE' | 'SCENARIO'}) => <span className={`layer ${kind.toLowerCase()}`}>{kind}</span>;

function Empty({error, loading}: {error?: boolean; loading?: boolean}) {
  return <div className="empty">
    <div className="pulse"></div>
    <b>{loading ? 'Loading verified dataset…' : error ? 'Dataset JSON is unavailable' : 'Data pipeline not built yet'}</b>
    <p>{loading ? 'The dashboard is checking for the generated TokWatt data bundle.' : <>Place the ten TokWatt CSV files in <code>data/</code>, then run <code>python pipeline/build_data.py</code>.</>}</p>
    <small>No sample observations are substituted for published records.</small>
  </div>;
}

function Header({eyebrow, title, sub}: {eyebrow: string; title: string; sub: string}) {
  return <div className="page-head"><div className="eyebrow">{eyebrow}</div><h1>{title}</h1><p>{sub}</p></div>;
}

function Stat({label, value, unit, layer}: {label: string; value: string; unit: string; layer: 'EMPIRICAL' | 'REFERENCE' | 'SCENARIO'}) {
  return <div className="stat"><div className="stat-top">{label}<Layer kind={layer}/></div><div className="stat-value">{value}<small>{unit}</small></div></div>;
}

function DataGate({children}: {children: React.ReactNode}) {
  const {data, error, loading} = useDashboard();
  if (data) return <>{children}</>;
  return <div className="content"><Header eyebrow="VISUAL ANALYSIS" title="Charts & visual analysis." sub="Interactive charts are generated from the local TokWatt dataset."/><Empty error={error} loading={loading}/></div>;
}

function Shell() {
  const location = useLocation();
  React.useEffect(() => { window.scrollTo(0, 0); }, [location.pathname]);
  const links: [string, string][] = [
    ['/', 'Story'], ['/explore', 'Evidence'], ['/charts', 'Charts'], ['/studio', 'Studio'],
    ['/stats', 'Stats'], ['/simulator', 'Scenario'], ['/carbon', 'Carbon'], ['/data', 'Methods'],
  ];
  return <div className="app">
    <aside className="rail">
      <div className="brand"><span className="brand-mark">T</span><span>TOKWATT<small>ENERGY INTELLIGENCE</small></span></div>
      <nav>{links.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}><i>{label.charAt(0)}</i>{label}</NavLink>)}</nav>
      <div className="rail-bottom"><span className="status-dot"></span> DYNAMIC RESEARCH BUILD <small>v0.2.0 · DATA-AWARE</small></div>
    </aside>
    <main className="main">
      <header className="topbar">
        <div className="crumb">RESEARCH / <b>{links.find(item => item[0] === location.pathname)?.[1].toUpperCase() || 'TOKWATT'}</b></div>
        <div className="top-right"><span>BADJI MOKHTAR–ANNABA UNIVERSITY</span><button className="kbd" title="Command palette" onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', {key: 'k', ctrlKey: true, bubbles: true}))}>Ctrl K</button><span className="avatar">TW</span></div>
      </header>
      <FilterBar/>
      <Routes>
        <Route path="/" element={<Story/>}/>
        <Route path="/explore" element={<Explore/>}/>
        <Route path="/charts" element={<DataGate><Charts/></DataGate>}/>
        <Route path="/studio" element={<DataGate><Charts/></DataGate>}/>
        <Route path="/stats" element={<DataGate><Stats/></DataGate>}/>
        <Route path="/simulator" element={<DataGate><Simulator/></DataGate>}/>
        <Route path="/carbon" element={<DataGate><Carbon/></DataGate>}/>
        <Route path="/data" element={<Methods/>}/>
      </Routes>
      <footer>TokWatt research dashboard <span>·</span> Data v0.1.0 <span>·</span> Built for academic exploration</footer>
    </main>
    <CommandPalette/>
    <Guide/>
  </div>;
}

function Story() {
  const {data} = useDashboard();
  const [step, setStep] = useState(0);
  const chapters: [string, string][] = [
    ['The span', 'One universal number cannot describe radically different workloads. The observed range stretches across multiple orders of magnitude.'],
    ['The chat paradox', 'A wide pooled range can hide differences in model scale and deployment. Matched comparisons are more informative.'],
    ['Who is speaking?', 'Estimate count is not the same as independent evidence. Source concentration changes how confidently results generalise.'],
    ['What is counted?', 'Accelerator energy, host energy, idle capacity, facility overhead and embodied impacts are different system boundaries.'],
    ['Where it runs', 'Operational carbon depends on both energy use and the carbon intensity of the electricity supply.'],
    ['What it means at scale', 'Population-scale calculations are conditional stress tests, not forecasts.'],
    ['Under the hood', 'Token counts, latency and energy are related, but task definitions and model assumptions can confound pooled correlations.'],
    ['What we can conclude', 'The evidence supports careful comparison, not a universal energy-per-prompt claim. Limits and uncertainty remain visible.'],
  ];
  const valid = data?.summary?.valid_estimates ?? 0;
  const total = data?.summary?.total_rows ?? 0;
  const validSources = data ? new Set(data.estimates.filter(row => hasNum(row.energy_wh_numeric)).map(row => row.source_id)).size : 0;
  const positive = data ? data.estimates.map(row => n(row.energy_wh_numeric)).filter(value => Number.isFinite(value) && value > 0) : [];
  const orders = positive.length ? Math.log10(Math.max(...positive) / Math.min(...positive)).toFixed(2) : '?';
  return <div className="content">
    <div className="hero">
      <div className="hero-copy">
        <div className="eyebrow"><span className="eyebrow-line"/> A BOUNDARY-AWARE INVESTIGATION</div>
        <h1>Six orders<br/><em>of magnitude.</em></h1>
        <p className="hero-lede">How much electricity does one AI request use? The honest answer depends on what the request does, what the system counts, and where the workload runs.</p>
        <div className="hero-actions"><NavLink className="btn primary" to="/explore">Explore the evidence <span>↗</span></NavLink><a className="btn secondary" href="https://github.com/chihab-gheraibia/tokwatt-dashboard">Project repository ↗</a></div>
        <div className="hero-meta"><span>01 — 08 CHAPTERS</span><span>~12 MIN READ</span><span>DATASET v0.1.0</span></div>
      </div>
      <div className="hero-visual"><div className="orbit o1"/><div className="orbit o2"/><div className="orbit o3"/><div className="core"><span>Wh</span><small>ENERGY / REQUEST</small></div><div className="node n1">TEXT</div><div className="node n2">IMAGE</div><div className="node n3">AGENTIC</div><div className="visual-caption">THE ENERGY LANDSCAPE <span>LOG SCALE</span></div></div>
    </div>
    <div className="stat-grid">
      <Stat label="Valid estimates" value={`${valid}`} unit={`of ${total} rows`} layer="EMPIRICAL"/>
      <Stat label="Sources with valid data" value={`${validSources}`} unit={`of ${data?.sources.length || 0} source records`} layer="EMPIRICAL"/>
      <Stat label="Preserved report span" value="6.12" unit={`computed ${orders} orders`} layer="EMPIRICAL"/>
      <Stat label="Task reference profiles" value={`${data?.task_defaults.length || 0}`} unit={`of ${data?.tasks.length || 0} definitions`} layer="REFERENCE"/>
    </div>
    <div className="hero-note">Preserved report copy: 132 usable of 134 - 91 from JEGHAM2025 (68.9%) - 12 sources - 19 tasks - 1.76x matched chat spread - 15.3x Algeria vs France.</div>
    <section className="chapter-section">
      <div className="section-head"><div><div className="eyebrow">THE INVESTIGATION</div><h2>Follow the evidence.</h2></div><span className="section-index">01 / STORY</span></div>
      <div className="story-layout">
        <div className="chapter-list">{chapters.map((chapter, i) => <button key={chapter[0]} className={`chapter ${step === i ? 'active' : ''}`} onClick={() => setStep(i)}><span className="chapter-no">0{i + 1}</span><span><b>{chapter[0]}</b><small>{chapter[1]}</small></span><span className="chapter-arrow">↗</span></button>)}</div>
        <div className="chapter-focus">
          <div className="focus-top"><span>CHAPTER 0{step + 1}</span><Layer kind={step === 5 ? 'SCENARIO' : 'EMPIRICAL'}/></div>
          <h3>{chapters[step][0]}</h3><p>{chapters[step][1]}</p>
          <div className="focus-graphic"><div className="graphic-grid"/>{data?.task_defaults?.length ? <div className="range-plot">
            <div className="range-axis"><span>0.001 Wh</span><span>1 Wh</span><span>1,000 Wh</span><span>10,000 Wh</span></div>
            {[...data.task_defaults].sort((a, b) => n(a.central_wh) - n(b.central_wh)).map(task => {
              const pos = (value: number) => Math.max(0, Math.min(100, (Math.log10(Math.max(value, 0.001)) + 3) / 7 * 100));
              return <div className="range-row" key={task.task_id}><span className="range-name" title={task.label}>{task.label}</span><div className="range-track"><span className="range-band" style={{left: `${pos(n(task.low_wh))}%`, width: `${Math.max(0.5, pos(n(task.high_wh)) - pos(n(task.low_wh)))}%`}}/><span className="range-center" style={{left: `${pos(n(task.central_wh))}%`}}/></div><b>{money(n(task.central_wh), 3)}</b></div>;
            })}
          </div> : null}</div>
        </div>
      </div>
    </section>
    <section className="callout"><div className="callout-mark">“</div><div><div className="eyebrow">THE CENTRAL ARGUMENT</div><h2>Energy is not a property of “AI”.</h2><p>It is a property of a workload, a model and deployment, a measurement boundary, and an electricity system.</p></div></section>
  </div>;
}

function Explore() {
  const {data, allRows, rows} = useDashboard();
  const [q, setQ] = useState('');
  const [family, setFamily] = useState('all');
  const [selected, setSelected] = useState<Row | null>(null);
  const families = useMemo(() => Array.from(new Set(allRows.map(row => row.family).filter(Boolean))).sort(), [allRows]);
  const visible = useMemo(() => rows.filter(row => (!q || JSON.stringify(row).toLowerCase().includes(q.toLowerCase())) && (family === 'all' || row.family === family)), [rows, q, family]);
  const exportRows = () => downloadText('tokwatt-explorer.csv', toCSV(visible), 'text/csv;charset=utf-8');
  return <div className="content">
    <Header eyebrow="INTERACTIVE DATASET" title="Evidence explorer." sub="Inspect published estimates, trace each record to its source, and compare the tasks and system boundaries behind the numbers."/>
    <div className="toolbar">
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search within the filtered view…" data-testid="explorer-search"/>
      <select value={family} onChange={e => setFamily(e.target.value)}><option value="all">All families</option>{families.map(value => <option key={value}>{value}</option>)}</select>
      <span className="count">{data ? `${visible.length} / ${rows.length} records` : 'LOADING'}</span>
      <button className="export-btn" onClick={exportRows} disabled={!visible.length}>↓ Export CSV</button>
    </div>
    {data ? <>
      <div className="table-wrap"><table><thead><tr><th>ESTIMATE</th><th>TASK</th><th>FAMILY</th><th>MODEL</th><th>SOURCE</th><th>ENERGY</th><th>METHOD</th><th>LAYER</th></tr></thead><tbody>
        {visible.map((row, i) => <tr key={row.estimate_id || i} className={selected?.estimate_id === row.estimate_id ? 'selected-row' : ''} onClick={() => setSelected(row)}>
          <td>{row.estimate_id}</td><td>{row.task}</td><td>{row.family}</td><td>{row.model}</td><td>{row.source_name || row.source_id}</td><td>{hasNum(row.energy_wh_harmonized_numeric) ? `${fmt(n(row.energy_wh_harmonized_numeric), 4)} Wh` : '—'}</td><td>{row.method}</td><td><Layer kind="EMPIRICAL"/></td>
        </tr>)}
      </tbody></table></div>
      {selected && <div className="record-detail panel"><div className="panel-title">RECORD DETAIL <Layer kind="EMPIRICAL"/></div><div className="detail-grid">
        {['estimate_id', 'task', 'model', 'source_name', 'source_year', 'peer_reviewed', 'method', 'model_access', 'energy_wh_numeric', 'energy_wh_harmonized_numeric', 'tokens_in', 'notes'].map(key => <div key={key}><small>{key}</small><b>{String(selected[key] ?? '—')}</b></div>)}
      </div></div>}
    </> : <Empty loading={!data}/>}
  </div>;
}

function Stats() {
  const {data, rows, filters} = useDashboard();
  if (!data) return null;
  const key = filters.harmonized ? 'energy_wh_harmonized_numeric' : 'energy_wh_numeric';
  const values = positive(rows, key).map(row => n(row[key]));
  const stats = values.length ? [
    ['Records', `${values.length}`], ['Mean', fmt(mean(values), 4)], ['Median', fmt(median(values), 4)],
    ['Geometric mean', fmt(geomean(values), 4)], ['P10', fmt(quantile(values, .1), 4)], ['P25', fmt(quantile(values, .25), 4)],
    ['P75', fmt(quantile(values, .75), 4)], ['P90', fmt(quantile(values, .9), 4)], ['Min', fmt(Math.min(...values), 4)], ['Max', fmt(Math.max(...values), 4)],
  ] : [];
  return <div className="content">
    <Header eyebrow="STATISTICS LAB" title="Descriptive statistics." sub="Summary statistics recompute from the current global filter state and selected energy metric. No causal claims are made."/>
    <div className="stat-grid">{stats.map(([label, value]) => <Stat key={label} label={label} value={value} unit={label === 'Records' ? 'visible rows' : 'Wh'} layer="EMPIRICAL"/>)}</div>
    <div className="panel"><div className="panel-title">INTERPRETATION <Layer kind="EMPIRICAL"/></div><p className="honesty-note">Use the global controls to isolate a family, task, source or year. Source concentration warnings appear when a slice relies on one or two studies. The geometric mean is appropriate for order-of-magnitude energy data; arithmetic mean is shown for comparison.</p></div>
  </div>;
}

function Simulator() {
  const {data} = useDashboard();
  const [users, setUsers] = useState(100000000);
  const [daily, setDaily] = useState(5);
  const [task, setTask] = useState('chat_short');
  const chosen = data?.task_defaults.find(item => item.task_id === task);
  const energy = n(chosen?.central_wh) * daily;
  const low = n(chosen?.low_wh) * daily;
  const high = n(chosen?.high_wh) * daily;
  const gw = users * energy / 24 / 1e9;
  const twh = users * energy * 365 / 1e12;
  const lowTwh = users * low * 365 / 1e12;
  const highTwh = users * high * 365 / 1e12;
  return <div className="content">
    <Header eyebrow="SCENARIO LABORATORY" title="Scale-up simulator." sub="Translate a daily AI-use profile into energy and average power. Every output is conditional on the selected assumptions."/>
    {data ? <div className="sim-grid">
      <div className="panel controls"><div className="panel-title">SCENARIO INPUTS <Layer kind="SCENARIO"/></div>
        <label>Task profile<select value={task} onChange={e => setTask(e.target.value)}>{data.task_defaults.map(item => <option value={item.task_id} key={item.task_id}>{item.label}</option>)}</select></label>
        <label>Requests per person / day <b>{daily}</b><input type="range" min="1" max="100" value={daily} onChange={e => setDaily(+e.target.value)}/></label>
        <label>Population <b>{money(users / 1e6, 0)} million</b><input type="range" min="1000000" max="1000000000" step="1000000" value={users} onChange={e => setUsers(+e.target.value)}/></label>
        <div className="assumption">Assumes a constant task reference value and uniform daily activity. This is not an adoption forecast and excludes network, training, idle and embodied impacts.</div>
      </div>
      <div className="panel outputs"><div className="panel-title">MODEL OUTPUTS <Layer kind="SCENARIO"/></div>
        <div className="output-row"><span>Daily energy</span><b>{money(energy, 2)} Wh / person</b></div>
        <div className="output-row"><span>Average power</span><b>{money(gw, 3)} GW</b></div>
        <div className="output-row"><span>Annual electricity</span><b>{money(twh, 2)} TWh / year</b></div>
        <div className="output-row"><span>Reference range</span><b>{money(lowTwh, 2)} - {money(highTwh, 2)} TWh / year</b></div>
      </div>
    </div> : <Empty loading/>}
  </div>;
}

function Carbon() {
  const {data} = useDashboard();
  const [task, setTask] = useState('chat_short');
  const [country, setCountry] = useState('Algeria');
  const [compare, setCompare] = useState('France');
  const chosen = data?.task_defaults.find(item => item.task_id === task);
  const a = data?.grid_carbon.find(item => item.region === country);
  const b = data?.grid_carbon.find(item => item.region === compare);
  const intensityA = n(a?.carbon_intensity_gco2e_per_kwh), intensityB = n(b?.carbon_intensity_gco2e_per_kwh);
  const co2 = n(chosen?.central_wh) / 1000 * intensityA;
  const co2b = n(chosen?.central_wh) / 1000 * intensityB;
  const ratio = intensityB > 0 ? intensityA / intensityB : 0;
  return <div className="content">
    <Header eyebrow="ELECTRICITY SYSTEMS" title="Same task. Different grid." sub="Operational emissions are calculated by multiplying task electricity by the carbon intensity of the electricity system serving the workload."/>
    {data ? <div className="panel carbon-panel">
      <div className="panel-title">GRID COMPARISON <Layer kind="REFERENCE"/></div>
      <div className="select-row">
        <label>Task<select value={task} onChange={e => setTask(e.target.value)}>{data.task_defaults.map(item => <option key={item.task_id} value={item.task_id}>{item.label}</option>)}</select></label>
        <label>Grid A<select value={country} onChange={e => setCountry(e.target.value)}>{data.grid_carbon.map(item => <option key={item.iso_code}>{item.region}</option>)}</select></label>
        <label>Grid B<select value={compare} onChange={e => setCompare(e.target.value)}>{data.grid_carbon.map(item => <option key={item.iso_code}>{item.region}</option>)}</select></label>
      </div>
      <div className="compare-grid">
        <div><span>{country}</span><strong>{money(intensityA, 1)}</strong><small>gCO₂e / kWh · REFERENCE</small><b>{money(co2, 4)} gCO₂e / task</b></div>
        <div><span>{compare}</span><strong>{money(intensityB, 1)}</strong><small>gCO₂e / kWh · REFERENCE</small><b>{money(co2b, 4)} gCO₂e / task</b></div>
      </div>
      <div className="honesty-note">Current ratio {money(ratio, 2)}x. Preserved report comparison: 15.3x Algeria vs France.</div>
    </div> : <Empty loading/>}
  </div>;
}

function Methods() {
  const {data, error, loading} = useDashboard();
  return <div className="content">
    <Header eyebrow="REPRODUCIBILITY" title="Data & methods." sub="A transparent record of provenance, definitions, data contracts and methodological limitations."/>
    <div className="method-grid">
      <div className="panel"><div className="panel-title">DATA LAYERS</div>{[['EMPIRICAL', 'Published estimate rows, observed source/task coverage and derived distributions.'], ['REFERENCE', 'Curated task defaults, grid carbon factors, macro benchmarks and conversion parameters.'], ['SCENARIO', 'Editable usage profiles, population multipliers and conditional projections.']].map(([name, text]) => <div className="layer-row" key={name}><Layer kind={name as any}/><p>{text}</p></div>)}</div>
      <div className="panel"><div className="panel-title">SOURCE TABLES</div>{['estimates.csv', 'sources.csv', 'tasks.csv', 'task_defaults.csv', 'token_factors.csv', 'macro.csv', 'grid_carbon.csv', 'equivalents.csv', 'boundary_components.csv', 'parameters.csv'].map(file => <div className="file-row" key={file}><span>{file}</span><b>{data ? 'LOADED' : 'EXPECTED'}</b></div>)}</div>
    </div>
    <div className="panel audit"><div className="panel-title">DATA CONTRACT STATUS <Layer kind="EMPIRICAL"/></div>{data ? <>
      <div className="audit-big">{data.summary.valid_estimates}<small> / {data.summary.total_rows} scalar-energy records</small></div>
      <p>Records without scalar energy: {data.summary.missing_scalar_energy.join(', ') || 'none'}.</p>
      <p>Dataset version: {data.dataset_version}. Findings and manifest are generated by the pipeline when the ten source CSVs are present.</p>
    </> : <Empty error={error} loading={loading}/>}</div>
    <div className="note">The pipeline is the single source for dashboard metrics. It records file hashes and keeps reported measurements distinct from harmonized estimates and reference values.</div>
  </div>;
}

export default function App() {
  return <HashRouter><DashboardProvider><Shell/></DashboardProvider></HashRouter>;
}
