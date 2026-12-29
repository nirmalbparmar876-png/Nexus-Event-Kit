// A small time-based gesture state machine that operates on MediaPipe landmarks.
export function interpreter(){
 let old=[],held='',start=0,lock=0,latched=false;
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 return (p,now)=>{
  if(!p){old=[];held='';latched=false;return {label:'Waiting for hand'}}
  const x=1-p[9].x,y=p[9].y,span=dist(p[0],p[9]);
  if(span<.07)return {label:'Come closer'};
  const fingers=[8,12,16,20], raised=fingers.filter(i=>dist(p[i],p[0])>dist(p[i-2],p[0])*1.16).length;
  const closed=fingers.filter(i=>dist(p[i],p[0])<dist(p[i-2],p[0])*1.02).length;
  const pose=raised>=4?'palm':closed>=4?'fist':'';
  if(pose!==held){held=pose;start=now;latched=false}
  if(now<lock){old=[];return {label:'Hand detected'}}
  old=old.filter(a=>now-a.t<410);old.push({x,y,t:now});
  const o=old[0],dx=x-o.x;
  if(raised>=2&&Math.abs(dx)>.205&&Math.abs(y-o.y)<.24&&now-o.t>75){
   old=[];lock=now+850;latched=true;
   return dx<0?{label:'Next',action:'next'}:{label:'Previous',action:'prev'}
  }
  if(pose&&!latched&&now-start>(pose==='fist'?430:520)){
   latched=true;lock=now+750;old=[];
   return pose==='fist'?{label:'Color burst',action:'burst'}:{label:'Palm detected',action:'palm'}
  }
  return {label:pose==='palm'?'Open palm':pose==='fist'?'Fist':'Hand detected'}
 }
}
let detector;
export async function track(video,canvas,onFrame,onError,signal){
 if(!navigator.mediaDevices?.getUserMedia)throw Error('Open the stage on localhost or HTTPS to use a camera.');
 const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:640},height:{ideal:480},facingMode:'user'}});
 const stop=()=>{stream.getTracks().forEach(t=>t.stop());video.srcObject=null};
 if(signal.aborted){stop();return}
 signal.addEventListener('abort',stop,{once:true});
 try{
  video.srcObject=stream;await video.play();
  if(!detector){
   detector=await (await import('/show/detect.js')).createTracker();
  }
  if(signal.aborted)return;
  const detect=interpreter(),g=canvas.getContext('2d');let last=0,frame=-1;
  const loop=async t=>{
   if(signal.aborted)return;
   try{
    if(stream.getVideoTracks()[0].readyState!=='live')throw Error('The webcam disconnected.');
    if(t-last>=62&&video.readyState>=2&&frame!==video.currentTime){
     last=t;frame=video.currentTime;
     const p=(await detector.detectForVideo(video,t)).landmarks[0];if(signal.aborted)return;
     g.clearRect(0,0,180,135);
     if(p){
      g.strokeStyle='#83fcca';g.lineWidth=1.3;
      for(let ids of [[0,1,2,3,4],[0,5,6,7,8],[5,9,10,11,12],[9,13,14,15,16],[13,17,18,19,20],[17,0]]){
       g.beginPath();ids.forEach(i=>g.lineTo(180*p[i].x,135*p[i].y));g.stroke()
      }
     }
     onFrame(detect(p,t))
    }
    requestAnimationFrame(loop)
   }catch(e){stop();onError(e)}
  };
  requestAnimationFrame(loop)
 }catch(e){stop();throw e}
}
