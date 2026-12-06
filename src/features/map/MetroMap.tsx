import {useEffect,useRef,useState} from 'react';
import maplibregl from 'maplibre-gl';
import type {ExpressionSpecification,Map as MapType} from 'maplibre-gl';
import type {Data,Save,Station} from '../../types';
import type {Copy} from '../../locales';
import 'maplibre-gl/dist/maplibre-gl.css';
import {createRecovery} from './recovery';
interface Props {data:Data;save:Save;selected:Station|undefined;cameraTarget:Station|undefined;visibleIds:string[];layers:{territories:boolean;tracks:boolean;districts:boolean};onSelect:(id:string)=>void;onToggleDiscovery:(id:string)=>void;text:Copy}
const color:ExpressionSpecification=['match',['coalesce',['feature-state','status'],'LOCKED'],'UNLOCKED','#15976c','PASSED','#d28b19','#828b88'];
export default function MetroMap({data,save,selected,cameraTarget,visibleIds,layers,onSelect,onToggleDiscovery,text}:Props){
 const container=useRef<HTMLDivElement>(null),map=useRef<MapType|null>(null),select=useRef(onSelect),toggleDiscovery=useRef(onToggleDiscovery);
 const [ready,setReady]=useState(false),[error,setError]=useState(false),[attempt,setAttempt]=useState(0);
 select.current=onSelect;
 toggleDiscovery.current=onToggleDiscovery;
 useEffect(()=>{
  if(!container.current)return;
  setReady(false);setError(false);
  let m:MapType;
  try {m=new maplibregl.Map({container:container.current,style:'https://tiles.openfreemap.org/styles/positron',center:[-3.7038,40.421],zoom:12.3,minZoom:9,maxZoom:18,attributionControl:{compact:true},canvasContextAttributes:{antialias:true}});
  } catch {setError(true);container.current.replaceChildren();return;}
  let disposed=false;
  const recovery=createRecovery(()=>{if(!disposed)setError(true);},()=>{if(!disposed)setError(false);});
  map.current=m;
  m.addControl(new maplibregl.NavigationControl({showCompass:false}),'bottom-right');
  m.addControl(new maplibregl.ScaleControl({unit:'metric'}),'bottom-right');
  m.on('error',recovery.error);
  m.on('sourcedata',e=>{if(e.isSourceLoaded)recovery.data();});
  m.on('idle',recovery.idle);
  const contextLost=(event:Event)=>{event.preventDefault();recovery.error();};
  const contextRestored=()=>{recovery.data();m.triggerRepaint();};
  m.getCanvas().addEventListener('webglcontextlost',contextLost);
  m.getCanvas().addEventListener('webglcontextrestored',contextRestored);
  m.on('load',()=>{
   if(disposed)return;
   try {
   m.addSource('territories',{type:'geojson',promoteId:'id',data:data.territories});
   m.addSource('stations',{type:'geojson',promoteId:'id',data:{type:'FeatureCollection',features:data.network.stations.map(s=>({type:'Feature',id:s.id,properties:{id:s.id,name:s.name},geometry:{type:'Point',coordinates:s.coordinates}}))}});
   m.addSource('tracks',{type:'geojson',data:data.tracks});
   m.addSource('districts',{type:'geojson',data:data.districts});
   const firstLabel=m.getStyle().layers.find(l=>l.type==='symbol')?.id;
   m.addLayer({id:'territory-fill',type:'fill',source:'territories',paint:{'fill-color':['case',['==',['feature-state','status'],'UNLOCKED'],'#12a474','#64736c'],'fill-opacity':['case',['==',['feature-state','status'],'UNLOCKED'],0.28,0.12],'fill-opacity-transition':{duration:window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:450}}},firstLabel);
   m.addLayer({id:'territory-border',type:'line',source:'territories',paint:{'line-color':['case',['boolean',['feature-state','selected'],false],'#09543b','#84968d'],'line-width':['case',['boolean',['feature-state','selected'],false],2,0.6],'line-opacity':0.55}},firstLabel);
   m.addLayer({id:'district-boundary',type:'line',source:'districts',paint:{'line-color':'#746d88','line-width':1.4,'line-dasharray':[4,3]}});
   m.addLayer({id:'metro-tracks',type:'line',source:'tracks',paint:{'line-color':['get','color'],'line-width':['interpolate',['linear'],['zoom'],9,1.3,14,3.2],'line-opacity':0.8}});
   m.addLayer({id:'station-halo',type:'circle',source:'stations',paint:{'circle-radius':13,'circle-color':'#11966b','circle-opacity':['case',['boolean',['feature-state','selected'],false],0.25,0]}});
   m.addLayer({id:'station-points',type:'circle',source:'stations',paint:{'circle-radius':['interpolate',['linear'],['zoom'],9,3,14,6],'circle-color':color,'circle-stroke-color':'#fff','circle-stroke-width':1.8}});
   m.addLayer({id:'station-labels',type:'symbol',source:'stations',minzoom:12.8,layout:{'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':11,'text-offset':[0,1.3],'text-anchor':'top'},paint:{'text-color':'#263c32','text-halo-color':'#fff','text-halo-width':2}});
   m.on('dblclick','territory-fill',event=>{
    const id=event.features?.[0]?.id;
    if(id===undefined)return;
    event.preventDefault();
    toggleDiscovery.current(String(id));
   });
   for(const layer of ['station-points','territory-fill']){
    m.on('click',layer,e=>{const id=e.features?.[0]?.id;if(id)select.current(String(id));});
    m.on('mouseenter',layer,()=>{m.getCanvas().style.cursor='pointer';});m.on('mouseleave',layer,()=>{m.getCanvas().style.cursor='';});
   }
   setReady(true);setError(false);
   } catch {setReady(false);recovery.error();}
  });
  const timer=window.setTimeout(()=>{if(!disposed&&!m.isStyleLoaded())setError(true);},15000);
  return()=>{disposed=true;clearTimeout(timer);m.getCanvas().removeEventListener('webglcontextlost',contextLost);m.getCanvas().removeEventListener('webglcontextrestored',contextRestored);m.remove();map.current=null;};
 },[data,attempt]);
 // MapLibre sets these labels when controls mount. Update them in place on language changes.
 useEffect(()=>{
  const m=map.current;
  if(!m)return;
  m.getCanvas().setAttribute('aria-label',text.mapTitle);
  const controls=[
   ['.maplibregl-ctrl-zoom-in',text.zoomIn],
   ['.maplibregl-ctrl-zoom-out',text.zoomOut],
   ['.maplibregl-ctrl-attrib-button',text.toggleAttribution]
  ];
  for(const [selector,label] of controls){
   const element=m.getContainer().querySelector<HTMLElement>(selector);
   if(element){element.title=label;element.setAttribute('aria-label',label);}
  }
 },[text,data,attempt]);
 useEffect(()=>{
  const m=map.current;if(!ready||!m)return;
  for(const s of data.network.stations)for(const source of ['stations','territories'])m.setFeatureState({source,id:s.id},{status:save.stations[s.id]?.status||'LOCKED',selected:s.id===selected?.id});
 },[ready,data,save.stations,selected]);
 useEffect(()=>{const m=map.current;if(!ready||!m)return;
  for(const [key,ids] of Object.entries({territories:['territory-fill','territory-border'],tracks:['metro-tracks'],districts:['district-boundary']}))for(const id of ids)m.setLayoutProperty(id,'visibility',layers[key as keyof typeof layers]?'visible':'none');
  for(const id of ['station-points','station-halo','station-labels','territory-fill','territory-border'])m.setFilter(id,['in',['get','id'],['literal',visibleIds]]);
 },[ready,layers,visibleIds]);
 useEffect(()=>{if(ready&&cameraTarget)map.current?.easeTo({center:cameraTarget.coordinates,zoom:Math.max(map.current.getZoom(),14),duration:window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:650});},[ready,cameraTarget]);
 return <><div className={`map-canvas ${save.theme==='dark'?'map-dark':''}`} ref={container} aria-label={text.mapTitle}/>{!ready&&!error&&<div className="map-message" role="status">{text.mapLoading}</div>}{error&&<div className="map-message" role="alert"><span>{text.mapError} {text.mapFallback}</span> <button onClick={()=>{setReady(false);setAttempt(a=>a+1);}}>{text.retry}</button></div>}</>;
}
