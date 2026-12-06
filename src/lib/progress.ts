import type {Save,Station,Status,Visit} from '../types';
export const STORAGE_KEY='madrid-unlocked:v1';
export const emptySave=():Save=>({version:1,stations:{},theme:'light',language:'es'});
export const normalize=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().trim();
const object=(value:unknown):value is Record<string,unknown>=>typeof value==='object'&&value!==null&&!Array.isArray(value);
export function parseSave(text:string,knownIds:Set<string>):Save{
 const raw:unknown=JSON.parse(text);
 if(!object(raw)||raw.version!==1||!object(raw.stations)||typeof raw.theme!=='string'||!['light','dark'].includes(raw.theme)||typeof raw.language!=='string'||!['es','en'].includes(raw.language))throw Error('Invalid save schema');
 const stations:Record<string,Visit>={};
 for(const [id,value] of Object.entries(raw.stations)){
  if(!knownIds.has(id))throw Error(`Unknown station: ${id}`);
  if(!object(value)||typeof value.status!=='string'||!['LOCKED','PASSED','UNLOCKED'].includes(value.status))throw Error('Invalid station status');
  if(value.discoveredAt!==undefined&&(typeof value.discoveredAt!=='string'||!/^\d{4}-\d{2}-\d{2}T/.test(value.discoveredAt)||!Number.isFinite(Date.parse(value.discoveredAt))))throw Error('Invalid discovery date');
  stations[id]={status:value.status as Status,...(value.discoveredAt?{discoveredAt:value.discoveredAt as string}:{})};
 }
 return {version:1,stations,theme:raw.theme as Save['theme'],language:raw.language as Save['language']};
}
export function changeStatus(save:Save,id:string,status:Status,now=new Date().toISOString()):Save{
 const previous=save.stations[id];
 const discoveredAt=status==='UNLOCKED'?(previous?.discoveredAt||now):undefined;
 return {...save,stations:{...save.stations,[id]:{status,...(discoveredAt?{discoveredAt}:{})}}};
}
export interface StationEdit {id:string;previous:Visit|undefined}
export function undoStationEdit(save:Save,{id,previous}:StationEdit):Save{
 const stations={...save.stations};
 if(previous)stations[id]=previous;
 else delete stations[id];
 return {...save,stations};
}
export function areaProgress(stations:Station[],save:Save,field:'district'|'neighborhood'){
 const groups=new Map<string,{name:string;total:number;unlocked:number}>();
 for(const station of stations){
  const name=station[field];
  if(!name)continue;
  const group=groups.get(name)??{name,total:0,unlocked:0};
  group.total++;
  if(save.stations[station.id]?.status==='UNLOCKED')group.unlocked++;
  groups.set(name,group);
 }
 return [...groups.values()].sort((a,b)=>a.name.localeCompare(b.name,'es'));
}
export function statistics(stations:Station[],save:Save){
 const unlocked=stations.filter(s=>save.stations[s.id]?.status==='UNLOCKED');
 const passed=stations.filter(s=>save.stations[s.id]?.status==='PASSED').length;
 const totalArea=stations.reduce((sum,s)=>sum+s.area,0);
 const lineIds=[...new Set(stations.flatMap(s=>s.lines))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
 const lines=lineIds.map(id=>({id,total:stations.filter(s=>s.lines.includes(id)).length,unlocked:unlocked.filter(s=>s.lines.includes(id)).length}));
 const districts=areaProgress(stations,save,'district');
 return {districts,total:stations.length,unlocked:unlocked.length,passed,remaining:stations.length-unlocked.length-passed,percent:stations.length?100*unlocked.length/stations.length:0,coverage:totalArea?100*unlocked.reduce((sum,s)=>sum+s.area,0)/totalArea:0,lines,completed:lines.filter(l=>l.total===l.unlocked).length};
}
export function filterStations(stations:Station[],save:Save,query:string,line:string,status:string,municipality:string,district='',neighborhood=''){
 const q=normalize(query);
 return stations.filter(s=>(!district||s.district===district)&&(!neighborhood||s.neighborhood===neighborhood)&&(!q||normalize(s.name).includes(q))&&(!line||s.lines.includes(line))&&(!status||(save.stations[s.id]?.status||'LOCKED')===status)&&(!municipality||s.municipality===municipality));
}
