import {icon} from './icons.js';
import {colors} from './sky.js';
const $=s=>document.querySelector(s);
const sample=[['Aanya Shah','Organizer'],['Rohan Mehta','Technical Lead'],['Kabir Joshi','Design Lead'],['Ira Kulkarni','Community Lead']].map(([name,role],photo)=>({name,role,photo}));
export const escape=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const sampleUsed=t=>t.some(x=>Number.isInteger(x.photo));
function decode(s){
 const a=JSON.parse(s);if(!Array.isArray(a)||!a.length||a.length>200)throw Error('Select a Nexus team file with 1 to 200 members.');
 return a.map(m=>{
  if(!m||typeof m.name!=='string'||!m.name.trim()||typeof m.role!=='string'||!m.role.trim())throw Error('Each entry needs a name and role.');
  return {name:m.name.trim().slice(0,60),role:m.role.trim().slice(0,48),photo:([0,1,2,3].includes(m.photo)||typeof m.photo==='string'&&/^data:image\/(webp|jpeg|png);base64,[a-z0-9+/=]+$/i.test(m.photo))?m.photo:null}
 })
}
function database(){
 return new Promise((resolve,reject)=>{const req=indexedDB.open('NexusRCPIT',1);req.onupgradeneeded=()=>req.result.createObjectStore('data');req.onsuccess=()=>resolve(req.result);req.onerror=reject})
}
async function storage(value){
 const db=await database();try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction('data',value?'readwrite':'readonly'),s=tx.objectStore('data'),q=value?s.put(value,'lineup'):s.get('lineup');
  tx.oncomplete=()=>resolve(q.result);tx.onabort=tx.onerror=reject
 })}finally{db.close()}
}
export function portrait(m,i){
 const pic=document.createElement('div');pic.className='portrait';pic.style.setProperty('--c',colors[i%4]);
 if(Number.isInteger(m.photo)){pic.style.backgroundImage='url(/show/people.webp)';pic.style.backgroundSize='200% 200%';pic.style.backgroundPosition=(m.photo%2*100)+'% '+(Math.floor(m.photo/2)*100)+'%'}
 else if(m.photo){pic.style.backgroundImage='url("'+m.photo+'")'}
 else{pic.textContent=m.name.split(/\s+/).map(x=>x[0]).slice(0,2).join('').toUpperCase();pic.style.backgroundImage='linear-gradient(160deg,transparent,#01010bcf)'}
 return pic
}
async function resize(file){
 if(!/^image\/(webp|png|jpeg|avif)$/i.test(file.type))throw Error('Choose a JPG, PNG, WebP or AVIF photo.');
 const b=await createImageBitmap(file),len=Math.min(b.width,b.height),c=document.createElement('canvas');c.width=c.height=Math.min(860,len);
 c.getContext('2d').drawImage(b,(b.width-len)/2,(b.height-len)*.33,len,len,0,0,c.width,c.height);b.close();return c.toDataURL('image/webp',.88)
}
export async function readTeam(){
 try{let saved=await storage();if(saved)return decode(saved)}catch{}
 return sample
}
export function editTeam(show,team,apply){
 let draft=team.map(m=>({...m}));
 show('Team','Team lineup','<p id="teamNote"></p><div class="actions" id="manage"><button id="add" class="glass">'+icon('plus')+'Member</button><button id="fresh">New lineup</button><button id="restore">Samples</button></div><div id="members"></div><div id="issue" role="alert"></div><div class="actions"><button id="import">Import</button><button id="export">Export</button><button class="primary" id="save">Save team</button></div><p class="muted">Saved in this browser. Export a JSON backup to move the lineup and photos to another laptop.</p>');
 const list=$('#members'),issue=$('#issue');
 function paint(){
  $('#teamNote').textContent=sampleUsed(draft)?'The starter lineup uses fictional names and AI portraits. Tap a photo to replace it.':'Use the chevrons to change the reveal order. Tap a portrait to choose a photo.';
  list.replaceChildren();issue.textContent='';
  draft.forEach((m,i)=>{
   const row=document.createElement('div');row.className='row';const n=i+1;
   row.innerHTML='<button class="photo" title="Change photo" aria-label="Change photo '+n+'">'+icon('camera')+'</button><div class="fields"><input autocomplete="off" maxlength="60" placeholder="Full name" aria-label="Name '+n+'" value="'+escape(m.name)+'"><input autocomplete="off" maxlength="48" placeholder="Role" aria-label="Role '+n+'" value="'+escape(m.role)+'"></div><div class="order"><button aria-label="Move member '+n+' up" '+(i===0?'disabled':'')+'>'+icon('up')+'</button><button aria-label="Move member '+n+' down" '+(i===draft.length-1?'disabled':'')+'>'+icon('down')+'</button></div><button class="icon" aria-label="Remove member '+n+'">'+icon('x')+'</button>';
   const [upload,up,down,remove]=row.querySelectorAll('button'),[name,role]=row.querySelectorAll('input');
   upload.prepend(portrait(m,i));name.oninput=()=>{m.name=name.value};role.oninput=()=>m.role=role.value;
   const move=j=>{draft.splice(j,0,draft.splice(i,1)[0]);paint();list.children[j].scrollIntoView({block:'nearest'})};
   up.onclick=()=>move(i-1);down.onclick=()=>move(i+1);remove.onclick=()=>{draft.splice(i,1);paint()};
   upload.onclick=()=>pick('image/jpeg,image/png,image/webp,image/avif',async file=>{m.photo=await resize(file);paint()});
   list.append(row)
  })
 }
 function pick(accept,process){
  const input=document.createElement('input');input.type='file';input.accept=accept;
  input.onchange=async()=>{if(input.files[0])try{await process(input.files[0])}catch(err){issue.textContent=err.message||'Could not load this file.'}};input.click()
 }
 function clean(){
  try{return decode(JSON.stringify(draft))}catch(e){issue.textContent=e.message;const empty=[...list.querySelectorAll('input')].find(input=>!input.value.trim());empty?.focus();return null}
 }
 $('#restore').onclick=()=>{draft=sample.map(x=>({...x}));paint()};
 $('#fresh').onclick=()=>{draft=[];$('#add').click()};
 $('#add').onclick=()=>{if(draft.length>=200){issue.textContent='The lineup holds up to 200 members.';return}
  draft.push({name:'',role:'',photo:null});paint();list.lastElementChild.querySelector('input').focus()};
 $('#import').onclick=()=>pick('.json,application/json',async f=>{draft=decode(await f.text());paint()});
 $('#export').onclick=()=>{const data=clean();if(!data)return;let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='Nexus-Team.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
 $('#save').onclick=async()=>{
  const data=clean();if(!data)return;$('#save').disabled=true;let ok=true;
  try{await storage(JSON.stringify(data))}catch{ok=false}
  apply(data,ok)
 };
 paint()
}
