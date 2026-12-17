import maplibregl,{type Map as MapLibreMap,type GeoJSONSource}from'maplibre-gl';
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

const light={land:'#F3F2EE',green:'#CDE6AE',water:'#9CCBEF',asphalt:'#8E9495',side:'#FFFFFF',mark:'#F4F4F0',cycle:'#C79089',walls:['#E9E3D8','#DDD6CB','#C98F76','#E6D3BC','#D8D5D0','#B9796A'],roof:'#6E6C71',leaf:'#B4D3A0',leafTop:'#C6E0B2',trunk:'#A8957D',halo:'#FFFFFF',text:'#55595E',sky:'#A9C7EE',horizon:'#E4EDF8'};
const night:typeof light={land:'#23262B',green:'#26402F',water:'#1D3B55',asphalt:'#474C52',side:'#30343A',mark:'#A7ABAE',cycle:'#6E4A47',walls:['#4A4B50','#43444A','#5C453E','#514A42','#3F4248','#54403B'],roof:'#2C2D32',leaf:'#3F6248',leafTop:'#4B7354',trunk:'#4A4036',halo:'#1C1E22',text:'#E4E6EA',sky:'#0F1B30',horizon:'#2A3A55'};

const MAIN=['motorway','trunk','primary','secondary','tertiary','minor'];
const inClass=(list:string[]):any=>['match',['get','class'],list,true,false];
// Largura em pixels que cresce como uma rua real (dobra a cada nível de zoom).
const roadWidth=(extra=0):any=>{
 const at=(f:number):any=>['+',['*',f,['match',['get','class'],['motorway','trunk'],60,'primary',52,['secondary','tertiary'],44,'minor',30,14]],extra*f];
 return['interpolate',['exponential',2],['zoom'],12,at(1/32),18,at(1),20,at(4)];
};

// Ícones desenhados em canvas: pinos redondos, setas de mão única.
const PINS:Record<string,[string,string]>={
 food:['#F28C28','M7 3v7a2 2 0 0 0 4 0V3M9 12v9M17 3c-3 2-3 9 0 10v8'],
 museum:['#D9579E','M3 9l9-5 9 5zM5 20h14M7 11v6M12 11v6M17 11v6'],
 park:['#4DAE50','M12 3v18M4 8l16 8M4 16l16-8'],
 transit:['#2F6FDB','M7 4h10v12H7zM7 10h10M9 16l-2 4M15 16l2 4'],
 parking:['#2F6FDB','M9 19V5h4a4 4 0 0 1 0 8H9'],
 shop:['#E5A62B','M6 8h12l-1 12H7zM9 8a3 3 0 0 1 6 0'],
 other:['#848A96','M12 11v2']
};
function addImages(map:MapLibreMap){
 const draw=(id:string,paint:(c:CanvasRenderingContext2D)=>void)=>{
  if(map.hasImage(id))return;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const c=canvas.getContext('2d');if(!c)return;
  c.lineCap='round';c.lineJoin='round';paint(c);
  map.addImage(id,c.getImageData(0,0,64,64),{pixelRatio:2});
 };
 Object.entries(PINS).forEach(([name,[color,path]])=>draw('pin-'+name,c=>{
  c.beginPath();c.arc(32,32,29,0,Math.PI*2);c.fillStyle='#fff';c.fill();
  c.beginPath();c.arc(32,32,25,0,Math.PI*2);c.fillStyle=color;c.fill();
  c.translate(14,14);c.scale(1.5,1.5);c.strokeStyle='#fff';c.lineWidth=2.4;c.stroke(new Path2D(path));
 }));
 draw('road-arrow',c=>{c.strokeStyle='#E8EAEA';c.lineWidth=5;c.stroke(new Path2D('M10 32h42M40 21l13 11-13 11'))});
}

