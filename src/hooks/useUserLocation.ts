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
    if(permission.location==='denied'||permission.location==='denied'){
     throw new Error('Permissão de localização negada');
    }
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
