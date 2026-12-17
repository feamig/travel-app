import maplibregl,{type Map as MapLibreMap}from'maplibre-gl';
import{Protocol}from'pmtiles';
import{config}from'../config';

const protocol=new Protocol();
let registered=false;
function registerPmtiles(){if(!registered){maplibregl.addProtocol('pmtiles',protocol.tile);registered=true}}

/** Creates the map and registers PMTiles before any offline style is loaded. */
export function createMap(container:HTMLDivElement,_dark:boolean,offline=false):MapLibreMap{
 registerPmtiles();
 const map=new maplibregl.Map({
  container,
  style:offline?config.map.offlineStyle:config.map.onlineStyle,
  center:config.map.initialCenter,
  zoom:config.map.initialZoom,
  attributionControl:false,
  maxPitch:65
 });
 map.addControl(new maplibregl.NavigationControl({showCompass:true,showZoom:false,visualizePitch:true}),'top-right');
 map.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors'}),'bottom-right');
 map.on('error',event=>console.error('[Travel map]',event.error||event));
 map.on('load',()=>map.resize());
 return map;
}

/** Switches between the standard online basemap and a locally installed PMTiles style. */
export function setMapMode(map:MapLibreMap,offline:boolean){map.setStyle(offline?config.map.offlineStyle:config.map.onlineStyle)}
