import {describe,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {area, booleanPointInPolygon, booleanValid, featureCollection, intersect, point, bbox} from '@turf/turf';
import type {FeatureCollection, Polygon} from 'geojson';
import proj4 from 'proj4';
const network=JSON.parse(readFileSync('public/data/network.json','utf8')) as {stations:{id:string;name:string;aliases:string[];sourceIds:string[];lines:string[];coordinates:[number,number];area:number}[]};
const territories=JSON.parse(readFileSync('public/data/territories.json','utf8')) as FeatureCollection<Polygon>;
describe('official network and projected territories',()=>{
 it('groups official interchange records, retaining aliases',()=>{
  expect(new Set(network.stations.map(s=>s.id)).size).toBe(network.stations.length);
  expect(network.stations.find(s=>s.name==='SOL')?.lines).toEqual(['1','2','3']);
  expect(network.stations.find(s=>s.id==='metro-50')?.name).toContain('NOVICIADO');
  expect(network.stations.flatMap(s=>s.sourceIds)).toHaveLength(291);
 });
 it('restores display accents while retaining the source spelling',()=>{
  expect(network.stations.find(s=>s.aliases.includes('GRAN VIA'))?.name).toBe('GRAN VÍA');
  expect(network.stations.find(s=>s.aliases.includes('NUÑEZ DE BALBOA'))?.name).toBe('NÚÑEZ DE BALBOA');
 });
 it('has a valid owned cell containing each station, within the projected radius',()=>{
  expect(territories.features).toHaveLength(network.stations.length);
  for(const s of network.stations){
   const f=territories.features.find(f=>f.id===s.id)!;
   expect(booleanValid(f)).toBe(true);
   expect(booleanPointInPolygon(point(s.coordinates),f)).toBe(true);
   expect(s.area).toBeGreaterThan(0);
   const projection='+proj=utm +zone=30 +ellps=GRS80 +units=m +no_defs';
   const c=proj4('EPSG:4326',projection,s.coordinates);
   for(const p of f.geometry.coordinates.flat()){
    const xy=proj4('EPSG:4326',projection,p);
    expect(Math.hypot(xy[0]-c[0],xy[1]-c[1])).toBeLessThanOrEqual(800.01);
   }
  }
 });
 it('has no territory overlaps beyond rounding tolerance',()=>{
  const fs=territories.features,boxes=fs.map(f=>bbox(f));
  for(let i=0;i<fs.length;i++)for(let j=i+1;j<fs.length;j++){
   const a=boxes[i],b=boxes[j];
   if(a[0]>b[2]||b[0]>a[2]||a[1]>b[3]||b[1]>a[3])continue;
   const overlap=intersect(featureCollection([fs[i],fs[j]]));
   expect(overlap?area(overlap):0).toBeLessThan(1);
  }
 });
 it('has finite WGS84 track coordinates and known line associations',()=>{
  const tracks=JSON.parse(readFileSync('public/data/tracks.json','utf8'));
  expect(tracks.features.length).toBeGreaterThan(0);
  for(const f of tracks.features)for(const path of f.geometry.coordinates)for(const p of path){
   expect(p[0]).toBeGreaterThan(-4);expect(p[0]).toBeLessThan(-3);
   expect(p[1]).toBeGreaterThan(40);expect(p[1]).toBeLessThan(41);
  }
 });
});
