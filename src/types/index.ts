import type {FeatureCollection, Polygon, MultiLineString, MultiPolygon} from 'geojson';
export type Status='LOCKED'|'PASSED'|'UNLOCKED';
export interface Station {id:string;name:string;aliases:string[];sourceIds:string[];coordinates:[number,number];lines:string[];municipality:string;municipalityCode:string;district:string|null;neighborhood:string|null;area:number}
export interface Network {stations:Station[];lines:{id:string;color:string}[];metadata:{retrievedAt:string;sourceDates:string[];radiusMeters:number}}
export interface Data {network:Network;territories:FeatureCollection<Polygon>;tracks:FeatureCollection<MultiLineString>;districts:FeatureCollection<Polygon|MultiPolygon>}
export interface Visit {status:Status;discoveredAt?:string}
export interface Save {version:1;stations:Record<string,Visit>;theme:'light'|'dark';language:'es'|'en'}