function applyStreetStyle(map:MapLibreMap,dark:boolean){
 if(!map.getSource('openmaptiles'))return;
 const p=dark?night:light;
 addImages(map);
 // Remove as camadas planas do estilo base que serão substituídas.
 ['building','road-casing','road-inner','place-label'].forEach(id=>{if(map.getLayer(id))map.setLayoutProperty(id,'visibility','none')});
 const paint=(id:string,prop:string,value:string)=>{if(map.getLayer(id))map.setPaintProperty(id,prop as never,value)};
 paint('background','background-color',p.land);
 ['landcover-grass','landcover-wood','landuse-park'].forEach(id=>paint(id,'fill-color',p.green));
 paint('landuse','fill-color',p.land);paint('water','fill-color',p.water);paint('waterway','line-color',p.water);

 const add=(layer:any)=>{if(!map.getLayer(layer.id))map.addLayer({source:'openmaptiles',...layer})};
 const line=(id:string,filter:any,paintProps:any,minzoom=12,cap='round')=>add({id,type:'line','source-layer':'transportation',minzoom,filter,layout:{'line-cap':cap,'line-join':'round'},paint:paintProps});
 const roads=inClass([...MAIN,'service']);
 line('st-sidewalk',roads,{'line-color':p.side,'line-width':roadWidth(14)});
 line('st-road',roads,{'line-color':p.asphalt,'line-width':roadWidth()});
 line('st-cycle',['==',['get','subclass'],'cycleway'],{'line-color':p.cycle,'line-width':['interpolate',['exponential',2],['zoom'],14,1,18,9]},14);
 line('st-edge',inClass(MAIN),{'line-color':p.mark,'line-gap-width':['interpolate',['exponential',2],['zoom'],15,2,18,20,20,80],'line-width':1,'line-dasharray':[6,5],'line-opacity':.7},16,'butt');
 line('st-lane',inClass(MAIN),{'line-color':p.mark,'line-width':1.5,'line-dasharray':[10,8]},15,'butt');
 line('st-rail',inClass(['rail','transit']),{'line-color':'#B5B8B8','line-width':['interpolate',['linear'],['zoom'],13,1,18,4]},13);
 add({id:'st-arrows',type:'symbol','source-layer':'transportation',minzoom:16,filter:['all',inClass(MAIN),['match',['get','oneway'],[1,-1],true,false]],layout:{'symbol-placement':'line','symbol-spacing':140,'icon-image':'road-arrow','icon-rotate':['match',['get','oneway'],-1,180,0],'icon-rotation-alignment':'map','icon-pitch-alignment':'map'}});
 add({id:'st-street-names',type:'symbol','source-layer':'transportation_name',minzoom:14,layout:{'symbol-placement':'line','text-field':['coalesce',['get','name:pt'],['get','name']],'text-font':['Noto Sans Bold'],'text-transform':'uppercase','text-size':['interpolate',['linear'],['zoom'],14,10,19,18],'text-pitch-alignment':'map','text-letter-spacing':.04},paint:{'text-color':'#fff','text-halo-color':'#6A6F72','text-halo-width':1.4}});

 // Prédios: paredes em tons de tijolo/creme (variando por edifício) + telhado.
 const height:any=['max',4,['coalesce',['get','render_height'],7]];
 const building={type:'fill-extrusion','source-layer':'building',minzoom:13.5,filter:['!=',['get','hide_3d'],true]};
 const wall:any=['match',['%',['to-number',['id'],0],6],0,p.walls[0],1,p.walls[1],2,p.walls[2],3,p.walls[3],4,p.walls[4],p.walls[5]];
 add({id:'st-walls',...building,paint:{'fill-extrusion-color':wall,'fill-extrusion-height':height,'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-vertical-gradient':true}});
 add({id:'st-roofs',...building,minzoom:15,paint:{'fill-extrusion-color':['case',['==',['%',['to-number',['id'],0],3],0],p.roof,p.walls[1]],'fill-extrusion-base':height,'fill-extrusion-height':['+',height,1]}});

 // Árvores 3D (dados preenchidos em plantTrees).
 if(!map.getSource('st-trees'))map.addSource('st-trees',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
 add({id:'st-trees',source:'st-trees',type:'fill-extrusion',minzoom:15.5,paint:{'fill-extrusion-color':['match',['get','part'],'trunk',p.trunk,'top',p.leafTop,p.leaf],'fill-extrusion-base':['get','base'],'fill-extrusion-height':['get','top']}});

 const kind:any=['match',['get','class'],['restaurant','fast_food','cafe','bar','beer'],'food',['museum','art_gallery','attraction'],'museum',['park','garden'],'park',['bus','railway'],'transit','parking','parking',['shop','grocery','clothing_store'],'shop','other'];
 const color:any=['match',kind,...Object.entries(PINS).slice(0,-1).flatMap(([k,v])=>[k,v[0]]),dark?p.text:p.text];
 const label={'text-font':['Noto Sans Bold'],'text-size':13,'text-max-width':9};
 add({id:'st-poi',type:'symbol','source-layer':'poi',minzoom:15,layout:{...label,'icon-image':['concat','pin-',kind],'text-field':['coalesce',['get','name:pt'],['get','name']],'text-variable-anchor':['right','left'],'text-radial-offset':1.4,'text-justify':'auto','text-optional':true,'symbol-sort-key':['get','rank']},paint:{'text-color':color,'text-halo-color':p.halo,'text-halo-width':2}});
 add({id:'st-places',type:'symbol','source-layer':'place',maxzoom:15,layout:{...label,'text-field':['coalesce',['get','name:pt'],['get','name']]},paint:{'text-color':p.text,'text-halo-color':p.halo,'text-halo-width':2}});

 map.setSky({'sky-color':p.sky,'horizon-color':p.horizon,'fog-color':p.land,'sky-horizon-blend':.6,'horizon-fog-blend':.7,'fog-ground-blend':.85});
 map.setLight({anchor:'viewport',position:[1.3,210,35],intensity:dark?.2:.3,color:'#FFF6EA'});
}

/** Textura de ondas que se repete sem emendas; "phase" move as cristas. */
function waveImage(phase:number){
 const size=128,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const bend=y+5*Math.sin(x/64*Math.PI*2+phase);
  const crest=Math.max(0,Math.sin(bend/32*Math.PI*2-phase))**8;
  // Trechos mais fortes e mais fracos, para as ondas não parecerem listras.
  const patch=.55+.45*Math.sin((x+y)/128*Math.PI*2+phase);
  data.set([255,255,255,Math.round(crest*patch*150)],(y*size+x)*4);
 }
 return{width:size,height:size,data};
}
function addWaves(map:MapLibreMap){
 if(!map.getSource('openmaptiles'))return;
 if(!map.hasImage('water-waves'))map.addImage('water-waves',waveImage(0),{pixelRatio:1});
 const layers=map.getStyle().layers,above=layers[layers.findIndex(l=>l.id==='water')+1]?.id;
 if(!map.getLayer('st-water-waves'))map.addLayer({id:'st-water-waves',type:'fill',source:'openmaptiles','source-layer':'water',paint:{'fill-pattern':'water-waves'}},above);
}
function animateWaves(map:MapLibreMap){
 if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return()=>{};
 let phase=0;
 // Cerca de 10 quadros por segundo, um ciclo a cada 4 s: movimento moderado e leve.
 const timer=window.setInterval(()=>{
  if(document.hidden||!map.hasImage('water-waves'))return;
  phase=(phase+Math.PI/20)%(Math.PI*2);
  map.updateImage('water-waves',waveImage(phase));
 },100);
 return()=>window.clearInterval(timer);
}

