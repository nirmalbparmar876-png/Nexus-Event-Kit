import {sky,colors} from './sky.js';
import {icon,icons} from './icons.js';
import {audience,phone} from './audience.js';
import {portrait,editTeam,readTeam,sampleUsed,escape} from './team.js';
import {track} from './gestures.js';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
icons();
const join=new URL(location.href).searchParams.get('join');
if(join)phone(join);else start();
async function start(){
 const stage=$('#stage'),modal=$('#modal'),panel=$('#panel'),music=$('#music'),status=$('#signal span');
 const art=sky($('#sky'));
 const room=audience(art,show,()=>stage.dataset.phase,toast);
 let team=await readTeam(),index=-1,elapsed=0,stamp=0,playing=false,auto=true,muted=false,quietTimer,toastTimer,cam,sequence=[],interrupted=null,shouldResume=false,finalTimer;
 const artStatus=()=>stage.dataset.phase;
 const label=(el,name,shortcut=name)=>{el.setAttribute('aria-label',name);el.title=shortcut};
 music.volume=.72;
 function prepare(){
   sequence=[{phase:'opening',name:'Opening',time:6000},...team.map((m,i)=>({phase:'team',name:m.name,time:8000,c:i%4})),{phase:'burst',name:'Color burst',time:2000},{phase:'finale',name:'Full team',time:8000}];
   $('#steps').replaceChildren();
   sequence.forEach((s,i)=>{
    const b=document.createElement('button');label(b,'Go to '+s.name);b.style.setProperty('--color',colors[s.c]||'#e7edfa');b.onclick=()=>{interrupted=null;go(i,playing)};$('#steps').append(b)
   })
 }
 prepare();
 function toast(s){clearTimeout(toastTimer);$('#toast').textContent=s;$('#toast').hidden=false;toastTimer=setTimeout(()=>$('#toast').hidden=true,2900)}
 function wake(){
  stage.classList.remove('quiet');clearTimeout(quietTimer);
  if(index>=0&&!modal.open&&(playing||!auto||artStatus()==='finale'))quietTimer=setTimeout(()=>{if(!modal.open)stage.classList.add('quiet')},3300)
 }
 function show(kind,title,html){
  if(!modal.open){shouldResume=playing;if(playing)setPlay(false)}
  modal.dataset.kind=kind;$('#dialogTitle').textContent=title;panel.innerHTML=html;
  if(!modal.open)modal.showModal();modal.scrollTop=0;wake()
 }
 modal.onclose=()=>{if(shouldResume&&index>=0)setPlay(true);shouldResume=false;wake()};
 modal.addEventListener('click',e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}});
 function updateBar(){
   const play=$('#playbar [data-action=play]');play.innerHTML=icon(playing?'pause':'play');label(play,playing?'Pause':'Resume',(playing?'Pause':'Resume')+' (Space)');
   stage.classList.toggle('paused',!playing&&index>=0&&artStatus()!=='finale');
   status.textContent=index<0?'Stage ready':artStatus()==='finale'?(sampleUsed(team)?'Demo team':'Full team'):!playing?'Paused':artStatus()==='team'?(sampleUsed(team)?'Demo':'Member')+' '+String(index).padStart(2,'0')+' / '+String(team.length).padStart(2,'0'):sequence[index].name;
 }
 function audio(){
   if(!playing||muted){music.pause();return}
   if(music.paused)music.play().catch(e=>{if(e.name!=='AbortError'&&playing&&!muted){muted=true;soundIcon();toast('Tap the speaker to start audio.')}})
 }
 function soundIcon(){
   const btn=$('nav [data-action=sound]');btn.innerHTML=icon(muted?'mute':'sound');label(btn,muted?'Turn sound on':'Turn sound off',muted?'Unmute (M)':'Mute (M)')
 }
 function setPlay(v){playing=v;stamp=performance.now();updateBar();audio();wake()}
 function reset(){
   interrupted=null;clearInterval(finalTimer);shouldResume=false;stage.dataset.phase='ready';index=-1;elapsed=0;setPlay(false);art.set('ready');room.sync();music.currentTime=0;music.volume=.72;
   $('#focus').replaceChildren();$('#group').replaceChildren();requestAnimationFrame(()=>art.resize())
 }
 function focus(i){
   const m=team[i],group=$('#focus');group.style.setProperty('--c',colors[i%4]);
   group.innerHTML='<div class="project">'+escape(m.role)+'</div><h2>'+escape(m.name)+'</h2><p>GDG on Campus RCPIT</p>';
   if(m.name.length>21)group.querySelector('h2').style.fontSize='clamp(24px,min(5.4svh,4.6vw),90px)';
   group.prepend(portrait(m,i));
 }
 function finale(){
   const g=$('#group');let page=0;
   function nextPage(){
    g.replaceChildren();
    const max=innerWidth<660?4:innerWidth/innerHeight>1.95?5:8;
    const count=Math.ceil(team.length/max),size=Math.ceil(team.length/count);
    const first=page*size;
    const part=team.slice(first,first+size);
    g.classList.toggle('dense',part.length>4);
    part.forEach((m,i)=>{
      const el=document.createElement('article');el.style.setProperty('--c',colors[(first+i)%4]);
      el.style.animationDelay=(.08*i)+'s';el.innerHTML='<h3>'+escape(m.name)+'</h3><small>'+escape(m.role)+'</small>';
      el.prepend(portrait(m,first+i));g.append(el)
    });
    page=(page+1)%count;
   }
   nextPage();finalTimer=setInterval(()=>{if(!modal.open&&team.length>(innerWidth<660?4:innerWidth/innerHeight>1.95?5:8))nextPage()},6300)
 }
 function go(n,play=true){
  if(n<0){reset();return}
  clearInterval(finalTimer);const old=index;
  index=Math.min(sequence.length-1,n);elapsed=0;
  const step=sequence[index];stage.dataset.phase=step.phase;
  $('#steps').querySelectorAll('button').forEach((b,i)=>b.style.setProperty('--frac',i<index?1:0));
  if(step.phase==='team')focus(index-1);else $('#focus').replaceChildren();
  if(step.phase==='finale')finale();
  music.volume=.72;
  if(old===-1||index===0)music.currentTime=0;
  art.set(step.phase,step.c);room.sync();setPlay(play);wake()
 }
 function advance(delta){
  if(interrupted!==null){let ret=interrupted;interrupted=null;go(Math.max(0,ret),true);return}
  if(index<0&&delta<0)return;
  if(index===sequence.length-1&&delta>0){reset();return}
  go(index+delta,index<0||playing||!auto||artStatus()==='finale')
 }
 function frame(t){
  if(playing&&index>=0){
   elapsed+=Math.max(0,t-stamp);stamp=t;
   let progress=Math.min(1,elapsed/sequence[index].time);
   $('#steps').children[index].style.setProperty('--frac',progress);
   if(artStatus()==='finale'){
    if(progress>.6)music.volume=Math.min(.72,Math.max(0,(1-progress)*1.8));
    if(progress>=1)setPlay(false)
   }else if(progress>=1&&(auto||artStatus()==='burst'))advance(1);
  }
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame);
 function burst(){
  if(artStatus()==='burst')return;
  interrupted=index<0?0:index===team.length?sequence.length-1:index;
  go(sequence.length-2,true)
 }
 function controls(){
  const map=[['Space','Start, pause or resume'],['←  →','Previous or next scene'],['B','Burst into four colors'],['G','Hand gestures'],['M','Sound on or off'],['F','Fullscreen'],['R','Back to start'],['?','Show controls']];
  show('Controls','Show controls','<div class="toggle"><div><strong>Auto-advance</strong><p>Play the full sequence on a timer. Turn off to swipe through the team at your pace.</p></div><input type="checkbox" aria-label="Auto-advance" id="auto" '+(auto?'checked':'')+'></div>'+map.map(([a,b])=>'<div class="controls"><span>'+b+'</span><kbd>'+a+'</kbd></div>').join('')+'<p class="muted">Touch the stage or move the mouse to bring the controls back. Swipe left or right on a touchscreen to change scenes.</p>');
  $('#auto').onchange=e=>{auto=e.target.checked;if(auto){elapsed=0;stamp=performance.now()}}
 }
 function stopCam(){
  if(cam){cam.abort();cam=null}
  $('#cam').hidden=true;$('.choices .gestureBtn span').textContent='Enable gestures';all('.gestureBtn').forEach(b=>b.classList.remove('on'))
 }
 function gestureHelp(error=''){
  show('Gestures','Hand gestures','<p>Keep one hand in the frame, about an arm’s length from the camera.</p><div class="instructions"><div><strong>Open palm</strong><span>Hold to start or resume</span></div><div><strong>Swipe left</strong><span>Next scene</span></div><div><strong>Swipe right</strong><span>Previous scene</span></div><div><strong>Closed fist</strong><span>Hold for a color burst</span></div></div><p class="muted">Video stays on this device. No recording or microphone access. Press G to stop the camera.</p><p id="issue" role="alert">'+escape(error)+'</p><div class="actions"><button data-action="close">Cancel</button><button id="access" class="primary">'+icon('camera')+(error?'Try again':'Start camera')+'</button></div>');
  $('#access').onclick=async()=>{
   const controller=new AbortController();cam=controller;
   const btn=$('#access');btn.disabled=true;btn.textContent='Starting…';
   if(index===-1&&!muted){music.muted=true;music.play().then(()=>{if(!playing){music.pause();music.currentTime=0}music.muted=false}).catch(()=>music.muted=false)}
   const fail=e=>{
    if(controller.signal.aborted)return;stopCam();
    const reasons={NotAllowedError:'Camera access was denied. Allow it in your browser or use Start reveal.',NotFoundError:'No camera was found. Connect one or use the keyboard.',NotReadableError:'Camera busy. Close other camera apps and try again.'};
    gestureHelp(reasons[e.name]||e.message||'Could not start hand tracking.')
   };
   try{
    await track($('#cam video'),$('#cam canvas'),({label,action})=>{
     if(modal.open)return;
     $('#gestureState').textContent=label;
     if(action==='palm'){if(index===-1||artStatus()==='finale')go(0);else if(!playing)setPlay(true)}
     else if(action)act(action)
    },fail,controller.signal);
    if(!controller.signal.aborted){$('#cam').hidden=false;$('.choices .gestureBtn span').textContent='Stop camera';all('.gestureBtn').forEach(b=>b.classList.add('on'));modal.close();toast('Show your palm to begin')}
   }catch(e){fail(e)}
  }
 }
 modal.addEventListener('close',()=>{if(cam&&$('#cam').hidden)stopCam()});
 window.addEventListener('pagehide',stopCam);
 function act(action){
   wake();
   if(action==='close'){modal.close();return}
   if(modal.open)return;
   switch(action){
    case 'play':if(index<0||artStatus()==='finale'){interrupted=null;go(0)}else setPlay(!playing);break;
    case 'next':advance(1);break;
    case 'prev':advance(-1);break;
    case 'reset':reset();break;
    case 'burst':burst();break;
    case 'gesture':cam?stopCam():gestureHelp();break;
    case 'stopCam':stopCam();break;
    case 'sound':muted=!muted;soundIcon();audio();toast(muted?'Sound off':'Sound on');break;
    case 'keys':controls();break;
    case 'team':editTeam(show,team,(data,ok)=>{team=data;prepare();reset();modal.close();toast(ok?'Lineup saved • '+team.length+' members':'Lineup in memory only. Export a backup before closing.')});break;
    case 'audience':room.open();break;
    case 'full':{
     if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
     else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>toast('Use the browser’s fullscreen command.'));
     else toast('Use the browser’s fullscreen command.');
    }
   }
 }
 document.addEventListener('fullscreenchange',()=>{const b=$('[data-action=full]');b.innerHTML=icon(document.fullscreenElement?'exit':'full');label(b,document.fullscreenElement?'Exit fullscreen':'Enter fullscreen','Fullscreen (F)')});
 document.addEventListener('click',e=>{const btn=e.target.closest('[data-action]');if(btn){act(btn.dataset.action);if(e.detail)btn.blur()}});
 addEventListener('keydown',e=>{
  if(modal.open||e.metaKey||e.altKey||e.ctrlKey||e.repeat||e.key===' '&&document.activeElement?.matches('button:focus-visible')&&!stage.classList.contains('quiet'))return;
  const cmd=({' ':'play',arrowleft:'prev',arrowright:'next',b:'burst',f:'full',m:'sound',r:'reset',g:'gesture','?':'keys',a:'audience',t:'team'})[e.key.toLowerCase()];
  if(cmd){e.preventDefault();act(cmd)}
 });
 addEventListener('pointermove',wake);stage.addEventListener('pointerdown',wake);stage.addEventListener('focusin',wake);
 let sx=0,sy=0;
 stage.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
 stage.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>65&&Math.abs(e.changedTouches[0].clientY-sy)<85)act(dx<0?'next':'prev')},{passive:true});
 const pre=new Image();pre.src='/show/people.webp'
}
