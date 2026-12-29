import {icon} from './icons.js';
import {colors} from './sky.js';
const names=['blue','red','gold','green'],labels=['Blue','Red','Yellow','Green'];
const $=s=>document.querySelector(s);
async function call(body){
 const result=await fetch('/api/room'+(typeof body==='string'?'?id='+encodeURIComponent(body):''),typeof body==='string'?{cache:'no-store'}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!result.ok)throw Error(result.status===404?'ended':'unavailable');
 return result.json()
}
let qrLoader;
function qr(){
 return qrLoader??=new Promise((res,rej)=>{const tag=document.createElement('script');tag.onload=res;tag.onerror=rej;tag.src='/show/vendor/qrcode.js';document.head.append(tag)})
}
export function audience(sky,show,getPhase,toast){
 let room,counts=[0,0,0,0],base=location.origin,timer,offline=false,serial=0;
 const pin=$('#pin');
 function notice(label){
   const counter=$('#pulseCount');if(counter)counter.textContent=label||counts.reduce((s,n)=>s+n,0)+(counts.reduce((s,n)=>s+n,0)===1?' pulse received':' pulses received')
 }
 async function poll(){
  const current=room;if(!current)return;
  try{
   const data=await call(current.id);if(current!==room)return;
   names.forEach((key,i)=>{let n=data[key]-counts[i];if(n>0)sky.pulse(i,n);counts[i]=data[key]});notice();
   if(offline||data.phase!==getPhase())sync();offline=false;
  }catch(e){
   if(current!==room)return;
   if(e.message==='ended'){room=null;pin.classList.add('hide');notice('Room closed. Reopen Audience to start again.');return}
   if(!offline)toast('Audience connection lost. Retrying…');offline=true;notice('Reconnecting…')
  }
  timer=setTimeout(poll,offline?3000:650)
 }
 function sync(){if(room)call({action:'sync',id:room.id,host:room.host,phase:getPhase()}).catch(()=>{})}
 async function open(){
  show('Audience','Join the show','<p class="muted">Preparing a live room…</p>');
  try{
   const ticket=++serial;
   if(!room){
    const [data]=await Promise.all([call({action:'create',phase:getPhase()}),qr()]);
    if(ticket!==serial)return;
    room=data;base=data.origins?.[0]||location.origin;
    counts=[0,0,0,0];clearTimeout(timer);poll()
   }
   if($('#modal').dataset.kind!=='Audience'||!$('#modal').open)return;
   const origins=room.origins||[];
   show('Audience','Join the show','<p>Scan the code to send a burst of color to the stage.</p><div class="qrCard"></div><div id="pulseCount"></div><div class="urlBox"><a target="_blank" rel="noopener" id="roomLink"></a><button class="icon" id="copy" aria-label="Copy audience link">'+icon('copy')+'</button></div><p class="muted" id="roomInfo"></p><div id="network"></div><div class="actions"><button id="endRoom">End room</button><button id="pinRoom" class="primary"></button></div>');
   $('#roomInfo').textContent=room.origins?(origins.length?'Connect phones to the same Wi-Fi or hotspot as this laptop.':'No Wi-Fi address found. Connect the laptop to a network and create a new room.'):'Phones need access to this site. For a private rehearsal, open the link in a second tab. For an audience without sign-in, use the local event kit.';
   notice();
   function refresh(){
    const link=base+'/?join='+room.id;
    const q=window.qrcode(0,'M');q.addData(link);q.make();
    const svg=q.createSvgTag({cellSize:6,margin:24,scalable:true});
    $('.qrCard').innerHTML=svg;pin.innerHTML=svg;
    $('#roomLink').textContent=link;$('#roomLink').href=link;
   }
   refresh();
   if(origins.length>1){
    const sel=document.createElement('select');for(const o of origins)sel.add(new Option(o,o));sel.value=base;sel.onchange=()=>{base=sel.value;refresh()};
    $('#network').textContent='Wi-Fi address ';$('#network').append(sel)
   }
   $('#copy').onclick=async e=>{let btn=e.currentTarget;try{await navigator.clipboard.writeText($('#roomLink').href);btn.textContent='✓';setTimeout(()=>btn.innerHTML=icon('copy'),1700)}catch{window.getSelection().selectAllChildren($('#roomLink'))}};
   $('#pinRoom').textContent=pin.classList.contains('hide')?'Pin QR on stage':'Hide stage QR';
   $('#pinRoom').onclick=()=>{pin.classList.toggle('hide');$('#modal').close()};
   $('#endRoom').onclick=async()=>{try{await call({action:'close',id:room.id,host:room.host})}catch(e){if(e.message!=='ended'){notice('Could not end the room. Try again.');return}}
    clearTimeout(timer);room=null;pin.classList.add('hide');$('#modal').close();toast('Audience room closed')};
  }catch{
    if($('#modal').dataset.kind==='Audience'){
     show('Audience','Audience unavailable','<p>Check the network connection, then try again. You can still run the show.</p><div class="actions"><button class="primary" id="retry">Try again</button></div>');$('#retry').onclick=open
    }
  }
 }
 return {open,sync}
}
export function phone(id){
 document.title='Audience • Project Nexus';$('#stage').hidden=true;$('#sky').hidden=true;
 const view=$('#phone');view.hidden=false;
 view.innerHTML='<div><img src="/favicon.svg" alt="GDG"><p class="project">RCPIT</p><h1>Light up the stage</h1><p id="phoneInfo" aria-live="polite">Joining the show…</p><div class="pads">'+labels.map((l,i)=>'<button style="--tone:'+colors[i]+'" disabled>'+l+'</button>').join('')+'</div><small id="sent">Tap a color to send a pulse</small></div>';
 let busy=false,active=false,count=0,phase;
 const pads=[...view.querySelectorAll('button')];
 const info=$('#phoneInfo');
 function set(ok){active=ok;pads.forEach(p=>p.disabled=!ok||busy)}
 async function update(){
  try{
   const data=await call(id);phase=data.phase;set(true);info.textContent=({ready:'The show starts soon',opening:'Here we go!',team:'Cheer for the team',burst:'All colors together!',finale:'One team. One campus.'})[phase];view.dataset.mode=phase
  }catch(e){
   set(false);if(e.message==='ended'){info.textContent='This room has closed.';$('.pads').hidden=true;$('#sent').textContent='Thanks for joining!';return}
   info.textContent='Reconnecting…'
  }
  setTimeout(update,1500)
 }
 pads.forEach((p,i)=>p.onclick=async()=>{
   if(busy||!active)return;
   busy=true;set(active);view.style.setProperty('--glow',colors[i]);view.classList.remove('lit');void view.offsetWidth;view.classList.add('lit');
   try{await call({action:'pulse',color:names[i],id});count++;$('#sent').textContent=labels[i]+' sent • '+count+' total';navigator.vibrate?.(25)}
   catch{$('#sent').textContent='Couldn’t send. Try again.'}
   setTimeout(()=>{busy=false;set(active)},380)
 });update()
}
