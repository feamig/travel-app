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
 const flat:any=['!=',['get','brunnel'],'bridge'];
 const roads:any=['all',inClass([...MAIN,'service']),flat];
 line('st-sidewalk',roads,{'line-color':p.side,'line-width':roadWidth(14)});
 line('st-road',roads,{'line-color':p.asphalt,'line-width':roadWidth()});
 // De longe, antes do 3D aparecer, as pontes continuam visíveis no plano.
 add({id:'st-bridge-far',type:'line','source-layer':'transportation',maxzoom:14,filter:['all',inClass([...MAIN,'service']),['==',['get','brunnel'],'bridge']],paint:{'line-color':p.asphalt,'line-width':roadWidth()}});
 line('st-cycle',['==',['get','subclass'],'cycleway'],{'line-color':p.cycle,'line-width':['interpolate',['exponential',2],['zoom'],14,1,18,9]},14);
 line('st-edge',['all',inClass(MAIN),flat],{'line-color':p.mark,'line-gap-width':['interpolate',['exponential',2],['zoom'],15,2,18,20,20,80],'line-width':1,'line-dasharray':[6,5],'line-opacity':.7},16,'butt');
 line('st-lane',['all',inClass(MAIN),flat],{'line-color':p.mark,'line-width':1.5,'line-dasharray':[10,8]},15,'butt');
 line('st-rail',inClass(['rail','transit']),{'line-color':'#B5B8B8','line-width':['interpolate',['linear'],['zoom'],13,1,18,4]},13);
 add({id:'st-arrows',type:'symbol','source-layer':'transportation',minzoom:16,filter:['all',inClass(MAIN),flat,['match',['get','oneway'],[1,-1],true,false]],layout:{'symbol-placement':'line','symbol-spacing':140,'icon-image':'road-arrow','icon-rotate':['match',['get','oneway'],-1,180,0],'icon-rotation-alignment':'map','icon-pitch-alignment':'map'}});
 add({id:'st-street-names',type:'symbol','source-layer':'transportation_name',minzoom:14,layout:{'symbol-placement':'line','text-field':['coalesce',['get','name:pt'],['get','name']],'text-font':['Noto Sans Bold'],'text-transform':'uppercase','text-size':['interpolate',['linear'],['zoom'],14,10,19,18],'text-pitch-alignment':'map','text-letter-spacing':.04},paint:{'text-color':'#fff','text-halo-color':'#6A6F72','text-halo-width':1.4}});

 // Prédios: paredes em tons de tijolo/creme (variando por edifício) + telhado.
 const height:any=['max',4,['coalesce',['get','render_height'],7]];
 const building={type:'fill-extrusion','source-layer':'building',minzoom:13.5,filter:['!=',['get','hide_3d'],true]};
 const wall:any=['match',['%',['to-number',['id'],0],6],0,p.walls[0],1,p.walls[1],2,p.walls[2],3,p.walls[3],4,p.walls[4],p.walls[5]];
 add({id:'st-walls',...building,paint:{'fill-extrusion-color':wall,'fill-extrusion-height':height,'fill-extrusion-base':['coalesce',['get','render_min_height'],0],'fill-extrusion-vertical-gradient':true}});
 add({id:'st-roofs',...building,minzoom:15,paint:{'fill-extrusion-color':['case',['==',['%',['to-number',['id'],0],3],0],p.roof,p.walls[1]],'fill-extrusion-base':height,'fill-extrusion-height':['+',height,1]}});

 // Pontes, viadutos e rodovias em 3D (dados preenchidos em buildRoads3D).
 if(!map.getSource('st-3d'))map.addSource('st-3d',{type:'geojson',data:{type:'FeatureCollection',features:[]}});
 add({id:'st-3d',source:'st-3d',type:'fill-extrusion',minzoom:14,paint:{'fill-extrusion-color':['match',['get','part'],'deck',p.asphalt,'mark',p.mark,'rail',p.side,p.walls[4]],'fill-extrusion-base':['get','base'],'fill-extrusion-height':['get','top']}});

 const kind:any=['match',['get','class'],['restaurant','fast_food','cafe','bar','beer'],'food',['museum','art_gallery','attraction'],'museum',['park','garden'],'park',['bus','railway'],'transit','parking','parking',['shop','grocery','clothing_store'],'shop','other'];
 const color:any=['match',kind,...Object.entries(PINS).slice(0,-1).flatMap(([k,v])=>[k,v[0]]),dark?p.text:p.text];
 const label={'text-font':['Noto Sans Bold'],'text-size':13,'text-max-width':9};
 add({id:'st-poi',type:'symbol','source-layer':'poi',minzoom:15,layout:{...label,'icon-image':['concat','pin-',kind],'text-field':['coalesce',['get','name:pt'],['get','name']],'text-variable-anchor':['right','left'],'text-radial-offset':1.4,'text-justify':'auto','text-optional':true,'symbol-sort-key':['get','rank']},paint:{'text-color':color,'text-halo-color':p.halo,'text-halo-width':2}});
 add({id:'st-places',type:'symbol','source-layer':'place',maxzoom:15,layout:{...label,'text-field':['coalesce',['get','name:pt'],['get','name']]},paint:{'text-color':p.text,'text-halo-color':p.halo,'text-halo-width':2}});

 map.setSky({'sky-color':p.sky,'horizon-color':p.horizon,'fog-color':p.land,'sky-horizon-blend':.6,'horizon-fog-blend':.7,'fog-ground-blend':.85});
 map.setLight({anchor:'viewport',position:[1.3,210,35],intensity:dark?.2:.3,color:'#FFF6EA'});
}

