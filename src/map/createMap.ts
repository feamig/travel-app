import maplibregl,{type Map as MapLibreMap}from'maplibre-gl';
import{Protocol}from'pmtiles';
import{config}from'../config';

const protocol=new Protocol();
let registered=false;
function registerPmtiles(){if(!registered){maplibregl.addProtocol('pmtiles',protocol.tile);registered=true}}

// Free public raster basemap (no API key). CARTO Voyager provides roads,
// labels, parks and water immediately, so the map is visible behind the UI.
const cartoStyle={
 version:8 as const,
 sources:{
  basemap:{type:'raster' as const,tiles:['https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png'],tileSize:256,attribution:'© OpenStreetMap contributors © CARTO'}
 },
 layers:[{id:'basemap',type:'raster' as const,source:'basemap'}]
};
const osmFallbackStyle={
 version:8 as const,
 sources:{
  osm:{type:'raster' as const,tiles:[config.map.fallbackRasterTiles],tileSize:256,attribution:'© OpenStreetMap contributors'}
 },
 layers:[{id:'osm',type:'raster' as const,source:'osm'}]
};

export function createMap(container:HTMLDivElement,dark:boolean,offline=false):MapLibreMap{
 registerPmtiles();
 const map=new maplibregl.Map({
  container,
  style:offline?config.map.offlineStyle:cartoStyle,
  center:config.map.initialCenter,
  zoom:config.map.initialZoom,
  attributionControl:false,\n  minZoom:2,\n  maxZoom:20,
  maxPitch:65,
  renderWorldCopies:true,
  trackResize:true
 });
 map.addControl(new maplibregl.NavigationControl({showCompass:true,showZoom:false,visualizePitch:true}),'top-right');
 map.addControl(new maplibregl.AttributionControl({compact:false,customAttribution:'© OpenStreetMap contributors · © CARTO'}),'bottom-left');

 let fallbackTimer:ReturnType<typeof setTimeout>|undefined;
 let fallbackUsed=false;
 const activateFallback=()=>{
  if(fallbackUsed||offline)return;
  fallbackUsed=true;
  if(fallbackTimer)clearTimeout(fallbackTimer);
  console.warn('[Travel map] CARTO indisponível; ativando OpenStreetMap.');
  map.setStyle(osmFallbackStyle);
 };
 if(!offline)fallbackTimer=setTimeout(activateFallback,8000);
 map.on('load',()=>{
  map.resize();
  if(fallbackTimer){clearTimeout(fallbackTimer);fallbackTimer=undefined}
 });
 map.on('error',event=>console.warn('[Travel map]',event.error||event));
 const resizeObserver=new ResizeObserver(()=>map.resize());
 resizeObserver.observe(container);
 map.once('remove',()=>resizeObserver.disconnect());
 return map;
}
export function setMapMode(map:MapLibreMap,offline:boolean){map.setStyle(offline?config.map.offlineStyle:config.map.onlineStyle)}
