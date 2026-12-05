import {describe,it,expect} from 'vitest';
import {emptySave,changeStatus,statistics,parseSave,filterStations} from '../src/lib/progress';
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
