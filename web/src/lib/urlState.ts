export function encodeState(obj:any):string{
  try { return btoa(unescape(encodeURIComponent(JSON.stringify(obj)))); } catch { return ''; }
}
export function decodeState<T>(s:string|null|undefined):Partial<T>|null{
  if(!s) return null;
  try { return JSON.parse(decodeURIComponent(escape(atob(s)))); } catch { return null; }
}
export function readHashState<T>():Partial<T>|null{
  const h=window.location.hash||'';
  const m=h.match(/[?&]s=([^&]+)/);
  return decodeState<T>(m ? decodeURIComponent(m[1]) : null);
}
export function writeHashState(route:string, state:any){
  const s=encodeState(state);
  const base = `#${route.startsWith('/')?route:'/'+route}`;
  const next = s ? `${base}?s=${encodeURIComponent(s)}` : base;
  if(window.location.hash !== next) window.location.hash = next;
}
export function mergeHashState(route:string, patch:any){
  const cur = readHashState<any>() || {};
  writeHashState(route, {...cur, ...patch});
}
