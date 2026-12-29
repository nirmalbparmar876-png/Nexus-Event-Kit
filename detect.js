import {loadLiteRt,loadAndCompile,Tensor} from './vendor/lite.js';
let runtime;
export async function createTracker(){
 runtime??=loadLiteRt(new URL('./vendor/wasm/litert_wasm_compat_internal.js',import.meta.url).href).catch(e=>{runtime=null;throw e});
 await runtime;
 const [palm,hand]=await Promise.all(['hand_detector','hand_landmarks_detector'].map(name=>loadAndCompile('/show/models/'+name+'.tflite',{accelerator:'wasm'})));
 const make=size=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=size;
   return canvas.getContext('2d',{willReadFrequently:true})
 };
 const low=make(192),high=make(224);
 async function run(model,ctx,src,cx,cy,scale,angle){
   const size=ctx.canvas.width;
   ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='black';ctx.fillRect(0,0,size,size);
   ctx.translate(size/2,size/2);ctx.scale(size/scale,size/scale);ctx.rotate(-angle);ctx.translate(-cx,-cy);ctx.drawImage(src,0,0);
   const rgba=ctx.getImageData(0,0,size,size).data;
   const pixels=new Float32Array(size*size*3);
   for(let i=0,j=0;i<rgba.length;i+=4){pixels[j++]=rgba[i]/255;pixels[j++]=rgba[i+1]/255;pixels[j++]=rgba[i+2]/255}
   const input=new Tensor(pixels,[1,size,size,3]);let outs;
   try{
     outs=await model.run(input);
     return Array.from(outs,a=>a.toTypedArray().slice())
   }finally{input.delete();outs?.forEach(o=>o.delete())}
 }
 // The palm detector has two anchors for each fine grid point and six for each coarse point.
 const anchors=[];
 for(const stride of [8,16])for(let y=stride/2;y<192;y+=stride)for(let x=stride/2;x<192;x+=stride)
   for(let i=0;i<(stride===8?2:6);i++)anchors.push([x,y]);
 return {async detectForVideo(src){
   const w=src.videoWidth||src.naturalWidth||src.width,h=src.videoHeight||src.naturalHeight||src.height,size=Math.max(w,h);
   const a=await run(palm,low,src,w/2,h/2,size,0);
   const logits=a.find(v=>v.length===2016),reg=a.find(v=>v.length===2016*18);
   let best=0;for(let i=1;i<2016;i++)if(logits[i]>logits[best])best=i;
   if(logits[best]<.45)return {landmarks:[]};
   const [ax,ay]=anchors[best],offset=best*18;
   const dx=reg[offset+8]-reg[offset+4],dy=reg[offset+9]-reg[offset+5],theta=Math.atan2(dx,-dy);
   const sn=Math.sin(theta),cs=Math.cos(theta),s=size/192;
   const edge=Math.max(reg[offset+2],reg[offset+3])*s;
   if(edge<8)return {landmarks:[]};
   const cx=w/2+(ax+reg[offset]-96)*s+sn*edge*.5,cy=h/2+(ay+reg[offset+1]-96)*s-cs*edge*.5;
   const roi=edge*2.6;
   const b=await run(hand,high,src,cx,cy,roi,theta);
   if(b[1][0]<.64)return {landmarks:[]};
   const points=Array.from({length:21},(_,i)=>{
     let x=(b[0][3*i]/224-.5)*roi,y=(b[0][3*i+1]/224-.5)*roi;
     return {x:(cx+x*cs-y*sn)/w,y:(cy+x*sn+y*cs)/h,z:b[0][3*i+2]/224*roi/w}
   });
   return {landmarks:[points]}
 }}
}
