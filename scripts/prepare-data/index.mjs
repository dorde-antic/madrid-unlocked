import {readFile, writeFile, mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Delaunay} from 'd3-delaunay';
import proj4 from 'proj4';
import {feature} from 'topojson-client';
import {polygon, featureCollection, intersect, area, booleanPointInPolygon, point} from '@turf/turf';
// Spanish display spellings. Keep CRTM DENOMINACION verbatim in aliases.
const stationLabels = JSON.parse(await readFile(new URL('./station-labels.json', import.meta.url), 'utf8'));
const read = async name => JSON.parse(await readFile(`data/raw/${name}.json`, 'utf8'));
const utm = '+proj=utm +zone=30 +ellps=GRS80 +units=m +no_defs';
const wgs = xy => proj4(utm, 'EPSG:4326', xy).map(n=>Number(n.toFixed(8)));
const radius = Number(process.env.TERRITORY_RADIUS_METERS || 800);
if (!Number.isFinite(radius) || radius<100 || radius>2000) throw new Error('Radius must be 100–2000 metres');
const rawStations = await read('stations');
const rawSegments = await read('segments');
for (const data of [rawStations,rawSegments]) {
  if(data.exceededTransferLimit || data.spatialReference.wkid !== 25830) throw new Error('Truncated data or incorrect CRS');
}
const boundaries = {};
for (const name of ['districts','neighborhoods']) {
  const topo = await read(name);
  boundaries[name] = feature(topo, Object.values(topo.objects)[0]);
  // Source TopoJSON has open rings after decoding. Close without moving vertices.
  for (const f of boundaries[name].features) {
    const rings=f.geometry.type==='Polygon'?f.geometry.coordinates:f.geometry.coordinates.flat();
    for (const ring of rings) if(JSON.stringify(ring[0])!==JSON.stringify(ring.at(-1))) ring.push([...ring[0]]);
  }
}
const colors = {'1':'#2eafe3','2':'#e52a29','3':'#f6c900','4':'#9b6834','5':'#84b827','6':'#9b989b','7':'#ed8c24','8':'#e88db7','9':'#a02c7e','10':'#174e9c','11':'#009b5a','12':'#a89b00','R':'#146fa0'};
const lineId = value => String(value).replace(/(?:[ab]|-[12])$/i,'').toUpperCase();
const municipalities = new Map(rawSegments.features.map(f=>[f.attributes.CODIGOMUNICIPIO,f.attributes.MUNICIPIO]));
const groups = new Map();
const excluded = [];
for (const f of rawStations.features) {
  const a=f.attributes;
  if (!a.DENOMINACION || !a.CODIGOCTMESTACIONREDMETRO || !a.LINEAS?.trim()) {excluded.push({id:a.IDESTACION,reason:'Unnamed record without network identifier or line associations'}); continue;}
  const key=a.CODIGOCTMESTACIONREDMETRO;
  if (!groups.has(key)) groups.set(key,[]);
  groups.get(key).push(f);
}
const stations = [...groups.entries()].sort((a,b)=>Number(a[0])-Number(b[0])).map(([key,records])=>{
  // Use the canonical official record's location, never a fabricated centroid.
  const representative = records.find(f=>f.attributes.CODIGOESTACION===key) || records[0];
  const a=representative.attributes;
  const coordinates=wgs([representative.geometry.x,representative.geometry.y]);
  const aliases=[...new Set(records.map(f=>f.attributes.DENOMINACION))];
  const lines=[...new Set(records.flatMap(f=>f.attributes.LINEAS.split(',').map(s=>lineId(s.trim()))))].sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}));
  if (lines.some(l=>!colors[l])) throw new Error(`Unknown line at ${key}`);
  const municipality=municipalities.get(a.CODIGOMUNICIPIO);
  if(!municipality) throw new Error(`Missing municipality ${key}`);
  const neighborhood=boundaries.neighborhoods.features.find(f=>booleanPointInPolygon(point(coordinates),f));
  const district=boundaries.districts.features.find(f=>booleanPointInPolygon(point(coordinates),f));
  return {id:`metro-${key}`,name:[a.DENOMINACION,...aliases.filter(n=>n!==a.DENOMINACION)].map(alias=>stationLabels[alias] ?? alias).join(' / '),aliases,sourceIds:records.map(f=>f.attributes.IDESTACION).sort(),coordinates,projected:[representative.geometry.x,representative.geometry.y],lines,municipality,municipalityCode:a.CODIGOMUNICIPIO,district:district?.properties.NOMBRE || null,neighborhood:neighborhood?.properties.NOMBRE || null};
});
const positions=stations.map(s=>s.projected);
if(new Set(positions.map(p=>p.join(','))).size!==positions.length) throw new Error('Duplicate physical coordinates');
const xs=positions.map(p=>p[0]),ys=positions.map(p=>p[1]);
const voronoi=Delaunay.from(positions).voronoi([Math.min(...xs)-radius,Math.min(...ys)-radius,Math.max(...xs)+radius,Math.max(...ys)+radius]);
const territories=featureCollection(stations.map((station,i)=>{
  const [x,y]=station.projected;
  const ring=Array.from({length:96},(_,j)=>[x+radius*Math.cos(j*2*Math.PI/96),y+radius*Math.sin(j*2*Math.PI/96)]);
  ring.push(ring[0]);
  const clipped=intersect(featureCollection([polygon([Array.from(voronoi.cellPolygon(i))]),polygon([ring])]));
  if (!clipped || clipped.geometry.type!=='Polygon') throw new Error(`Invalid cell: ${station.id}`);
  const result=polygon(clipped.geometry.coordinates.map(r=>r.map(wgs)),{id:station.id}, {id:station.id});
  station.area=area(result);
  return result;
}));
const tracks=featureCollection(rawSegments.features.filter(f=>f.geometry?.paths?.length).map(f=>{
  const id=lineId(f.attributes.NUMEROLINEAUSUARIO);
  if(!colors[id]) throw new Error(`Unknown route ${id}`);
  return {type:'Feature',properties:{line:id,color:colors[id],sourceId:f.attributes.IDTRAMO},geometry:{type:'MultiLineString',coordinates:f.geometry.paths.map(p=>p.map(wgs))}};
}));
const provenance=await read('provenance');
const hashes={};
for(const name of ['stations','segments','districts','neighborhoods']) hashes[name]=createHash('sha256').update(await readFile(`data/raw/${name}.json`)).digest('hex');
const data={stations:stations.map(({projected: _projected,...s})=>s),lines:Object.entries(colors).map(([id,color])=>({id,color})),metadata:{...provenance,sourceDates:[...new Set(rawStations.features.map(f=>f.attributes.FECHAACTUAL))],radiusMeters:radius,sourceCRS:'EPSG:25830',outputCRS:'EPSG:4326',hashes,excluded,rawStationCount:rawStations.features.length,rawSegmentCount:rawSegments.features.length}};
await mkdir('public/data',{recursive:true});
for(const [name,value] of Object.entries({network:data,territories,tracks,districts:boundaries.districts})) await writeFile(`public/data/${name}.json`,JSON.stringify(value));
console.log(`${stations.length} physical station complexes; ${territories.features.length} territories; ${tracks.features.length} real track segments; ${excluded.length} excluded unnamed records.`);