type XY=[number,number];
/** Planta árvores ao longo das ruas e dentro das áreas verdes visíveis. */
function plantTrees(map:MapLibreMap){
 const source=map.getSource('st-trees') as GeoJSONSource|undefined;
 if(!source||map.getZoom()<15.5)return;
 const c=map.getCenter(),kx=111320*Math.cos(c.lat*Math.PI/180),ky=110540;
 const toM=([x,y]:number[]):XY=>[(x-c.lng)*kx,(y-c.lat)*ky];
 const toLL=(x:number,y:number):XY=>[c.lng+x/kx,c.lat+y/ky];
 const query=(sourceLayer:string)=>map.querySourceFeatures('openmaptiles',{sourceLayer});
 const rings=(g:any):XY[][]=>(g.type==='Polygon'?[g.coordinates[0]]:g.type==='MultiPolygon'?g.coordinates.map((x:any)=>x[0]):[]).map((r:number[][])=>r.map(toM));
 const boxed=(pts:XY[])=>({pts,x0:Math.min(...pts.map(q=>q[0])),x1:Math.max(...pts.map(q=>q[0])),y0:Math.min(...pts.map(q=>q[1])),y1:Math.max(...pts.map(q=>q[1]))});
 const inside=(x:number,y:number,s:ReturnType<typeof boxed>)=>{
  if(x<s.x0||x>s.x1||y<s.y0||y>s.y1)return false;
  let hit=false;
  for(let i=0,j=s.pts.length-1;i<s.pts.length;j=i++){
   const[ax,ay]=s.pts[i],[bx,by]=s.pts[j];
   if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)hit=!hit;
  }
  return hit;
 };
 // Água: polígonos (com ilhas) e cursos d'água desenhados como linha.
 const water=query('water').flatMap(f=>{
  const g=f.geometry as any,polys=g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
  return polys.map((poly:number[][][])=>poly.map(r=>boxed(r.map(toM))));
 });
 const streams=query('waterway').flatMap(f=>{
  const g=f.geometry as any,lines=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];
  return lines.map((l:number[][])=>l.map(toM));
 });
 // Testa o centro e as bordas da copa, para ela não avançar sobre a água.
 const inWater=(x:number,y:number)=>[[0,0],[4,0],[-4,0],[0,4],[0,-4]].some(([ox,oy])=>water.some((rs:ReturnType<typeof boxed>[])=>rs.filter(r=>inside(x+ox,y+oy,r)).length%2===1))
  ||streams.some((pts:XY[])=>pts.some((b,i)=>{
   if(!i)return false;
   const a=pts[i-1],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
   return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<7;
  }));
 const buildings=query('building').flatMap(f=>rings(f.geometry)).map(boxed);
 const roads=query('transportation').filter(f=>[...MAIN,'service'].includes(f.properties.class)).flatMap(f=>{
  const g=f.geometry as any,lines=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];
  const half=f.properties.class==='service'?3:f.properties.class==='minor'?5:8;
  return lines.map((l:number[][])=>({pts:l.map(toM),half,tree:f.properties.class!=='service'&&!f.properties.brunnel}));
 });
 const onRoad=(x:number,y:number)=>roads.some(r=>r.pts.some((b:XY,i:number)=>{
  if(!i)return false;
  const a=r.pts[i-1],dx=b[0]-a[0],dy=b[1]-a[1];
  const t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy)<r.half+1;
 }));
 const features:any[]=[],used=new Set<string>();
 const circle=(x:number,y:number,radius:number,base:number,top:number,part:string)=>features.push({type:'Feature',properties:{base,top,part},geometry:{type:'Polygon',coordinates:[Array.from({length:11},(_,i)=>toLL(x+radius*Math.cos(i*Math.PI/5),y+radius*Math.sin(i*Math.PI/5)))]}});
 const tree=(x:number,y:number)=>{
  const key=`${Math.round(x/7)},${Math.round(y/7)}`;
  if(used.size>=900||Math.hypot(x,y)>450||used.has(key)||buildings.some(b=>inside(x,y,b))||onRoad(x,y)||inWater(x,y))return;
  used.add(key);
  circle(x,y,.35,0,3,'trunk');
  // Discos empilhados formam uma copa arredondada.
  ([[1.6,2.6,3.4],[2.4,3.4,4.4],[2.7,4.4,5.8],[2.3,5.8,6.8],[1.4,6.8,7.5]] as number[][]).forEach(([r,b,t],i)=>circle(x,y,r,b,t,i>2?'top':'leaf'));
 };
 roads.filter(r=>r.tree).forEach(r=>r.pts.slice(1).forEach((b:XY,i:number)=>{
  const a=r.pts[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(let d=8;d<len;d+=16){
   const x=a[0]+(b[0]-a[0])*d/len,y=a[1]+(b[1]-a[1])*d/len,nx=-(b[1]-a[1])/len,ny=(b[0]-a[0])/len,o=r.half+3;
   tree(x+nx*o,y+ny*o);tree(x-nx*o,y-ny*o);
  }
 }));
 query('landcover').filter(f=>['grass','wood'].includes(f.properties.class)).flatMap(f=>rings(f.geometry)).map(boxed).forEach(area=>{
  for(let x=Math.ceil(Math.max(area.x0,-450)/14)*14;x<Math.min(area.x1,450);x+=14)
   for(let y=Math.ceil(Math.max(area.y0,-450)/14)*14;y<Math.min(area.y1,450);y+=14){
    const jx=x+Math.sin(x*12.9+y)*4,jy=y+Math.cos(y*7.3+x)*4;
    if(inside(jx,jy,area))tree(jx,jy);
   }
 });
 source.setData({type:'FeatureCollection',features});
}

