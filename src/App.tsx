import {useEffect,useMemo,useRef,useState} from 'react';
import {Check,ChevronDown,Download,Globe,MapPin,Menu,Moon,Search,Sun,TrainFront,Trash2,Upload,X,LockKeyhole,Footprints,Github,Layers} from 'lucide-react';
import MetroMap from './features/map/MetroMap';
import type {Data,Save,Status,Station} from './types';
import {areaProgress,changeStatus,emptySave,filterStations,parseSave,statistics,undoStationEdit,type StationEdit,STORAGE_KEY} from './lib/progress';
import {es,en} from './locales';
const statuses:Status[]=['LOCKED','PASSED','UNLOCKED'];
function Badge({id,data}:{id:string;data:Data}){return <span className="line-badge" style={{background:data.network.lines.find(l=>l.id===id)?.color,color:['1','2','3','5','6','7','8','11','12'].includes(id)?'#000000':'#ffffff'}}>{id}</span>;}
function Explorer({data}:{data:Data}){
 const knownIds=useMemo(()=>new Set(data.network.stations.map(s=>s.id)),[data]);
 const [initial]=useState(()=>{try{const raw=localStorage.getItem(STORAGE_KEY);return {save:raw?parseSave(raw,knownIds):emptySave(),corrupt:false};}catch{return {save:emptySave(),corrupt:true};}});
 const [save,setSave]=useState<Save>(initial.save),[blocked,setBlocked]=useState(initial.corrupt),[storageError,setStorageError]=useState(false);
 const [selectedId,setSelectedId]=useState<string>(),[panel,setPanel]=useState(()=>window.innerWidth>760),[tab,setTab]=useState<'explore'|'progress'>('explore');
 const [query,setQuery]=useState(''),[line,setLine]=useState(''),[status,setStatus]=useState(''),[city,setCity]=useState(''),[district,setDistrict]=useState('');
 const [cameraTarget,setCameraTarget]=useState<Station>();
 const [neighborhood,setNeighborhood]=useState('');
 const [layers,setLayers]=useState({territories:true,tracks:true,districts:false});
 const [message,setMessage]=useState<'importError'|'importSuccess'|null>(null),[confirmation,setConfirmation]=useState<'reset'|'import'|null>(null),[pending,setPending]=useState<Save>();
 const undoHistory=useRef<StationEdit[]>([]);
 const dialog=useRef<HTMLDialogElement>(null),importInput=useRef<HTMLInputElement>(null),details=useRef<HTMLElement>(null);
 const stationTrigger=useRef<HTMLElement|null>(null),panelTrigger=useRef<HTMLElement|null>(null),searchInput=useRef<HTMLInputElement>(null);
 const focusSearch=()=>requestAnimationFrame(()=>searchInput.current?.focus());
 function openPanel(next:'explore'|'progress'='explore'){panelTrigger.current=document.activeElement as HTMLElement;setPanel(true);setTab(next);if(next==='explore')focusSearch();else requestAnimationFrame(()=>document.getElementById('progress-heading')?.focus());}
 function closePanel(){setPanel(false);requestAnimationFrame(()=>{const trigger=panelTrigger.current;if(trigger?.isConnected&&trigger.getClientRects().length)trigger.focus();else document.getElementById('open-explorer')?.focus();});}
 function closeDetails(){setSelectedId(undefined);if(stationTrigger.current){setPanel(true);setTab('explore');requestAnimationFrame(()=>{const trigger=stationTrigger.current;if(trigger?.isConnected)trigger.focus();else {const result=document.querySelector<HTMLButtonElement>(`[data-station-id="${selectedId}"]`);(result??searchInput.current)?.focus();}});}else requestAnimationFrame(()=>document.querySelector<HTMLCanvasElement>('.maplibregl-canvas')?.focus());}
 const t=save.language==='es'?es:en;
 const stats=useMemo(()=>statistics(data.network.stations,save),[data,save]);
 const neighborhoods=useMemo(()=>areaProgress(
  data.network.stations.filter(station=>station.district===district),save,'neighborhood'
 ),[data,district,save]);
 const filtered=useMemo(()=>filterStations(data.network.stations,save,query,line,status,city,district,neighborhood),[data,save,query,line,status,city,district,neighborhood]);
 const visibleIds=useMemo(()=>filtered.map(s=>s.id),[filtered]);
 const selected=data.network.stations.find(s=>s.id===selectedId);
 const currentStatus=selected?(save.stations[selected.id]?.status||'LOCKED'):'LOCKED';
 useEffect(()=>{document.documentElement.dataset.theme=save.theme;document.documentElement.lang=save.language;
  if(blocked)return;
  try{localStorage.setItem(STORAGE_KEY,JSON.stringify(save));setStorageError(false);}catch{setStorageError(true);}
 },[save,blocked]);
 useEffect(()=>{if(confirmation)dialog.current?.showModal();else dialog.current?.close();},[confirmation]);
 useEffect(()=>{
  function handleUndo(event:KeyboardEvent){
   if(blocked||confirmation||event.defaultPrevented||event.isComposing||event.key.toLowerCase()!=='z')return;
   if(!(event.metaKey||event.ctrlKey)||event.altKey||event.shiftKey)return;
   const target=event.target;
   if(target instanceof HTMLElement&&(target.isContentEditable||target.closest('input, textarea, select')))return;
   const edit=undoHistory.current.pop();
   if(!edit)return;
   event.preventDefault();
   setSave(current=>undoStationEdit(current,edit));
  }
  window.addEventListener('keydown',handleUndo);
  return ()=>window.removeEventListener('keydown',handleUndo);
 },[blocked,confirmation]);
 function setStationStatus(id:string,status:Status){
  const previous=save.stations[id];
  if(blocked||(previous?.status??'LOCKED')===status)return;
  undoHistory.current.push({id,previous});
  setSave(current=>changeStatus(current,id,status));
 }
 function select(id:string){stationTrigger.current=null;setCameraTarget(undefined);setSelectedId(id);if(window.innerWidth<=760)setPanel(false);}
 function toggleDiscoveryOnMap(id:string){
  select(id);
  setStationStatus(id,save.stations[id]?.status==='UNLOCKED'?'LOCKED':'UNLOCKED');
 }
 function selectFromList(s:Station){const trigger=document.activeElement as HTMLElement;select(s.id);stationTrigger.current=trigger;setCameraTarget(s);requestAnimationFrame(()=>details.current?.focus());}
 function exportSave(){const url=URL.createObjectURL(new Blob([JSON.stringify(save,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=`madrid-unlocked-${new Date().toISOString().slice(0,10)}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 async function importSave(file:File|undefined){if(!file)return;try{if(file.size>2_000_000)throw Error();setPending(parseSave(await file.text(),knownIds));setConfirmation('import');setMessage(null);}catch{setMessage('importError');}finally{if(importInput.current)importInput.current.value='';}}
 function confirm(){undoHistory.current=[];if(confirmation==='reset'){setSave(s=>({...s,stations:{}}));setMessage(null);}else if(pending){setSave(pending);setMessage('importSuccess');}setBlocked(false);setPending(undefined);setConfirmation(null);}
 function clearDistrict(){setDistrict('');setNeighborhood('');}
 function clearFilters(){setQuery('');setLine('');setStatus('');setCity('');clearDistrict();}
 return <main className="app-shell">
  <button className="skip-link" onClick={()=>openPanel()}>{t.search}</button>
  <MetroMap data={data} save={save} selected={selected} visibleIds={visibleIds} layers={layers} cameraTarget={cameraTarget} onSelect={select} onToggleDiscovery={toggleDiscoveryOnMap} text={t}/>
  <header className="topbar">
   <button className="icon-button menu-button" aria-label={t.menu} aria-expanded={panel} aria-controls="explorer-panel" onClick={()=>panel?closePanel():openPanel()}><Menu size={21}/></button>
   <div className="brand"><span className="brand-mark"><MapPin size={22} strokeWidth={2.2}/></span><div><h1>MADRID <span>UNLOCKED</span></h1><p>{t.tagline}</p></div></div>
   <button className="header-progress" aria-controls="explorer-panel" aria-expanded={panel} onClick={()=>openPanel('progress')}><span><b>{stats.unlocked}</b><span className="muted"> / {stats.total}</span></span><span className="header-progress-label">{t.stations}</span><span className="mini-track"><i style={{width:`${stats.percent}%`}}/></span></button>
   <div className="header-actions"><button className="icon-button" aria-label={t.language} title={t.language} onClick={()=>setSave(s=>({...s,language:s.language==='es'?'en':'es'}))}><Globe size={18}/><span className="language-code">{save.language.toUpperCase()}</span></button><button className="icon-button" aria-label={t.theme} title={t.theme} onClick={()=>setSave(s=>({...s,theme:s.theme==='light'?'dark':'light'}))}>{save.theme==='light'?<Moon size={19}/>:<Sun size={19}/>}</button><a className="icon-button github" href="https://github.com/dorde-antic/madrid-unlocked" target="_blank" rel="noreferrer" aria-label={t.github} title={t.github}><Github size={20}/></a></div>
  </header>
  {(blocked||storageError||message)&&<div className="notice" role={message==='importSuccess'?'status':'alert'}>{blocked?t.corrupt:storageError?t.storageError:message?t[message]:''}{message&&!blocked&&!storageError&&<button className="icon-button" aria-label={t.close} onClick={()=>setMessage(null)}><X size={16}/></button>}</div>}
  {panel?<aside id="explorer-panel" className="explorer-panel" aria-label={t.explore} onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();closePanel();}}}>
   <div className="panel-tabs"><button aria-pressed={tab==='explore'} className={tab==='explore'?'active':''} onClick={()=>setTab('explore')}><Search size={16}/>{t.explore}</button><button aria-pressed={tab==='progress'} className={tab==='progress'?'active':''} onClick={()=>setTab('progress')}><Footprints size={16}/>{t.progress}</button><button className="icon-button collapse" aria-label={t.close} onClick={closePanel}><X size={17}/></button></div>
   <div className="panel-scroll">
    {tab==='explore'?<>
     <div className="search-block"><label className="search-box"><Search size={18}/><input ref={searchInput} aria-label={t.search} placeholder={t.search} value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button aria-label={t.clear} onClick={()=>{setQuery('');searchInput.current?.focus();}}><X size={15}/></button>}</label>
      <div className="filter-grid"><label className="select-wrap"><select aria-label={t.filterLine} value={line} onChange={e=>setLine(e.target.value)}><option value="">{t.allLines}</option>{data.network.lines.map(l=><option key={l.id} value={l.id}>{l.id==='R'?'R':`L${l.id}`}</option>)}</select><ChevronDown size={14}/></label><label className="select-wrap"><select aria-label={t.filterStatus} value={status} onChange={e=>setStatus(e.target.value)}><option value="">{t.allStates}</option>{statuses.map(s=><option key={s} value={s}>{t[s]}</option>)}</select><ChevronDown size={14}/></label></div>
      <label className="select-wrap city-select"><select aria-label={t.filterCity} value={city} onChange={e=>setCity(e.target.value)}><option value="">{t.allCities}</option>{[...new Set(data.network.stations.map(s=>s.municipality))].sort().map(m=><option key={m}>{m}</option>)}</select><ChevronDown size={14}/></label>
      {district&&<button className="district-filter" onClick={clearDistrict} aria-label={t.removeDistrict+' '+district}>{district}<X size={15}/></button>}
      {district&&neighborhoods.length>0&&<label className="select-wrap city-select">
       <select aria-label={t.filterNeighborhood} value={neighborhood} onChange={event=>setNeighborhood(event.target.value)}>
        <option value="">{t.allNeighborhoods}</option>
        {neighborhoods.map(group=><option key={group.name} value={group.name}>{group.name} · {group.unlocked}/{group.total} {t.discoveredStations}</option>)}
       </select><ChevronDown size={14}/>
      </label>}
     </div>
     <div className="results-heading"><span role="status" aria-live="polite" aria-atomic="true">{filtered.length} {t.results}</span>{(query||line||status||city||district)&&<button className="text-button" onClick={clearFilters}>{t.clear}</button>}</div>
     <div className="station-list">{filtered.length?filtered.map(s=><button key={s.id} data-station-id={s.id} className={`station-result ${selectedId===s.id?'selected':''}`} onClick={()=>selectFromList(s)}><span className={`status-dot ${(save.stations[s.id]?.status||'LOCKED').toLowerCase()}`}/><span className="result-name">{s.name}<small>{s.neighborhood||s.municipality}</small></span><span className="badges">{s.lines.map(id=><Badge key={id} id={id} data={data}/>)}</span><span className="sr-only">{t[save.stations[s.id]?.status||'LOCKED']}</span></button>):<p className="empty-results">{t.noResults}</p>}</div>
    </>:<div className="progress-content">
     <div className="progress-hero"><h2 id="progress-heading" tabIndex={-1} className="eyebrow">{t.progress}</h2><div className="big-progress">{stats.percent.toFixed(1)}<span>%</span></div><p>{t.stationCompletion}</p><progress aria-label={t.stationCompletion} value={stats.unlocked} max={stats.total}/><p className="muted">{stats.unlocked} / {stats.total} {t.stations}</p></div>
     <div className="state-totals">{statuses.map((s,i)=><div key={s}><b>{[stats.remaining,stats.passed,stats.unlocked][i]}</b><span><i className={`status-dot ${s.toLowerCase()}`}/>{t[s]}</span></div>)}</div>
     <div className="coverage"><div><span>{t.territoryCoverage}</span><b>{stats.coverage.toFixed(1)}%</b></div><progress aria-label={t.territoryCoverage} value={stats.coverage} max={100}/><p>{t.coverageNote}</p></div>
     <h2>{t.districts}</h2>
     <div className="district-progress">{stats.districts.map(d=><button key={d.name} onClick={()=>{
      clearFilters();setDistrict(d.name);setSelectedId(undefined);setTab('explore');focusSearch();
     }}><span>{d.name}</span><span>{d.unlocked}/{d.total}</span><progress aria-label={t.stationCompletion+' · '+d.name} value={d.unlocked} max={d.total}/></button>)}</div>
     <h2>{t.lineProgress}<small>{stats.completed} / {stats.lines.length} {t.completed}</small></h2>
     <div className="line-progress-list">{stats.lines.map(l=><button key={l.id} onClick={()=>{clearFilters();setLine(l.id);setTab('explore');focusSearch();}}><Badge id={l.id} data={data}/><progress aria-label={`${t.stationCompletion} · ${l.id}`} value={l.unlocked} max={l.total}/><span>{l.unlocked}/{l.total}</span>{l.unlocked===l.total&&<Check size={14}/>}</button>)}</div>
    </div>}
    <details className="settings"><summary><Layers size={16}/>{t.layers}<ChevronDown size={15}/></summary><div>{(['territories','tracks','districts'] as const).map(key=><label key={key}><input type="checkbox" checked={layers[key]} onChange={e=>setLayers(l=>({...l,[key]:e.target.checked}))}/>{t[key]}</label>)}</div></details>
    <details className="settings"><summary><Download size={16}/>{t.backup}<ChevronDown size={15}/></summary><div><p>{t.local}</p><div className="backup-actions"><button onClick={exportSave}><Download size={15}/>{t.export}</button><button onClick={()=>importInput.current?.click()}><Upload size={15}/>{t.import}</button></div><button className="text-button danger" onClick={()=>setConfirmation('reset')}><Trash2 size={14}/>{t.reset}</button></div></details>
    <details className="settings about"><summary>{t.about}<ChevronDown size={15}/></summary><div><p>{t.coverageNote}</p><p>{t.unofficial}</p><p>{t.sourceDate}: {data.network.metadata.sourceDates.join(', ')}<br/>{t.snapshot}: {data.network.metadata.retrievedAt.slice(0,10)}</p><a href="https://www.crtm.es/licencia-de-uso">{t.data} · CRTM</a><br/><a href="https://datos.madrid.es/pages/condiciones-de-uso">© Ayuntamiento de Madrid · CC BY 4.0</a></div></details>
   </div>
   <div className="panel-bottom"><span className="local-dot"/>{t.local}</div>
  </aside>:<button id="open-explorer" className="open-panel" aria-expanded={false} aria-controls="explorer-panel" onClick={()=>openPanel()}><Search size={18}/>{t.explore}</button>}
  {selected?<section className={`station-details ${currentStatus.toLowerCase()}`} ref={details} tabIndex={-1} aria-labelledby="station-name" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();closeDetails();}}}>
   <div className="sheet-handle"/><div className="details-top"><span className="eyebrow">{t.details}</span><button className="icon-button" aria-label={t.close} onClick={closeDetails}><X size={19}/></button></div>
   <div className="badges details-badges">{selected.lines.map(id=><Badge key={id} id={id} data={data}/>)}</div><h2 id="station-name">{selected.name}</h2><p className="location"><MapPin size={15}/>{[selected.neighborhood,selected.district,selected.municipality].filter(Boolean).join(' · ')}</p>
   <div className="status-controls">{statuses.map((s,i)=>{const Icon=[LockKeyhole,TrainFront,Footprints][i];return <button key={s} aria-pressed={currentStatus===s} className={`${s.toLowerCase()} ${currentStatus===s?'chosen':''}`} disabled={blocked} onClick={()=>setStationStatus(selected.id,s)}><Icon size={20}/><span>{t[s]}</span>{currentStatus===s&&<Check size={13} className="status-check"/>}</button>;})}</div>
   <p className="status-explanation">{t[currentStatus==='LOCKED'?'lockedHelp':currentStatus==='PASSED'?'passedHelp':'unlockedHelp']}</p>
   {save.stations[selected.id]?.discoveredAt&&<p className="discovery-date">{t.discovered}: {new Date(save.stations[selected.id].discoveredAt!).toLocaleDateString(save.language)}</p>}
  </section>:<div className="map-intro"><span className="intro-icon"><Footprints size={22}/></span><div><strong>{t.choose}</strong><p>{t.chooseHelp}</p></div></div>}
  <div className="legend" aria-label={t.legend}>{statuses.map(s=><span key={s}><i className={`status-dot ${s.toLowerCase()}`}/>{t[s]}</span>)}</div>
  <footer className="attribution"><a href="https://www.crtm.es/" target="_blank" rel="noreferrer">Powered by CRTM</a><span> · {t.data} · {data.network.metadata.sourceDates[0]?.replace(/(\d{4})(\d{2})(\d{2})/,'$1-$2-$3')}</span><span className="municipal-credit"> · © Ayuntamiento de Madrid</span></footer>
  <input ref={importInput} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-label={t.selectFile} onChange={e=>void importSave(e.target.files?.[0])}/>
  <dialog ref={dialog} onCancel={()=>setConfirmation(null)} aria-labelledby="confirm-title"><h2 id="confirm-title">{confirmation==='reset'?t.reset:t.import}</h2><p>{confirmation==='reset'?t.resetConfirm:t.importConfirm}</p><div className="dialog-actions"><button autoFocus onClick={()=>{setConfirmation(null);setPending(undefined);}}>{t.cancel}</button><button className={confirmation==='reset'?'danger-button':'primary-button'} onClick={confirm}>{confirmation==='reset'?t.resetYes:t.importYes}</button></div></dialog>
 </main>;
}
export default function App(){
 const [startupLanguage]=useState<'es'|'en'>(()=>{
  try{
   const saved=JSON.parse(localStorage.getItem(STORAGE_KEY)??'null');
   return saved?.version===1&&saved.language==='en'?'en':'es';
  }catch{return 'es';}
 });
 const startupText=startupLanguage==='en'?en:es;
 const [data,setData]=useState<Data>(),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{const controller=new AbortController();setError(false);Promise.all(['network','territories','tracks','districts'].map(n=>fetch(`${import.meta.env.BASE_URL}data/${n}.json`,{signal:controller.signal}).then(r=>{if(!r.ok)throw Error();return r.json();}))).then(([network,territories,tracks,districts])=>setData({network,territories,tracks,districts})).catch(e=>{if(e.name!=='AbortError')setError(true);});return()=>controller.abort();},[attempt]);
 if(!data)return <main className="loading-screen" lang={startupLanguage}><MapPin size={40}/><h1>MADRID UNLOCKED</h1><p role="status">{error?startupText.loadError:startupText.loading}</p>{error&&<button onClick={()=>setAttempt(a=>a+1)}>{startupText.retry}</button>}</main>;
 return <Explorer data={data}/>;
}
