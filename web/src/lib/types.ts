export type Row = Record<string, any>;
export type Layer = 'EMPIRICAL'|'REFERENCE'|'SCENARIO';
export type ChartKind = 'bar'|'hbar'|'scatter'|'histogram'|'heatmap'|'line'|'box'|'table';
export type Agg = 'mean'|'median'|'sum'|'count'|'min'|'max';
export type Scale = 'linear'|'log';

export type Dataset = {
  dataset_version:string; summary:any; estimates:Row[]; tasks:Row[]; task_defaults:Row[];
  sources:Row[]; grid_carbon:Row[]; macro:Row[]; parameters:Row[]; equivalents:Row[];
  boundary_components:Row[]; token_factors:Row[]; layers?:any; provenance?:any;
};

export type Filters = {
  family:string; task:string; source:string; method:string; modelAccess:string; peerReviewed:string; year:string;
  q:string; minWh:number; maxWh:number; harmonized:boolean;
};

export type ChartState = {
  kind:ChartKind; metric:'energy_wh_harmonized_numeric'|'energy_wh_numeric'; x?:string; y?:string; groupBy?:string; colorBy?:string;
  agg:Agg; bins:number; scale:Scale; sort:'desc'|'asc'|'label'; topN:number; showLabels:boolean; normalize:boolean;
  logY?:boolean; smooth?:boolean;
};

export type ChartSpec = {
  id:string; title:string; desc:string; layer:Layer; kinds:ChartKind[]; defaultState:ChartState;
  getData:(ctx:ChartCtx)=>any; caveat?:(ctx:ChartCtx)=>string;
};

export type ChartCtx = {
  data:Dataset; rows:Row[]; allRows:Row[]; filters:Filters; state:ChartState;
};

export const DEFAULT_FILTERS: Filters = {
  family:'all', task:'all', source:'all', method:'all', modelAccess:'all', peerReviewed:'all', year:'all', q:'', minWh:0, maxWh:1e12, harmonized:true
};
