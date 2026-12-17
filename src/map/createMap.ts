import maplibregl,{type Map as MapLibreMap}from'maplibre-gl';
import{config}from'../config';
import{addMapLayers}from'./layers';
import{applyMapTheme}from'./theme';

export function createMap(container:HTMLDivElement,dark:boolean):MapLibreMap{
 const map=new maplibregl.Map({
  container,
  style:dark?config.map.styleDark:config.map.styleLight,
  center:config.map.initialCenter,
  zoom:config.map.initialZoom,
  attributionControl:false,
  maxPitch:65,
  transformRequest:(url)=>({url})
 });
 map.addControl(new maplibregl.NavigationControl({showCompass:true,showZoom:false,visualizePitch:true}),'top-right');
 map.addControl(new maplibregl.AttributionControl({compact:true,customAttribution:'OpenFreeMap · © OpenMapTiles · © OpenStreetMap contributors'}),'bottom-right');
 map.on('error',(event)=>console.error('[Travel map] MapLibre error:',event.error||event));
 map.on('load',()=>{
  map.resize();
  addMapLayers(map);
  applyMapTheme(map,dark);
 });
 return map;
}
