export interface OfflinePlace{ id:string;name:string;kind:'country'|'state'|'city';country:string;coordinates:[number,number];zoom:number }
let index:OfflinePlace[]|null=null;
export async function loadOfflineSearchIndex():Promise<OfflinePlace[]>{
 if(index)return index;
 const response=await fetch('/data/places.index.json');
 if(!response.ok)throw new Error('Índice de busca offline indisponível');
 index=await response.json() as OfflinePlace[];
 return index;
}
export async function searchOfflinePlaces(query:string){
 const q=query.trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase();
 if(!q)return[];
 return(await loadOfflineSearchIndex()).filter(p=>[p.name,p.country].some(v=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase().includes(q))).slice(0,8);
}
