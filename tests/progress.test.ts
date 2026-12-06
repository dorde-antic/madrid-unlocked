import {describe,it,expect} from 'vitest';
import {undoStationEdit,areaProgress,emptySave,changeStatus,statistics,parseSave,filterStations} from '../src/lib/progress';
import type {Station} from '../src/types';
const stations:Station[]=[{id:'a',name:'ÓPERA',aliases:['ÓPERA'],sourceIds:['a'],coordinates:[-3.7,40.4],lines:['2','R'],municipality:'MADRID',municipalityCode:'079',district:null,neighborhood:null,area:100},{id:'b',name:'SOL',aliases:['SOL'],sourceIds:['b'],coordinates:[-3.7,40.4],lines:['2'],municipality:'MADRID',municipalityCode:'079',district:null,neighborhood:null,area:300}];
describe('exploration and persistence',()=>{
 it('passed does not unlock area; interchanges count once globally',()=>{
  let save=changeStatus(emptySave(),'a','PASSED');
  expect(statistics(stations,save).coverage).toBe(0);
  save=changeStatus(save,'a','UNLOCKED');
  const stats=statistics(stations,save);
  expect(stats.unlocked).toBe(1);expect(stats.percent).toBe(50);expect(stats.coverage).toBe(25);expect(stats.completed).toBe(1);
  expect(stats.lines.map(l=>l.unlocked)).toEqual([1,1]);
 });
 it('preserves first unlock date while unlocked and clears it on undo',()=>{
  let save=changeStatus(emptySave(),'a','UNLOCKED','2026-01-01T10:00:00Z');
  save=changeStatus(save,'a','UNLOCKED','2026-02-01T10:00:00Z');
  expect(save.stations.a.discoveredAt).toBe('2026-01-01T10:00:00Z');
  save=changeStatus(save,'a','LOCKED');expect(save.stations.a.discoveredAt).toBeUndefined();
  expect(statistics(stations,save).remaining).toBe(2);
 });
 it('round trips a versioned save',()=>{
  const save=changeStatus({...emptySave(),language:'en',theme:'dark'},'a','UNLOCKED');
  expect(parseSave(JSON.stringify(save),new Set(['a','b']))).toEqual(save);
 });
 it.each(['{','null','{"version":2}',JSON.stringify({...emptySave(),stations:{a:{status:'OTHER'}}}),JSON.stringify({...emptySave(),stations:{unknown:{status:'UNLOCKED'}}}),JSON.stringify({...emptySave(),stations:{a:{status:'UNLOCKED',discoveredAt:'bad'}}})])('rejects malformed or incompatible saves: %s',text=>{
  expect(()=>parseSave(text,new Set(['a','b']))).toThrow();
 });
 it('searches without accents and combines filters',()=>{
  expect(filterStations(stations,emptySave(),'opera','R','LOCKED','MADRID').map(s=>s.id)).toEqual(['a']);
  expect(filterStations(stations,emptySave(),'opera','R','PASSED','MADRID')).toEqual([]);
 });
});

describe('district exploration',()=>{
 it('groups physical stations once and keeps unassigned stations in global totals',()=>{
  const network=[{...stations[0],district:'Centro'},stations[1]];
  const save=changeStatus(changeStatus(emptySave(),'a','UNLOCKED'),'b','UNLOCKED');
  expect(statistics(network,save).districts).toEqual([{name:'Centro',total:1,unlocked:1}]);
  expect(statistics(network,save).unlocked).toBe(2);
  expect(filterStations(network,save,'','','LOCKED','','Centro')).toEqual([]);
  const locked=changeStatus(save,'a','LOCKED');
  expect(statistics(network,locked).districts[0].unlocked).toBe(0);
  expect(filterStations(network,locked,'','','LOCKED','','Centro')).toEqual([network[0]]);
 });
});
it.each([{theme:['dark']},{language:['es']},{stations:{a:{status:['UNLOCKED']}}}])('rejects array-valued save fields',fields=>{
 expect(()=>parseSave(JSON.stringify({...emptySave(),...fields}),new Set(['a']))).toThrow();
});

it('counts neighborhood progress within the selected district independently of the status filter',()=>{
 const districtStations=[
  {...stations[0],district:'Centro',neighborhood:'Palacio'},
  {...stations[1],district:'Centro',neighborhood:'Palacio'},
  {...stations[1],id:'unassigned',district:'Centro'}
 ];
 const network=[...districtStations,{...stations[1],id:'other',district:'Other',neighborhood:'Palacio'}];
 const save=changeStatus(emptySave(),'a','UNLOCKED');
 expect(areaProgress(districtStations,save,'neighborhood')).toEqual([{name:'Palacio',total:2,unlocked:1}]);
 expect(filterStations(network,save,'','','LOCKED','','Centro','Palacio')).toEqual([districtStations[1]]);
 expect(filterStations(network,save,'','','','','Centro')).toEqual(districtStations);
});

it('undo restores the exact visit and leaves newer preferences and other stations intact',()=>{
 const first=changeStatus(emptySave(),'a','UNLOCKED','2026-01-03T10:00:00Z');
 const removed=changeStatus(first,'a','LOCKED');
 const other=changeStatus({...removed,language:'en'},'b','PASSED');
 const restored=undoStationEdit(other,{id:'a',previous:first.stations.a});
 expect(restored.stations.a).toEqual(first.stations.a);
 expect(restored.language).toBe('en');
 expect(restored.stations.b.status).toBe('PASSED');
 expect(undoStationEdit(restored,{id:'a',previous:undefined}).stations).toEqual({b:{status:'PASSED'}});
});
