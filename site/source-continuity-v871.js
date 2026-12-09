/* BACK2U official source status. Authenticated owner only, no secrets. */
(function(){
'use strict';
const $=sel=>document.querySelector(sel);
const labels={
 instagramDays:'Instagram Tageswerte',instagramFollowers:'Instagram Follower',
 instagramMedia:'Instagram Videokatalog',youtubeExtras:'YouTube Zusatzwerte',
 audience:'YouTube + Instagram Zielgruppen'
};
let active=false,loading=false;
function item(name,data){
 const line=document.createElement('div');line.className='source-continuity-row';
 const label=document.createElement('strong');label.textContent=labels[name]||name;
 const text=document.createElement('span');
 text.textContent=data?.ready===true?'Offizielle API unabhängig ✓':
  'Windsor-Reserve / Direktsync noch nicht vollständig';
 text.dataset.ready=data?.ready===true?'yes':'no';
 const date=document.createElement('small');
 date.textContent=data?.dataThrough?'Letzter Direktbericht: '+data.dataThrough:
  'Direktbericht nicht bestätigt';
 line.append(label,text,date);return line;
}
async function refresh(){
 if(loading||!active)return;
 const target=$('#sourceContinuityReport'),button=$('#sourceContinuityRefresh');
 if(!target)return;
 loading=true;if(button)button.disabled=true;
 try{
  const response=await fetch('/api/source-continuity',{credentials:'same-origin',cache:'no-store'});
  if(!response.ok)throw Error('HTTP '+response.status);
  const audit=await response.json();
  if(audit?.schema!==1||!audit.sources)throw Error('Invalid source status');
  target.replaceChildren();
  const heading=document.createElement('p');
  heading.textContent=audit.readyForTikTokOnly?
   'Die offiziellen Daten decken die geprüften Quellen ab. Vor dem endgültigen Wechsel bleibt ein Parallelvergleich nötig.':
   'Die Umstellung ist noch nicht sicher abgeschlossen. Die alten Werte bleiben erhalten.';
  target.append(heading);
  const list=document.createElement('div');list.className='source-continuity-list';
  for(const k of Object.keys(labels))list.append(item(k,audit.sources[k]));
  target.append(list);
  const foot=document.createElement('p');
  foot.className='source-continuity-foot';
  foot.textContent=audit.windsorMode==='tiktok_only'?
   'Windsor ist auf TikTok eingeschränkt. Fehlende YouTube-/Instagram-Direktwerte bleiben offen.':
   'Windsor bleibt als Reserve erhalten, bis die einzelnen Direktschnittstellen bestätigt sind.';
  target.append(foot);
 }catch(e){
  target.textContent='Aktueller Quellennachweis nicht abrufbar. Alte Daten bleiben erhalten; keine automatische Umstellung.';
 }finally{loading=false;if(button)button.disabled=false}
}
async function init(){
 const pane=$('#sourceContinuityPane'),button=$('#sourceContinuityRefresh');
 if(!pane||!button)return;
 button.addEventListener('click',refresh);
 try{
  const response=await fetch('/api/access',{credentials:'same-origin',cache:'no-store'});
  const data=response.ok?await response.json():null;
  if(data?.role!=='admin')return;
  active=true;pane.hidden=false;await refresh();
 }catch(e){}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});
else init();
window.addEventListener('back2u:auth',init);
})();
