let detector
onmessage=async({data})=>{
 try{
  if(data.init){
   const engine=await import('./hand-engine.js?v=hands1')
   detector=await engine.createDetector()
   postMessage({ready:true})
  }else{
   const points=detector.detectForVideo(data.frame,data.time).landmarks[0]
   postMessage({points,layout:data.layout})
  }
 }catch{postMessage({failed:true})}
 finally{data.frame?.close()}
}
