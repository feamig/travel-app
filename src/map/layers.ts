import type{Map as MapLibreMap,LayerSpecification}from'maplibre-gl';

/**
 * Adds the Travel color treatment below the style's symbol layers.
 * Never append a background layer above the basemap: doing so paints over
 * every road, polygon and label and makes the map look completely blank.
 */
export function addMapLayers(map:MapLibreMap){
 const source='openmaptiles';
 if(!map.getSource(source)) {
  console.warn('[Travel map] OpenMapTiles source missing from style.');
  return;
 }
 const styleLayers=map.getStyle().layers||[];
 const firstSymbol=styleLayers.find(layer=>layer.type==='symbol')?.id;
 const add=(layer:LayerSpecification)=>{
  if(!map.getLayer(layer.id)) map.addLayer(layer,firstSymbol);
 };
 if(map.getLayer('background')) map.setPaintProperty('background','background-color','#EDEBE6');
 add({id:'vegetation',type:'fill',source,'source-layer':'landcover',filter:['match',['get','class'],['wood','grass','park','scrub'],true,false],paint:{'fill-color':'#CFE5BD','fill-opacity':.55}});
 add({id:'sand-coast',type:'fill',source,'source-layer':'landcover',filter:['==',['get','class'],'sand'],paint:{'fill-color':'#F3E3B5','fill-opacity':.8}});
 add({id:'water-base-travel',type:'fill',source,'source-layer':'water',paint:{'fill-color':'#5BB8F0'}});
 add({id:'water-edge-glow',type:'line',source,'source-layer':'waterway',paint:{'line-color':'#B9E6FF','line-width':5,'line-blur':4,'line-opacity':.35}});
 add({id:'buildings-travel',type:'fill',source,'source-layer':'building',minzoom:13,paint:{'fill-color':'#E5E1D9','fill-opacity':.45,'fill-outline-color':'#DAD5CC'}});
 add({id:'roads-casing-travel',type:'line',source,'source-layer':'transportation',filter:['match',['get','class'],['motorway','trunk','primary','secondary','tertiary','minor','service'],true,false],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#DAD5CC','line-width':['interpolate',['linear'],['zoom'],5,1,13,4,18,10]}});
 add({id:'roads-inner-travel',type:'line',source,'source-layer':'transportation',filter:['match',['get','class'],['motorway','trunk','primary','secondary','tertiary','minor','service'],true,false],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#fff','line-width':['interpolate',['linear'],['zoom'],5,.5,13,2.5,18,7]}});
}