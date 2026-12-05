// Explicit refresh only. The normal build uses the committed, audited snapshot.
import {writeFile, mkdir} from 'node:fs/promises';
import {sources, service} from './sources.mjs';
const get = async url => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${response.status}: ${url}`);
  const data = await response.json();
  if (data.error) throw new Error(JSON.stringify(data.error));
  return data;
};
await mkdir('data/raw', {recursive:true});
const snapshot = {};
for (const [name, url] of Object.entries(sources)) {
  if (name === 'stations' || name === 'segments') {
    const metadata = await get(`${url}?f=json`);
    const ids = await get(`${url}/query?where=1%3D1&returnIdsOnly=true&f=json`);
    const features = [];
    for (let i=0; i<ids.objectIds.length; i+=500) {
      const page = await get(`${url}/query?objectIds=${ids.objectIds.slice(i,i+500).join(',')}&outFields=*&outSR=25830&f=json`);
      if (page.exceededTransferLimit) throw new Error('Truncated response');
      features.push(...page.features);
    }
    if (features.length !== ids.objectIds.length) throw new Error('Incomplete download');
    snapshot[name] = {spatialReference:{wkid:25830},features:features.sort((a,b)=>a.attributes.OBJECTID-b.attributes.OBJECTID)};
    snapshot[`${name}-metadata`] = metadata;
  } else snapshot[name] = await get(url);
}
snapshot.service = await get(`${service}?f=json`);
snapshot.provenance = {retrievedAt:new Date().toISOString(), sources, licenses:{crtm:'https://www.crtm.es/licencia-de-uso', madrid:'https://datos.madrid.es/pages/condiciones-de-uso'}};
// Fetch everything successfully before touching the committed snapshot.
for (const [name,data] of Object.entries(snapshot)) await writeFile(`data/raw/${name}.json`, JSON.stringify(data));
console.log('Sources refreshed. Run data:prepare and check; review the diff before release.');
