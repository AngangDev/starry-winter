const gate=document.getElementById('gate'),note=document.getElementById('note')
async function enter(){
 const code=location.hash.slice(1).split(/[?&]/)[0]
 if(!/^[A-Za-z0-9_-]{43}$/.test(code)){
  note.textContent='请扫描专属二维码，或打开包含 # 后内容的完整链接。'
  return
 }
 if(!window.crypto?.subtle){note.textContent='请用系统浏览器打开完整链接。';return}
 try{
  const bytes=Uint8Array.from(atob(code.replace(/-/g,'+').replace(/_/g,'/')+'='),x=>x.charCodeAt(0))
  const key=await crypto.subtle.importKey('raw',bytes,'AES-GCM',false,['decrypt'])
  const res=await fetch('./winter.bin')
  if(!res.ok)throw Error('network')
  const packed=new Uint8Array(await res.arrayBuffer())
  const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:packed.subarray(0,12)},key,packed.subarray(12))
  const lengths=new DataView(raw)
  let off=0
  window.photoURLs=Array.from({length:24},()=>{
   const length=lengths.getUint32(off);off+=4
   let url=URL.createObjectURL(new Blob([raw.slice(off,off+length)],{type:'image/webp'}))
   off+=length;return url
  })
  if(off!==raw.byteLength)throw Error()
  note.textContent='横屏观看效果更好'
  for(const name of ['three','scene','lake','app']){
   await new Promise((ok,fail)=>{
    const s=document.createElement('script')
    s.onload=ok;s.onerror=fail;s.src=name+'.js?v=landscape1';document.body.append(s)
   })
   if(!document.getElementById('warning').hidden)throw Error('graphics')
  }
  gate.style.opacity=0
  setTimeout(()=>gate.remove(),750)
 }catch(e){
  note.textContent=e.name==='OperationError'?'链接不完整，请重新扫描二维码。':e.message==='graphics'?'当前浏览器没有开启 WebGL 2，请用系统浏览器打开。':'加载失败，请检查网络或在系统浏览器中重试。'
  document.getElementById('retry').hidden=false
 }
}
window.onhashchange=()=>location.reload()
enter()

