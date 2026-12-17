import type {Dataset, Filters, Row} from './types';

export const n=(v:any)=>Number(v);
export const hasNum=(v:any)=>v!==null && v!==undefined && String(v).trim()!=='' && Number.isFinite(Number(v));
export const fmt=(v:number,d=2)=>Number.isFinite(v)?v.toLocaleString(undefined,{maximumFractionDigits:d}):'?';
export const fmtWh=(v:number)=>{const a=Math.abs(v); if(a===0) return '0 Wh'; if(a<0.01) return `${fmt(v*1000,2)} mWh`; if(a>=1e9) return `${fmt(v/1e9,2)} TWh`; if(a>=1e6) return `${fmt(v/1e6,2)} GWh`; if(a>=1000) return `${fmt(v/1000,2)} kWh`; return `${fmt(v,3)} Wh`;};

export function getSourceMeta(data:Dataset, sourceId:string){ return (data.sources||[]).find(s=>s.source_id===sourceId); }
export function enrichRows(data:Dataset):Row[]{
  const src=Object.fromEntries((data.sources||[]).map(s=>[s.source_id,s]));
  const task=Object.fromEntries((data.tasks||[]).map(t=>[t.task_id,t]));
  return (data.estimates||[]).map(r=>({
    ...r,
    family: r.family || task[r.task]?.family || 'unknown',
    source_name: r.source_name || src[r.source_id]?.short_name || r.source_id,
    source_year: r.source_year || src[r.source_id]?.year || '',
    peer_reviewed: r.peer_reviewed || src[r.source_id]?.peer_reviewed || 'unknown',
  }));
}

export function applyFilters(rows:Row[], f:Filters):Row[]{
  const q=f.q.trim().toLowerCase();
  return rows.filter(r=>{
    if(f.family!=='all' && r.family!==f.family) return false;
    if(f.task!=='all' && r.task!==f.task) return false;
    if(f.source!=='all' && (r.source_name||r.source_id)!==f.source) return false;
    if(f.method!=='all' && (r.method||'Not specified')!==f.method) return false;
    if(f.modelAccess!=='all' && (r.model_access||'unknown')!==f.modelAccess) return false;
    if(f.peerReviewed!=='all' && (r.peer_reviewed||'unknown')!==f.peerReviewed) return false;
    if(f.year!=='all' && String(r.source_year||'')!==String(f.year)) return false;
    const wh = n(r.energy_wh_harmonized_numeric);
    if(Number.isFinite(wh)) { if(wh < f.minWh || wh > f.maxWh) return false; }
    if(q){ const hay=JSON.stringify(r).toLowerCase(); if(!hay.includes(q)) return false; }
    return true;
  });
}

export function unique<T>(arr:T[]):T[]{ return Array.from(new Set(arr.filter(Boolean))); }
export function median(vals:number[]){ const a=[...vals].sort((x,y)=>x-y); if(!a.length) return NaN; const m=Math.floor(a.length/2); return a.length%2?a[m]:(a[m-1]+a[m])/2; }
export function mean(vals:number[]){ return vals.length? vals.reduce((a,b)=>a+b,0)/vals.length:NaN; }
export function quantile(vals:number[], q:number){ const a=[...vals].sort((x,y)=>x-y); if(!a.length) return NaN; const pos=(a.length-1)*q; const b=Math.floor(pos); const rest=pos-b; return a[b+1]!==undefined ? a[b]+rest*(a[b+1]-a[b]) : a[b]; }
export function geomean(vals:number[]){ const a=vals.filter(v=>v>0); return a.length? Math.exp(a.reduce((s,v)=>s+Math.log(v),0)/a.length):NaN; }

export function groupAgg(rows:Row[], key:string, valueKey:string, agg:'mean'|'median'|'sum'|'count'|'min'|'max'){
  const m=new Map<string,number[]>();
  for(const r of rows){ const k=String(r[key]||'Unknown'); const v=n(r[valueKey]); const arr=m.get(k)||[]; if(Number.isFinite(v)) arr.push(v); else if(agg==='count') arr.push(1); m.set(k,arr); }
  return [...m.entries()].map(([label,vals])=>{
    let value=0;
    if(agg==='count') value=vals.length || rows.filter(r=>String(r[key]||'Unknown')===label).length;
    else if(!vals.length) value=NaN;
    else if(agg==='mean') value=mean(vals);
    else if(agg==='median') value=median(vals);
    else if(agg==='sum') value=vals.reduce((a,b)=>a+b,0);
    else if(agg==='min') value=Math.min(...vals);
    else if(agg==='max') value=Math.max(...vals);
    return {label,value,n:vals.length};
  }).filter(x=>agg==='count' ? true : Number.isFinite(x.value));
}

export function downloadBlob(name:string, blob:Blob){ const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000); }
export function downloadText(name:string, text:string, type:string){ downloadBlob(name, new Blob([text],{type})); }
export function toCSV(rows:Row[]){ if(!rows.length) return ''; const keys=unique(rows.flatMap(r=>Object.keys(r))); const esc=(v:any)=>`"${String(v??'').replace(/"/g,'""')}"`; return [keys.map(esc).join(','), ...rows.map(r=>keys.map(k=>esc(r[k])).join(','))].join('\n'); }
