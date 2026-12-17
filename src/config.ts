/** Central product and map configuration. */
export const config={
 appName:'Travel',
 map:{
  onlineStyle:'https://tiles.openfreemap.org/styles/positron',
  offlineStyle:'/styles/style-offline.json',
  initialCenter:[-46.6333,-23.5505] as [number,number],
  initialZoom:3.2,
  // Region packages are installed under public/offline for web builds,
  // or copied to the app's documents directory by the native download flow.
  offlinePackages:[
   {id:'brazil-southeast',name:'Sudeste do Brasil',url:'/offline/brazil-southeast.pmtiles',bounds:[-53,-26,-39,-14] as [number,number,number,number]}
  ]
 }
} as const;
