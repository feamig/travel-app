/** Central product and map configuration. */
export const config={
 appName:'Travel',
 map:{
  // OpenFreeMap public vector styles: free, no API key or account required.
  onlineStyle:'https://tiles.openfreemap.org/styles/liberty',
  lightStyle:'https://tiles.openfreemap.org/styles/positron',
  darkStyle:'https://tiles.openfreemap.org/styles/dark',
  offlineStyle:'/styles/style-offline.json',
  // Last-resort online fallback only. Do not use this endpoint for offline downloads.
  fallbackRasterTiles:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  initialCenter:[-46.6333,-23.5505] as [number,number],
  initialZoom:11,
  offlinePackages:[
   {id:'brazil-southeast',name:'Sudeste do Brasil',url:'/offline/brazil-southeast.pmtiles',bounds:[-53,-26,-39,-14] as [number,number,number,number]}
  ]
 }
} as const;
