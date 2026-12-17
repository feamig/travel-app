import maplibregl,{type Map as MapLibreMap}from'maplibre-gl';
import{Protocol}from'pmtiles';
import{config}from'../config';

const protocol=new Protocol();
let registered=false;
function registerPmtiles(){if(!registered){maplibregl.addProtocol('pmtiles',protocol.tile);registered=true}}

const osmFallbackStyle={
 version:8 as const,
 sources:{
  osm:{type:'raster' as const,tiles:[config.map.fallbackRasterTiles],tileSize:256,attribution:'© OpenStreetMap contributors'}
 },
 layers:[{id:'osm',type:'raster' as const,source:'osm'}]
};

function add3DBuildings(map:MapLibreMap){
 const style=map.getStyle();
 if(!style.sources?.openmaptiles||style.layers?.some(layer=>layer.id==='travel-3d-buildings'))return;
 const firstSymbol=style.layers?.find(layer=>layer.type==='symbol')?.id;
 map.addLayer({
  id:'travel-3d-buildings',
  type:'fill-extrusion',
  source:'openmaptiles',
  'source-layer':'building',
  minzoom:14.5,
  filter:['!=',['get','hide_3d'],true],
  paint:{
   'fill-extrusion-color':['interpolate',['linear'],['coalesce',['get','render_height'],['get','height'],8],0,'#d7dce2',80,'#aeb9c7'],
   'fill-extrusion-height':['interpolate',['linear'],['zoom'],14,0,15,['coalesce',['get','render_height'],['get','height'],8]],
   'fill-extrusion-base':['coalesce',['get','render_min_height'],0],
   'fill-extrusion-opacity':0.88
  }
 },firstSymbol);
}

export function createMap(container:HTMLDivElement,dark:boolean,offline=false):MapLibreMap{
 registerPmtiles();
 const style=offline?config.map.offlineStyle:(dark?config.map.darkStyle:config.map.lightStyle);
 const map=new maplibregl.Map({
  container,
  style,
  center:config.map.initialCenter,
  zoom:config.map.initialZoom,
  attributionControl:false,
  minZoom:2,
  maxZoom:20,
  maxPitch:70,
  pitch:38,
  pitchWithRotate:true,
  renderWorldCopies:true,
  trackResize:true
 });
 // Required map credits remain available in a compact control, not as a large left-side text block.
 map.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'© OpenStreetMap contributors · © OpenMapTiles · OpenFreeMap'}),'bottom-right');
 let fallbackTimer:ReturnType<typeof setTimeout>|undefined;
 let fallbackUsed=false;
 const activateFallback=()=>{
  if(fallbackUsed||offline)return;
  fallbackUsed=true;
  if(fallbackTimer)clearTimeout(fallbackTimer);
  console.warn('[Travel map] Vector tiles unavailable; activating OpenStreetMap fallback.');
  map.setStyle(osmFallbackStyle);
 };
 if(!offline)fallbackTimer=setTimeout(activateFallback,10000);
 map.on('style.load',()=>{
  if(fallbackUsed||offline)return;
  try{add3DBuildings(map)}catch(error){console.warn('[Travel map] 3D buildings unavailable',error)}
 });
 map.on('load',()=>{map.resize();if(fallbackTimer){clearTimeout(fallbackTimer);fallbackTimer=undefined}});
 map.on('error',event=>console.warn('[Travel map]',event.error||event));
 const resizeObserver=new ResizeObserver(()=>map.resize());
 resizeObserver.observe(container);
 map.once('remove',()=>resizeObserver.disconnect());
 return map;
}
export function setMapMode(map:MapLibreMap,offline:boolean){map.setStyle(offline?config.map.offlineStyle:config.map.onlineStyle)}
