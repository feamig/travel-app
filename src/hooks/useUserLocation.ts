import{useState}from'react';
import{Capacitor}from'@capacitor/core';
import{Geolocation}from'@capacitor/geolocation';
export function useUserLocation(){
 const[position,setPosition]=useState<[number,number]|null>(null);
 const[error,setError]=useState<string|null>(null);
 const[loading,setLoading]=useState(false);
 const locate=async()=>{
  setLoading(true);setError(null);
  try{
   if(Capacitor.isNativePlatform()){
    const permission=await Geolocation.requestPermissions();
    // Capacitor 7 retorna estados de permissão que não incluem 'denied' aqui.
    // getCurrentPosition abaixo rejeita a chamada quando a permissão não foi concedida.
    const result=await Geolocation.getCurrentPosition({enableHighAccuracy:true,timeout:15000});
    setPosition([result.coords.longitude,result.coords.latitude]);
   }else{
    if(!navigator.geolocation)throw new Error('GPS não disponível neste navegador');
    const result=await new Promise<GeolocationPosition>((resolve,reject)=>navigator.geolocation.getCurrentPosition(resolve,reject,{enableHighAccuracy:true,timeout:15000,maximumAge:10000}));
    setPosition([result.coords.longitude,result.coords.latitude]);
   }
  }catch(e){setError(e instanceof Error?e.message:'Não foi possível obter a localização')}
  finally{setLoading(false)}
 };
 return{position,error,loading,locate};
}
