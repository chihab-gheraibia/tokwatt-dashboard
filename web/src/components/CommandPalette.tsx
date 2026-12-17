import React,{useEffect,useMemo,useState} from 'react';
import {useNavigate} from 'react-router-dom';
const ROUTES=[['/','Story'],['/explore','Evidence Explorer'],['/charts','Charts'],['/studio','Chart Studio'],['/stats','Statistics Lab'],['/simulator','Scenario Workbench'],['/carbon','Carbon & Grid'],['/data','Data & Methods']];
export default function CommandPalette(){
  const [open,setOpen]=useState(false); const [q,setQ]=useState(''); const nav=useNavigate();
  useEffect(()=>{const h=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setOpen(v=>!v)} if(e.key==='Escape')setOpen(false)}; window.addEventListener('keydown',h); return()=>window.removeEventListener('keydown',h)},[]);
  const items=useMemo(()=>ROUTES.filter(([,label])=>label.toLowerCase().includes(q.toLowerCase())),[q]);
  if(!open) return null;
  return <div className="modal-backdrop" onClick={()=>setOpen(false)}><div className="cmd-modal" onClick={e=>e.stopPropagation()}><input autoFocus value={q} onChange={e=>setQ(e.target.value)} placeholder="Jump to page or chart? Ctrl+K"/><div className="cmd-list">{items.map(([to,label])=><button key={to} onClick={()=>{nav(to);setOpen(false);setQ('')}}>{label}<small>{to}</small></button>)}</div></div></div>;
}
