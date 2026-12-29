// Stage projection. The distant nebula and densely sampled surfaces are cached per display size.
export const colors=['#579aff','#ff594b','#ffc238','#36dd8a'];
const {PI,sin,cos,sqrt,pow,abs,min,max,exp}=Math, TAU=2*PI;
const rand=Math.random, clamp=t=>max(0,min(t,1));
function rng(x=1999){return ()=>((x=Math.imul(1664525,x)+1013904223|0)>>>0)/4294967296}
export function sky(canvas){
 const g=canvas.getContext("2d",{alpha:false});
 let w,h,d,unit,H,Y,phase='ready',since=0,t0=performance.now(),prev=0,ambient,mark,field=[],sparks=[],logo=[],waves=[],tint=0,px=0,py=0,mouseX=0,mouseY=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function layer(a=w,b=h,r=d){const c=document.createElement('canvas');c.width=Math.ceil(a*r);c.height=Math.ceil(b*r);const f=c.getContext('2d');f.scale(r,r);return f}
 function spot(f,x,y,r,c,a=1){let b=f.createRadialGradient(x,y,0,x,y,r);b.addColorStop(0,c);b.addColorStop(.27,c+'70');b.addColorStop(.62,c+'1a');b.addColorStop(1,c+'00');f.globalAlpha=a;f.fillStyle=b;f.fillRect(x-r,y-r,r*2,r*2)}
 function pin(f,x,y,r,c,a){f.globalAlpha=a;f.fillStyle=c;f.beginPath();f.arc(x,y,r,0,TAU);f.fill()}
 const light=colors.map(c=>{let f=layer(64,64,1);spot(f,32,32,32,c,.48);spot(f,32,32,13,c,.75);pin(f,32,32,4,'#ffffff',1);return f.canvas});
 function flow(side,k,t,n,spread){
   const phone=w/h<.92;
   let x=t*(w/2-H*(phone?.12:.095)),scale=max(.05,1-t);
   let p=(k===0?-.5:.57)+(side===1?.82:0);
   let mid=Y+h*(phone?.075:.108)*scale+.02*h;
   let height=h*(phone?.145:.19);
   const curve=k?sin(5.15*t+p+.52):sin(5.35*t+p-1.44);
   let y=mid+height*scale*(curve+.52*n*cos(6.1*t+k*1.9+side)+.22*sin(9.7*t+n+k+side))+spread;
   return [side?w-x:x,y];
 }
 function buildSpace(){
  let f=layer(),r=rng(711);
  f.fillStyle='#02040a';f.fillRect(0,0,w,h);f.globalCompositeOperation='lighter';
  spot(f,w*.5,Y,h*.69,'#102051',.38);spot(f,w*.5,Y+H*.5,H*.55,'#111936',.54);
  const gau=()=>r()+r()+r()+r()+r()+r()-3;
  for(let side=0;side<2;side++){
   for(let k=0;k<2;k++){
    const id=side?(k?2:3):(k?0:1);
    const c=['#165fff','#ff3623','#ff930c','#00ce73'][id],bright=['#529aff','#ff684b','#ffbb36','#42ff97'][id];
    for(let i=0;i<42;i++){let t=i/43;let [x,y]=flow(side,k,t,0,0);spot(f,x,y,h*(.23-.1*t),c,(k?.019:.013)*(1-t))}
    for(let j=0;j<63;j++){
     let n=gau()*.58,offset=gau()*h*.004;f.beginPath();
     for(let s=0;s<=120;s++){let t=s/130;let [x,y]=flow(side,k,t,n,offset);s?f.lineTo(x,y):f.moveTo(x,y)}
     f.strokeStyle=c;f.lineWidth=r()*.8+.2;f.globalAlpha=r()*.041;f.stroke()
    }
    let count=min(50000,Math.round(34000*unit));
    for(let i=0;i<count;i++){
     let t=r(),n=gau()*(i%3?.58:1.2);
     let spread=gau()*(i%9?(i%4?.0028:.022):.11)*h;
     let [x,y]=flow(side,k,t,n,spread);
     let power=pow(1-t,.76)*clamp((1-t)*7)*(k?1:.78);
     let z=r(),rad=(.28+pow(z,5)*.67)*unit;
     if(i%74===0)spot(f,x,y,9*unit,c,power*.24);
     f.fillStyle=i%10?c:bright;f.globalAlpha=power*(.18+pow(z,4)*.82);
     f.fillRect(x,y,rad,rad);
    }
   }
  }
  for(let i=0;i<min(6000,w*h*.0035);i++){
   let x=w*r(),y=h*r(),sz=.2+pow(r(),7)*1.15;
   const col=r()>.49?'#b6ccff':colors[(x<w/2?0:2)+Math.floor(2*r())];
   pin(f,x,y,sz*unit,r()>.96?'#fff':col,r()*(sz>.72?.62:.45));
   if(sz>1)spot(f,x,y,sz*7*unit,col,r()*.22)
  }
  ambient=f.canvas;
  field=Array.from({length:Math.floor(min(w*h/1780,960))},()=>({x:r(),y:r(),z:r(),p:r()*TAU,c:Math.floor(r()*4)}));
  waves=Array.from({length:min(1200,Math.floor(w*.8))},(_,i)=>({side:i%2,k:i%4>1?1:0,t:r(),v:r(),n:gau()*.66,s:gau()*(i%3?.015:.105)*h}));
 }
 function buildLogo(){
  // Four rounded bars. Particle paths retain depth through opening and detonation.
  let f=layer(620,410,1.7),r=rng(2298);logo=[];
  f.translate(310,205);f.globalCompositeOperation='lighter';
  let bars=[[-45,-60,-126,0,1],[-126,0,-45,60,0],[45,60,126,0,2],[126,0,45,-60,3]];
  let palette=[['#1264ff','#328aff','#70bdff'],['#ff2118','#ff5034','#ff9582'],['#ff9000','#ffb600','#ffe77c'],['#00ad39','#04cd52','#68ff94']];
  for(let [x,y,u,v,j] of bars){for(let i=0;i<8;i++){spot(f,x+(u-x)*i/8,y+(v-y)*i/8,106,palette[j][0],.12)}}
  for(let [x,y,u,v,j] of bars){
   f.globalCompositeOperation='source-over';f.lineCap='round';f.lineWidth=68;f.beginPath();f.moveTo(x,y);f.lineTo(u,v);
   f.globalAlpha=1;f.strokeStyle='#030711';f.stroke();f.globalAlpha=.28;f.strokeStyle=palette[j][0];f.stroke();
   f.lineWidth=65;f.globalAlpha=.28;f.strokeStyle=palette[j][1];f.stroke();
   f.globalCompositeOperation='lighter';
   for(let i=0;i<14500;i++){
    let along=r()*168-33,across=(r()-.5)*66,q=along<0?-along:along>101?along-101:0;
    let edge=Math.hypot(q,across);if(edge>33)continue;
    let dx=x+along*(u-x)/101-across*(v-y)/101,dy=y+along*(v-y)/101+across*(u-x)/101;
    let z=sqrt(1089-edge*edge), sz=r(),mix=r(),hi=mix>.935||edge>32;
    let strength=(.29+.7*sz)*(hi?.96:.78);
    let shade=hi?palette[j][2]:mix>.65?palette[j][1]:palette[j][0];
    if(i%34===0)spot(f,dx,dy,4+sz*7,palette[j][1],.24);
    pin(f,dx,dy,.23+pow(sz,4)*.89,shade,strength);
    if(i%6===0)logo.push({x:dx,y:dy,z,c:j,v:r(),a:r()*TAU,b:r()*TAU});
   }
   for(let i=0;i<1150;i++){
    let a=r()*TAU,s=33+pow(r(),3)*59,t=r(),xx=x+(u-x)*t+s*cos(a),yy=y+(v-y)*t+s*sin(a);
    let edge=Math.hypot(xx-x-(u-x)*max(0,min(1,((xx-x)*(u-x)+(yy-y)*(v-y))/10201)),yy-y-(v-y)*max(0,min(1,((xx-x)*(u-x)+(yy-y)*(v-y))/10201)));
    if(edge<33)continue;let radius=(.21+r()**4*1.05);
    pin(f,xx,yy,radius,palette[j][1],.92*(1-(s-33)/64));
    if(i%10===0)spot(f,xx,yy,5,palette[j][1],.4)
   }
  }
  mark=f.canvas;
 }
 function size(){
   w=innerWidth;h=innerHeight;d=min(2,devicePixelRatio||1,2400/w);unit=min(1.6,max(.75,h/840));
   H=document.querySelector('h1').getBoundingClientRect().width||min(w*.41,h*.64);
   Y=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--cy'))*h/100;
   canvas.width=w*d;canvas.height=h*d;g.setTransform(d,0,0,d,0,0);
   buildSpace();if(!mark)buildLogo()
 }
 function shoot(c,count=60,burst=false){
   if(sparks.length>4600)return;
   for(let i=0;i<count;i++){let a=rand()*TAU,sp=min(w,h)*(.14+rand()*.75),z=rand()*2-1;
    sparks.push({c:c??i%4,life:performance.now(),duration:burst?1650+rand()*1650:1100+rand()*1250,
     x:burst?w*.5:(c<2?0:w),y:burst?h*.49:h*(.25+rand()*.45),z,
     vx:burst?sp*cos(a):w*(c<2?1:-1)*(.18+rand()*.35),vy:burst?sp*sin(a):sp*sin(a)*.55,sz:rand()**2*7+3,burst})
   }
 }
 function draw(now){
   requestAnimationFrame(draw);
   if(now-prev<((reduced&&phase==='ready'&&!sparks.length)?80:15))return;
   prev=now;let t=(now-t0)*.001,age=(now-since)*.001;
   px+=(mouseX-px)*.06;py+=(mouseY-py)*.06;
   g.globalCompositeOperation='source-over';g.globalAlpha=1;
   g.drawImage(ambient,0,0,w,h);
   let movable=!reduced;g.globalCompositeOperation='lighter';
   if(movable){
    for(let p of field){
     let x=(p.x*w+sin(t*.15+p.p)*18*p.z+px*p.z*13+w)%w,y=(p.y*h+h-(t*p.z*5)%h+py*11*p.z)%h;
     let sz=(3+p.z**6*14)*unit;
     g.globalAlpha=.3+.22*sin(t+p.p)+.32*p.z;g.drawImage(light[p.c],x-sz*.5,y-sz*.5,sz,sz)
    }
    for(let p of waves){
      let a=(p.t+t*(.022+.035*p.v))%1;
      let [x,y]=flow(p.side,p.k,a,p.n+.09*sin(t+p.t*12),p.s);
      let sz=(4+p.v**6*15)*unit;
      g.globalAlpha=pow(1-a,.55)*(.23+.68*p.v);
      g.drawImage(light[p.side?(p.k?2:3):(p.k?0:1)],x-sz/2,y-sz/2,sz,sz)
    }
   }
   if(phase==='ready'||phase==='opening'||phase==='burst'){
    let intro=phase==='opening',boom=phase==='burst',center=intro?h*.415:boom?h*.49:Y;
    let q=H*(intro?.00264:boom?.0025:.00203),drift=movable?sin(t*1.18)*3:0;
    g.save();g.translate(w/2+(movable?px*4:0),center+drift+(movable?py*4:0));
    g.scale(q,q);
    let assemble=intro?clamp(age/1.9):1,blow=boom?clamp(age/1.65):0;
    g.globalAlpha=boom?clamp(1-age*4):clamp((assemble-.7)/.3);
    g.drawImage(mark,-310,-205,620,410);
    if(boom||assemble<1||(intro&&age<2.8)){
      for(let p of logo){
       const rem=boom?clamp(blow*2-p.v*.3):pow(1-clamp(assemble*1.38-p.v*.38),2);
       const a=p.a+rem*1.8,rad=(270+p.v*780)*rem;
       const z=p.z*(1-rem)+rad*sin(p.b)*.61,zoom=690/max(60,690-z);
       let x=(p.x+cos(a)*rad)*zoom,y=(p.y+sin(a)*rad)*zoom;
       if(abs(x)*q>w*.52||abs(y)*q>h*.55)continue;
       g.globalAlpha=boom?(1-blow)*.92:clamp(2.5-age)*.95;
       g.fillStyle=colors[p.c];let sz=min(7,(.54+p.v*1.3)*zoom);g.fillRect(x,y,sz,sz)
      }
    }
    if(!boom&&assemble>.75&&movable)for(let i=0;i<logo.length;i+=17){
     let p=logo[i],v=sin(t*1.4+p.a)*.5+.5;
     let sz=5+v**10*13;
     g.globalAlpha=clamp((assemble-.75)*4)*(.22+v*.7);
     g.drawImage(light[p.c],p.x+cos(t+p.a)*p.z*.09-sz*.5,p.y+v*p.z*.09-sz*.5,sz,sz)
    }
    g.restore()
   }else if(phase==='team'){spot(g,w*.5,h*.44,min(w*.45,h*.6),colors[tint],.12)}
   if(sparks.length){
    sparks=sparks.filter(p=>now-p.life<p.duration);
    for(let p of sparks){
     let a=(now-p.life)/p.duration,b=1-pow(1-a,2.6),z=1/(1-p.z*b*.6),sz=p.sz*unit*z;
     let x=p.x+p.vx*b*z,y=p.y+p.vy*b*z+h*.175*a*a;
     g.globalAlpha=.92*(1-a*a);
     if(p.burst&&a<.38){g.beginPath();g.moveTo(x,y);g.lineTo(x-p.vx*.036*(1-a*2.6)*z,y-p.vy*.036*(1-a*2.6)*z);g.lineWidth=sz*.14;g.strokeStyle=colors[p.c];g.stroke()}
     g.drawImage(light[p.c],x-sz,y-sz,sz*2,sz*2)
    }
   }
 }
 let timer;addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(size,100)});
 addEventListener('pointermove',e=>{mouseX=e.clientX/w-.5;mouseY=e.clientY/h-.5});
 size();requestAnimationFrame(draw);
 return {set(next,c=0){phase=next;tint=c;since=performance.now();if(phase==='burst'||phase==='finale')shoot(null,reduced?100:phase==='burst'?1600:650,true);if(phase==='team')shoot(c,160,true)},pulse(c,n=1){shoot(c,min(400,n*72))},resize:size}
}
