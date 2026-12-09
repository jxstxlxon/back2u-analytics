/* V8.7.1: D1-only official-source-first cutover guard.
 * No deletes, API keys, OAuth calls or snapshot writes. */
const MS=86400000;
const SOURCE_KEYS={
 instagramDays:['direct_ig_daily_v1'],instagramMedia:['direct_media_v1'],
 instagramFollowers:['ig_profile'],youtubeExtras:['yt_analytics_daily'],
 audience:['direct_audience_v1','audience_v1']
};
const utc=now=>new Date(now).toISOString().slice(0,10);
const number=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0;
const days=now=>Array.from({length:7},(_,i)=>
 utc(Date.parse(utc(now)+'T00:00:00Z')-(8-i)*MS));
const within=(iso,now,limit)=>{
 const time=Date.parse(String(iso||''));
 return Number.isFinite(time)&&time>=now-limit*MS&&time<=now+600000;
};
const freshDay=(str,now,limit)=>{
 const day=String(str||'');
 const at=/^\d{4}-\d{2}-\d{2}$/.test(day)?Date.parse(day+'T00:00:00Z'):NaN;
 const today=Date.parse(utc(now)+'T00:00:00Z');
 return Number.isFinite(at)&&at>=today-limit*MS&&at<=today;
};
function entry(ok,why,through=null){return{ready:!!ok,reason:why,dataThrough:through}}
function check(source,records,now){
 if(source==='instagramDays'){
  const r=records.direct_ig_daily_v1,by=new Map((r?.daily||[]).map(x=>[x.date,x.metrics]));
  const complete=days(now).every(d=>['views','reach','interactions','likes','comments']
   .every(k=>number(by.get(d)?.[k])));
  const ok=r?.schema===1&&r.source==='Meta Graph API (account daily)'&&
   within(r.updatedAt,now,3)&&complete;
  return entry(ok,ok?'direct_meta_verified':'direct_meta_daily_stale_or_incomplete',
   r?.daily?.at(-1)?.date||null);
 }
 if(source==='instagramMedia'){
  const r=records.direct_media_v1?.platforms?.ig,v=r?.videos||[];
  const valid=Array.isArray(v)?v.filter(x=>['views','reach','likes','comments'].every(k=>number(x[k]))).length:0;
  const ok=r?.source==='Meta Instagram API (direct sheet)'&&
   freshDay(r.snapshotDate,now,2)&&within(r.updatedAt,now,3)&&
   v.length>=10&&valid>=10&&valid>=Math.ceil(v.length*.8);
  return entry(ok,ok?'direct_meta_verified':'direct_media_stale_or_incomplete',r?.snapshotDate||null);
 }
 if(source==='instagramFollowers'){
  const p=records.ig_profile,ok=p?.username==='lxon_jxmpstyle'&&
   Number.isSafeInteger(p.followers)&&p.followers>=0&&within(p.updatedAt,now,2);
  return entry(ok,ok?'direct_meta_verified':'direct_followers_stale_or_missing',p?.updatedAt||null);
 }
 if(source==='youtubeExtras'){
  const r=records.yt_analytics_daily,by=new Map((r?.daily||[]).map(x=>[x.d,x]));
  const complete=days(now).every(d=>{
   const row=by.get(d);
   return row?.source==='YouTube Analytics API'&&
    ['engagedViews','watchMinutes','averageViewSeconds','shares'].every(k=>number(row[k]));
  });
  const ok=within(r?.updatedAt,now,3)&&complete;
  return entry(ok,ok?'direct_youtube_verified':'direct_youtube_extras_missing',r?.daily?.at(-1)?.d||null);
 }
 if(source==='audience'){
  const r=records.direct_audience_v1,h=records.audience_v1;
  const complete=p=>{
   const q=r?.platforms?.[p];
   return freshDay(q?.snapshotDate,now,3)&&['age','gender','countries'].every(k=>
    Array.isArray(q.audience?.[k])&&q.audience[k].length>=2);
  };
  const ok=h?.schema===1&&h?.audience?.yt&&h?.audience?.ig&&complete('yt')&&complete('ig');
  return entry(ok,ok?'direct_demographics_with_history':'direct_audience_unverified',r?.updatedAt||null);
 }
 return entry(false,'unknown_source');
}
export function assessDirectContinuity(records={},now=Date.now()){
 const sources=Object.fromEntries(Object.keys(SOURCE_KEYS).map(k=>[k,check(k,records,now)]));
 const complete=Object.values(sources).every(x=>x.ready);
 return{schema:1,assessedAt:new Date(now).toISOString(),sources,
  readyForTikTokOnly:complete,releaseApproved:false,
  mode:complete?'official_verified_review_pending':'hybrid_guarded',
  warning:complete?'Metric parity and trial expiry still need verification':
   'Do not disable Windsor source connectors until all direct checks pass'};
}
export async function inspectDirectContinuity(get,now=Date.now()){
 const keys=[...new Set(Object.values(SOURCE_KEYS).flat())];
 const records=Object.fromEntries(await Promise.all(keys.map(async k=>[k,await get(k)])));
 return assessDirectContinuity(records,now);
}
export async function guardWindsorFallback(source,{get,run,now=Date.now(),tiktokOnly=false}={}){
 if(typeof run!=='function')throw Error('Missing fallback runner');
 const keys=SOURCE_KEYS[source];if(!keys)return run();
 try{
  const rec=Object.fromEntries(await Promise.all(keys.map(async k=>[k,await get(k)])));
  const status=check(source,rec,now);
  if(status.ready)return{status:'skipped',source,reason:'official_direct_current',dataThrough:status.dataThrough};
  if(tiktokOnly)return{status:'blocked',source,reason:'direct_missing_in_tiktok_only',dataThrough:status.dataThrough};
 }catch(e){
  if(tiktokOnly)return{status:'blocked',source,reason:'cannot_verify_direct'};
 }
 return run();
}
