/** Central product and map configuration. */
export const config={
 appName:'Travel',
 map:{
  onlineStyle:'/styles/style-light.json',
  lightStyle:'/styles/style-light.json',
  darkStyle:'/styles/style-dark.json',
  offlineStyle:'/styles/style-offline.json',
  fallbackRasterTiles:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  initialCenter:[-46.6333,-23.5505] as [number,number],
  initialZoom:11,
  offlinePackages:[
   {id:'brazil-southeast',name:'Sudeste do Brasil',url:'/offline/brazil-southeast.pmtiles',bounds:[-53,-26,-39,-14] as [number,number,number,number]}
  ]
 }
} as const;
