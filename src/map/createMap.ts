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
  minzoom:11.5,
  filter:['!=',['get','hide_3d'],true],
  paint:{
   // Residential houses stay warm and subtle; larger public/commercial buildings
   // use cooler stone/concrete tones. Heights come from the real vector features.
   'fill-extrusion-color':[
    'match',['get','class'],
    'house','#D8C8AE',
    'residential','#D8C8AE',
    'apartments','#C9C6BE',
    'commercial','#BFC8D0',
    'industrial','#AEB8C1',
    'school','#D4C7A9',
    'hospital','#D5C5C3',
    'public','#C8C7C0',
    darkMapColor(map),
    '#D0CBC1'
   ],
   'fill-extrusion-height':[
    'interpolate',['linear'],['zoom'],
    11.5,2.2,
    12.5,['max',['match',['get','class'],'house',3.8,'residential',4.5,5],['coalesce',['get','render_height'],['get','height'],['match',['get','class'],'house',4.5,'residential',5.5,7]]],
    15,['max',['match',['get','class'],'house',4.2,'residential',5,5.5],['coalesce',['get','render_height'],['get','height'],['match',['get','class'],'house',5,'residential',6,8]]]
   ],
   'fill-extrusion-base':['coalesce',['get','render_min_height'],0],
   'fill-extrusion-opacity':0.98,
   'fill-extrusion-vertical-gradient':true
  }
 },firstSymbol);
}

function add3DGreenAreas(map:MapLibreMap){
 const style=map.getStyle();
 if(!style.sources?.openmaptiles)return;
 const hasLayer=(sourceLayer:string)=>style.layers?.some(layer=>(layer as { 'source-layer'?:string })['source-layer']===sourceLayer);
 const firstRoad=style.layers?.find(layer=>layer.id==='road-casing')?.id;
 const firstSymbol=style.layers?.find(layer=>layer.type==='symbol')?.id;
 const insertBefore=firstRoad||firstSymbol;
 // Keep raised vegetation below the road casing/road surface so roads remain crisp and visible.
 if(hasLayer('landcover')&&!map.getLayer('travel-3d-green-landcover')){
  map.addLayer({
   id:'travel-3d-green-landcover',type:'fill-extrusion',source:'openmaptiles','source-layer':'landcover',
   minzoom:12,
   filter:['in',['get','class'],['literal',['wood','scrub','grass']]],
   paint:{
    'fill-extrusion-color':['match',['get','class'],'wood','#477D58','scrub','#679568','grass','#82A879','#6E9A70'],
    'fill-extrusion-height':['interpolate',['linear'],['zoom'],12,0.25,15,0.8],
    'fill-extrusion-base':0,'fill-extrusion-opacity':0.88,'fill-extrusion-vertical-gradient':true
   }
  },insertBefore);
 }
 if(hasLayer('landuse')&&!map.getLayer('travel-3d-green-parks')){
  map.addLayer({
   id:'travel-3d-green-parks',type:'fill-extrusion',source:'openmaptiles','source-layer':'landuse',
   minzoom:12,
   filter:['in',['get','class'],['literal',['park','grass','cemetery']]],
   paint:{
    'fill-extrusion-color':['match',['get','class'],'park','#65966D','grass','#82A879','cemetery','#789B78','#719875'],
    'fill-extrusion-height':['interpolate',['linear'],['zoom'],12,0.2,15,0.65],
    'fill-extrusion-base':0,'fill-extrusion-opacity':0.82,'fill-extrusion-vertical-gradient':true
   }
  },insertBefore);
 }
 if(hasLayer('park')&&!map.getLayer('travel-3d-park-areas')){
  map.addLayer({
   id:'travel-3d-park-areas',type:'fill-extrusion',source:'openmaptiles','source-layer':'park',minzoom:11.5,
   paint:{'fill-extrusion-color':'#6F9D70','fill-extrusion-height':['interpolate',['linear'],['zoom'],12,0.18,16,0.6],'fill-extrusion-base':0,'fill-extrusion-opacity':0.9,'fill-extrusion-vertical-gradient':true}
  },insertBefore);
 }
}

function mixColor(a:string,b:string,t:number){
 const channel=(hex:string,index:number)=>parseInt(hex.slice(index,index+2),16);
 const values=[1,3,5].map(index=>Math.round(channel(a,index)+(channel(b,index)-channel(a,index))*t));
 return '#'+values.map(value=>value.toString(16).padStart(2,'0')).join('');
}

function animateWater(map:MapLibreMap){
 if(typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)return()=>{};
 let frame=0,lastUpdate=0;
 const tick=(now:number)=>{
  if(now-lastUpdate>700){
   const dark=darkMapColor(map)==='#687582';
   const phase=(Math.sin(now/26000)+1)/2;
   const fill=mixColor(dark?'#173F59':'#A9D7EE',dark?'#1B4961':'#B5DDF0',phase*0.32);
   const line=mixColor(dark?'#246184':'#91CBE8',dark?'#2A6A8A':'#9BD3EC',phase*0.28);
   if(map.getLayer('water'))map.setPaintProperty('water','fill-color',fill);
   if(map.getLayer('waterway'))map.setPaintProperty('waterway','line-color',line);
   lastUpdate=now;
  }
  frame=requestAnimationFrame(tick);
 };
 frame=requestAnimationFrame(tick);
 return()=>cancelAnimationFrame(frame);
}

function darkMapColor(map:MapLibreMap){
 const background=map.getLayer('background');
 if(!background)return '#D0CBC1';
 const color=map.getPaintProperty('background','background-color');
 return color==='#171F2A'?'#687582':'#D0CBC1';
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
  pitch:48,
  pitchWithRotate:true,
  renderWorldCopies:true,
  trackResize:true
 });
 // Required map credits remain available in a compact control, not as a large left-side text block.
 map.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'© OpenStreetMap contributors · © OpenMapTiles · OpenFreeMap'}),'bottom-right');
 let fallbackTimer:ReturnType<typeof setTimeout>|undefined;
 let fallbackUsed=false;
 const stopWaterAnimation=animateWater(map);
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
  try{add3DBuildings(map);add3DGreenAreas(map)}catch(error){console.warn('[Travel map] 3D buildings unavailable',error)}
 });
 map.on('load',()=>{map.resize();if(fallbackTimer){clearTimeout(fallbackTimer);fallbackTimer=undefined}});
 map.on('error',event=>console.warn('[Travel map]',event.error||event));
 const resizeObserver=new ResizeObserver(()=>map.resize());
 resizeObserver.observe(container);
 map.once('remove',()=>{resizeObserver.disconnect();stopWaterAnimation()});
 return map;
}
export function setMapMode(map:MapLibreMap,offline:boolean){map.setStyle(offline?config.map.offlineStyle:config.map.onlineStyle)}