type XY=[number,number];
/**
 * Ergue pontes e viadutos (com rampas, pilares e guarda-corpos) e dá volume às rodovias.
 * O traçado vem do OpenStreetMap; as alturas são estimadas pelo nível ("layer") da via.
 */
function buildRoads3D(map:MapLibreMap){
 const source=map.getSource('st-3d') as GeoJSONSource|undefined;
 if(!source||map.getZoom()<14)return;
 const c=map.getCenter(),kx=111320*Math.cos(c.lat*Math.PI/180),ky=110540;
 const toM=([x,y]:number[]):XY=>[(x-c.lng)*kx,(y-c.lat)*ky];
 const toLL=(x:number,y:number):XY=>[c.lng+x/kx,c.lat+y/ky];
 const node=([x,y]:XY)=>`${Math.round(x/2)},${Math.round(y/2)}`;
 const roads=map.querySourceFeatures('openmaptiles',{sourceLayer:'transportation'})
  .filter(f=>[...MAIN,'service'].includes(f.properties.class)&&f.properties.brunnel!=='tunnel')
  .flatMap(f=>{
   const g=f.geometry as any,lines:number[][][]=g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[];
   return lines.map(l=>({pts:l.map(toM),p:f.properties}));
  });
 // Pontos onde uma ponte encontra o chão: ali começa a rampa.
 const ground=new Set(roads.filter(r=>r.p.brunnel!=='bridge').flatMap(r=>r.pts.map(node)));
 const features:any[]=[],done=new Set<string>();
 // Retângulo ao longo do trecho a→b, deslocado "off" metros do eixo.
 const slab=(a:XY,b:XY,off:number,width:number,base:number,top:number,part:string)=>{
  const len=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/len,ny=(b[0]-a[0])/len;
  const at=(q:XY,d:number)=>toLL(q[0]+nx*d,q[1]+ny*d);
  const l=off+width/2,r=off-width/2;
  features.push({type:'Feature',properties:{base,top,part},geometry:{type:'Polygon',coordinates:[[at(a,l),at(b,l),at(b,r),at(a,r),at(a,l)]]}});
 };
 for(const road of roads){
  const{pts,p}=road,bridge=p.brunnel==='bridge',highway=p.class==='motorway'||p.class==='trunk';
  if(!bridge&&!highway)continue;
  const width=p.ramp?8:highway?16:p.class==='primary'?14:p.class==='secondary'||p.class==='tertiary'?12:p.class==='minor'?8:5;
  const level=bridge?6*Math.max(1,Number(p.layer)||1):.4;
  const feet=bridge?pts.filter(q=>ground.has(node(q))):[];
  let walked=0;
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.ceil(len/6);
   for(let k=0;k<n&&features.length<12000;k++){
    const lerp=(t:number):XY=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    const from=lerp(k/n),to=lerp((k+1)/n),mid=lerp((k+.5)/n);
    walked+=len/n;
    // Os blocos do mapa se sobrepõem; cada trecho é desenhado uma vez só.
    const key=`${node(mid)},${bridge}`;
    if(Math.hypot(...mid)>1200||done.has(key))continue;
    done.add(key);
    const climb=feet.length?Math.min(1,Math.min(...feet.map(q=>Math.hypot(q[0]-mid[0],q[1]-mid[1])))/60):1;
    const h=Math.max(.4,level*climb);
    slab(from,to,0,width,Math.max(0,h-1.2),h,'deck');
    for(const side of[-1,1]){
     const edge=side*(width/2-.3),x=mid[0]-(to[1]-from[1])/(len/n)*edge,y=mid[1]+(to[0]-from[0])/(len/n)*edge;
     // Sem mureta onde outra via ao nível do chão entra na rodovia.
     const junction=!bridge&&roads.some(o=>o!==road&&o.p.brunnel!=='bridge'&&o.pts.some((v,j)=>{
      if(!j)return false;
      const u=o.pts[j-1],dx=v[0]-u[0],dy=v[1]-u[1],t=Math.max(0,Math.min(1,((x-u[0])*dx+(y-u[1])*dy)/(dx*dx+dy*dy||1)));
      return Math.hypot(x-u[0]-t*dx,y-u[1]-t*dy)<3;
     }));
     if(!junction)slab(from,to,edge,.6,h,h+1.1,'rail');
    }
    if(walked%12<6)slab(from,to,0,.3,h,h+.08,'mark');
    if(bridge&&h>3&&walked%30<len/n)slab(mid,lerp((k+.5)/n+1.8/len),0,Math.min(width*.5,5),0,h-1.2,'pillar');
   }
  }
 }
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
  try{applyStreetStyle(map,(document.documentElement.dataset.theme??(dark?'dark':'light'))==='dark')}catch(error){console.warn('[Travel map] 3D style unavailable',error)}
 });
 map.on('load',()=>{map.resize();if(fallbackTimer){clearTimeout(fallbackTimer);fallbackTimer=undefined}});
 // Refaz o 3D das vias só quando a área visível muda.
 let built='';
 map.on('style.load',()=>{built=''});
 map.on('idle',()=>{
  const c=map.getCenter(),key=`${c.lng.toFixed(3)},${c.lat.toFixed(3)},${map.getZoom()>=14}`;
  if(key!==built&&map.getSource('st-3d')){built=key;buildRoads3D(map)}
 });
 map.on('error',event=>console.warn('[Travel map]',event.error||event));
 const resizeObserver=new ResizeObserver(()=>map.resize());
 resizeObserver.observe(container);
 map.once('remove',()=>{resizeObserver.disconnect()});
 return map;
}
export function setMapMode(map:MapLibreMap,offline:boolean){map.setStyle(offline?config.map.offlineStyle:config.map.onlineStyle)}
