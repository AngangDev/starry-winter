// The same detector runs in a classic worker or on the page on older devices.
export async function createDetector(){
 const {FilesetResolver,HandLandmarker}=await import('./vision-hand.js')
 const files=await FilesetResolver.forVisionTasks(new URL('.',import.meta.url).href.slice(0,-1))
 return HandLandmarker.createFromOptions(files,{
  baseOptions:{modelAssetPath:new URL('./hand.task',import.meta.url).href},
  runningMode:'VIDEO',numHands:1,minTrackingConfidence:.55
 })
}
