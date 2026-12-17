import{Capacitor}from'@capacitor/core';
import{Filesystem,Directory}from'@capacitor/filesystem';
import{config}from'../config';
export type OfflineRegion=typeof config.map.offlinePackages[number];
const key=(id:string)=>'travel-offline-region:'+id;
export async function listOfflineRegions(){
 return Promise.all(config.map.offlinePackages.map(async region=>({...region,available:Capacitor.isNativePlatform()?!!(await Filesystem.getUri({directory:Directory.Documents,path:'offline/'+region.id+'.pmtiles'}).catch(()=>null)):localStorage.getItem(key(region.id))==='installed'})));
}
/** Marks an already downloaded/installed region. The actual large-file downloader
 * must stream HTTP Range chunks to disk; do not fetch a planet-sized PMTiles as a Blob. */
export async function markRegionInstalled(id:string){
 if(!config.map.offlinePackages.some(r=>r.id===id))throw new Error('Região desconhecida');
 localStorage.setItem(key(id),'installed');
}
export async function removeRegion(id:string){
 localStorage.removeItem(key(id));
 if(Capacitor.isNativePlatform())await Filesystem.deleteFile({directory:Directory.Documents,path:'offline/'+id+'.pmtiles'}).catch(()=>undefined);
}
