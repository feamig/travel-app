import maplibregl,{type Map as MapLibreMap}from'maplibre-gl';
import{Protocol}from'pmtiles';
import{config}from'../config';

const protocol=new Protocol();
let registered=false;
function registerPmtiles(){if(!registered){maplibregl.addProtocol('pmtiles',protocol.tile);registered=true}}

const rasterFallbackStyle={
 version:8 as const,
 sources:{fallback:{type:'raster' as const,tiles:[config.map.fallbackRasterTiles],tileSize:256,attribution:'© OpenStreetMap contributors'}},
 layers:[{id:'fallback-raster',type:'raster' as const,source:'fallback'}]
};

export function createMap(container:HTMLDivElement,dark:boolean,offline=false):MapLibreMap{
 registerPmtiles();
 const map=new maplibregl.Map({
  container,
  style:offline?config.map.offlineStyle:(dark?config.map.darkStyle:config.map.lightStyle),
  center:config.map.initialCenter,
  zoom:config.map.initialZoom,
  attributionControl:false,
  maxPitch:65,
  renderWorldCopies:true,
  trackResize:true
 });
 map.addControl(new maplibregl.NavigationControl({showCompass:true,showZoom:false,visualizePitch:true}),'top-right');
 map.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors'}),'bottom-right');

 let fallbackTimer:ReturnType<typeof setTimeout>|undefined;
 let fallbackUsed=false;
 const activateFallback=()=>{
  if(fallbackUsed||offline)return;
  fallbackUsed=true;
  if(fallbackTimer)clearTimeout(fallbackTimer);
  console.warn('[Travel map] OpenFreeMap indisponível; ativando mapa raster alternativo.');
  map.setStyle(rasterFallbackStyle);
 };
 // If style/tile loading stalls or the vector source reports an error, keep the
 // map usable with the public OSM raster tiles instead of leaving a blank canvas.
 fallbackTimer=setTimeout(activateFallback,9000);
 map.on('idle',()=>{
  if(fallbackUsed)return;
  if(map.isSourceLoaded('openmaptiles')&&fallbackTimer){
   clearTimeout(fallbackTimer);
   fallbackTimer=undefined;
  }
 });
 map.on('error',event=>{
  console.error('[Travel map]',event.error||event);
  if(!fallbackUsed&&!offline&&event.sourceId==='openmaptiles'){
   if(fallbackTimer)clearTimeout(fallbackTimer);
   fallbackTimer=setTimeout(activateFallback,1200);
  }
 });
 map.on('load',()=>map.resize());
 return map;
}
export function setMapMode(map:MapLibreMap,offline:boolean){map.setStyle(offline?config.map.offlineStyle:config.map.onlineStyle)}
