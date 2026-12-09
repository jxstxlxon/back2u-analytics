import assert from 'node:assert/strict';
import {assessDirectContinuity,guardWindsorFallback,inspectDirectContinuity} from '../cloudflare/source-continuity.js';
const now=Date.parse('2026-12-09T12:00:00Z'),DAY=86400000,ymd=i=>new Date(now-i*DAY).toISOString().slice(0,10);
const sample=keys=>Object.fromEntries(keys.map(k=>[k,5]));
const rows=Array.from({length:7},(_,i)=>ymd(i+2));
const full={
 direct_ig_daily_v1:{schema:1,updatedAt:new Date(now).toISOString(),source:'Meta Graph API (account daily)',
  daily:rows.map(date=>({date,metrics:sample(['views','reach','interactions','likes','comments'])}))},
 yt_analytics_daily:{updatedAt:new Date(now).toISOString(),daily:rows.map(d=>({d,source:'YouTube Analytics API',
  ...sample(['engagedViews','watchMinutes','averageViewSeconds','shares'])}))},
 ig_profile:{username:'lxon_jxmpstyle',followers:2200,updatedAt:new Date(now).toISOString()},
 direct_media_v1:{platforms:{ig:{source:'Meta Instagram API (direct sheet)',
  snapshotDate:ymd(1),updatedAt:new Date(now).toISOString(),
  videos:Array.from({length:11},(_,i)=>({id:String(i),...sample(['views','reach','likes','comments'])}))}}},
 direct_audience_v1:{updatedAt:new Date(now).toISOString(),platforms:Object.fromEntries(['yt','ig'].map(p=>
  [p,{snapshotDate:ymd(1),audience:Object.fromEntries(['age','gender','countries'].map(k=>[k,[['A',50],['B',50]]]))}]))},
 audience_v1:{schema:1,audience:{yt:{age:[]},ig:{age:[]}}}
};
const x=assessDirectContinuity(full,now);
assert.equal(Object.values(x.sources).filter(v=>v.ready).length,5);
assert.equal(x.readyForTikTokOnly,true);assert.equal(x.releaseApproved,false);
let called=0;const get=async k=>full[k],run=async()=>{called++;return{status:'ok'}};
assert.equal((await guardWindsorFallback('instagramMedia',{get,run,now})).status,'skipped');
assert.equal(called,0);
const missing={...full,direct_ig_daily_v1:{...full.direct_ig_daily_v1,daily:full.direct_ig_daily_v1.daily.slice(0,6)}};
assert.equal(assessDirectContinuity(missing,now).sources.instagramDays.ready,false);
assert.equal((await guardWindsorFallback('instagramDays',{get:async k=>missing[k],run,now})).status,'ok');
assert.equal(called,1);
assert.equal((await guardWindsorFallback('instagramDays',{get:async k=>missing[k],run,now,tiktokOnly:true})).status,'blocked');
assert.equal(called,1);
assert.equal((await guardWindsorFallback('instagramMedia',{get:async()=>{throw Error('D1')},run,now})).status,'ok');
assert.equal(called,2);
assert.equal((await inspectDirectContinuity(get,now)).readyForTikTokOnly,true);
assert.equal(assessDirectContinuity({...full,ig_profile:{...full.ig_profile,username:'other'}},now).sources.instagramFollowers.ready,false);
assert.equal(assessDirectContinuity({...full,yt_analytics_daily:{updatedAt:'2026-11-01',daily:[]}},now).sources.youtubeExtras.ready,false);
assert.equal(assessDirectContinuity({...full,audience_v1:{schema:1,audience:{}}},now).sources.audience.ready,false);
assert.equal(assessDirectContinuity({},now).readyForTikTokOnly,false);
console.log('OK Windsor downgrade gate: 5 official-readiness checks, fresh sources skip Windsor, missing direct sources preserve fallback, no writes');