export function createMap(container:HTMLDivElement,dark:boolean,offline=false):MapLibreMap{
 registerPmtiles();
 const style=offline?config.map.offlineStyle:(dark?config.map.darkStyle:config.map.lightStyle);
 const map=new maplibregl.Map({
  container,
  style,
  center:config.map.initialCenter,
  // O visual 3D aparece a partir do nível de rua.
  zoom:16.8,
  attributionControl:false,
  minZoom:2,
  maxZoom:20,
  maxPitch:75,
  pitch:62,
  bearing:-20,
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
  try{addWaves(map);applyStreetStyle(map,(document.documentElement.dataset.theme??(dark?'dark':'light'))==='dark')}catch(error){console.warn('[Travel map] 3D style unavailable',error)}
 });
 map.on('load',()=>{map.resize();if(fallbackTimer){clearTimeout(fallbackTimer);fallbackTimer=undefined}});
 // Replanta as árvores só quando a área visível muda.
 let planted='';
 map.on('style.load',()=>{planted=''});
 map.on('idle',()=>{
  const c=map.getCenter(),key=`${c.lng.toFixed(3)},${c.lat.toFixed(3)},${map.getZoom()>=15.5}`;
  if(key!==planted&&map.getSource('st-trees')){planted=key;plantTrees(map)}
 });
 const stopWaves=animateWaves(map);
 map.on('error',event=>console.warn('[Travel map]',event.error||event));
 const resizeObserver=new ResizeObserver(()=>map.resize());
 resizeObserver.observe(container);
 map.once('remove',()=>{resizeObserver.disconnect();stopWaves()});
 return map;
}
export function setMapMode(map:MapLibreMap,offline:boolean){map.setStyle(offline?config.map.offlineStyle:config.map.onlineStyle)}
