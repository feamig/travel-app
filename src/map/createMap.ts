import maplibregl,{type Map as MapLibreMap}from'maplibre-gl';
import{config}from'../config';

export const satelliteStyle={version:8 as const,sources:{satellite:{type:'raster' as const,tiles:['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'],tileSize:256,attribution:'Imagery © Esri, Maxar, Earthstar Geographics, and the GIS User Community'}},layers:[{id:'satellite-imagery',type:'raster' as const,source:'satellite'}]};

export function createMap(container:HTMLDivElement):MapLibreMap{
 const style=satelliteStyle;
 const map=new maplibregl.Map({
  container,
  style,
  center:config.map.initialCenter,
  // Enquadramento inicial do mapa.
  zoom:16.8,
  attributionControl:false,
  minZoom:2,
  maxZoom:20,
  maxPitch:0,
  pitch:0,
  bearing:0,
  pitchWithRotate:false,
  renderWorldCopies:true,
  trackResize:true
 });
 // Keep the imagery provider attribution visible in MapLibre's compact control.
 map.addControl(new maplibregl.AttributionControl({compact:true}),'bottom-right');
 map.on('load',()=>map.resize());
 map.on('error',event=>console.warn('[Travel map]',event.error||event));
 const resizeObserver=new ResizeObserver(()=>map.resize());
 resizeObserver.observe(container);
 map.once('remove',()=>{resizeObserver.disconnect()});
 return map;
}

