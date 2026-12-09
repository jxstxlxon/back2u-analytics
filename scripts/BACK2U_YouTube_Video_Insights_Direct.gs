/**
 * BACK2U V7.7 production: official YouTube video Analytics windows 7, 28, 90.
 *
 * Auto-negotiates valid YouTube report variants. Never fabricates missing
 * metrics or changes existing lifetime view counts. This is a SOURCE file for
 * the private BACK2U LIVE CONNECTOR Apps Script, not an automatic installer.
 * No new trigger is created until the installer is invoked explicitly.
 */
const B2U_YT_INSIGHTS_URL='https://back2u-cloud.leon-mueller0806.workers.dev/api/direct-video-insights/ingest';
const B2U_YT_INSIGHTS_CHANNEL='UCBnnaMohI_VfKihekEwaQEw';
// Requires BACK2U_Direct_Media_Push.gs (or the installed combined official-source addon)
// for the verified, fresh YouTube_API_All inventory helpers.
function b2uYtInsightsInventory_(){
 const tab=SpreadsheetApp.openById(BACK2U_SPREADSHEET_ID).getSheetByName('YouTube_API_All');
 if(!tab)throw new Error('YouTube_API_All fehlt.');
 b2uDirectVideoSourceIsFresh_(tab,9);
 return [...new Set(b2uMediaRows_(tab,['Video ID','Status','Kanal ID'],c=>
  /^[\w-]{11}$/.test(String(c[0]))&&String(c[1]).toLowerCase()==='public'&&c[2]===B2U_YT_INSIGHTS_CHANNEL?String(c[0]):null))];
}
function back2uYouTubeVideoInsightsDirect(){
 if(typeof YouTube==='undefined'||typeof YouTubeAnalytics==='undefined')throw new Error('YouTube APIs fehlen.');
 const secret=PropertiesService.getScriptProperties().getProperty('BACK2U_CLOUDFLARE_FEED_SECRET');
 if(!secret||secret.length<24)throw new Error('Bestehender sicherer BACK2U Cloudflare Feed-Zugang fehlt.');
 const channels=YouTube.Channels.list('id',{mine:true});
 if(!(channels?.items||[]).some(c=>c.id===B2U_YT_INSIGHTS_CHANNEL))throw new Error('Falscher YouTube-Kanal.');
 const ids=b2uYtInsightsInventory_(),batches=[];
 for(let i=0;i<ids.length;i+=50)batches.push(ids.slice(i,i+50));
 const endDay=new Date(Date.now()-2*86400000),day=x=>Utilities.formatDate(x,'UTC','yyyy-MM-dd'),end=day(endDay);
 const base=['views','estimatedMinutesWatched','averageViewDuration','averageViewPercentage','shares'];
 const mapping={views:'views',estimatedMinutesWatched:'watchMinutes',averageViewDuration:'averageViewSeconds',averageViewPercentage:'averageViewPercentage',shares:'shares'};
 let success=0,issues=[];
 for(const days of [7,28,90]){
  const start=day(new Date(endDay.getTime()-(days-1)*86400000)),rowsByVideo=new Map();
  // Multi-video filters avoid the unpageable, 200-row top-videos report.
  const query=(plan,batch,metrics)=>YouTubeAnalytics.Reports.query({ids:plan.ids,startDate:start,endDate:end,metrics:(metrics||plan.metrics).join(','),dimensions:'video',filters:'video=='+batch.join(','),maxResults:200});
  const strategies=[{ids:'channel==MINE',metrics:base,label:'full/MINE'},{ids:'channel==MINE',metrics:['views'],label:'views/MINE'},{ids:'channel=='+B2U_YT_INSIGHTS_CHANNEL,metrics:['views'],label:'views/channel'}];
  let plan=null,first=null;
  try{
   for(const candidate of strategies){try{first=query(candidate,batches[0]);plan=candidate;break;}catch(_){}}
   if(!plan)throw new Error('Video-filtered analytics query unavailable');
   Logger.log('BACK2U YouTube '+days+' Tage: '+plan.label+', '+ids.length+' Videos in '+batches.length+' Paketen');
   for(let bi=0;bi<batches.length;bi++){
    const response=bi===0?first:query(plan,batches[bi]),allowed=new Set(batches[bi]);
    const sourceNames=(response?.columnHeaders||[]).slice(1).map(x=>x.name),rows=response?.rows||[];
    if(rows.length>batches[bi].length)throw new Error('Unexpected analytics row count');
    for(const row of rows){
     const id=String(row[0]||'');if(!allowed.has(id)||rowsByVideo.has(id))throw new Error('Unexpected or duplicate video');
     const value={};
     for(let j=0;j<sourceNames.length;j++){
      const key=mapping[sourceNames[j]],numeric=Number(row[j+1]);
      if(!key||row[j+1]==null||!Number.isFinite(numeric)||numeric<0)continue;
      value[key+days+'d']=['averageViewSeconds','averageViewPercentage'].includes(key)?Math.round(numeric*100)/100:Math.round(numeric);
     }
     if(Object.keys(value).length)rowsByVideo.set(id,{id,metrics:value});
    }
   }
   if(!rowsByVideo.size)throw new Error('No valid video metrics');
   // Optional engaged views use the same complete inventory; never substitute zero.
   try{
    const engaged=new Map();
    for(const batch of batches){
     const allowed=new Set(batch),more=query(plan,batch,['engagedViews']);
     for(const row of more?.rows||[]){const id=String(row[0]),n=Number(row[1]);if(allowed.has(id)&&row[1]!=null&&Number.isSafeInteger(n)&&n>=0)engaged.set(id,n);}
    }
    for(const [id,n] of engaged){const entry=rowsByVideo.get(id);if(entry)entry.metrics['engagedViews'+days+'d']=n;}
   }catch(_){Logger.log('YouTube '+days+' Tage: optionale engagedViews nicht verfügbar');}
   const payload={schema:1,platform:'yt',accountId:B2U_YT_INSIGHTS_CHANNEL,snapshotDate:day(new Date()),periodDays:days,periodStart:start,periodEnd:end,videos:[...rowsByVideo.values()]};
   const response=UrlFetchApp.fetch(B2U_YT_INSIGHTS_URL,{method:'post',contentType:'application/json',headers:{Authorization:'Bearer '+secret},payload:JSON.stringify(payload),muteHttpExceptions:true});
   if(response.getResponseCode()!==200)throw new Error('Cloudflare HTTP '+response.getResponseCode());
   success++;Logger.log('BACK2U Production YouTube '+days+' Tage · '+payload.videos.length+' Videos: HTTP 200');
  }catch(e){issues.push(days+'d: '+String(e?.message||e).slice(0,150));}
 }
 if(success!==3)throw new Error('YouTube-Videoanalysen nur '+success+'/3 Zeiträumen erfolgreich: '+issues.join('; '));
 return {windows:success,inventory:ids.length};
}

function back2uInstallYouTubeVideoInsightsDirect(){
 back2uYouTubeVideoInsightsDirect();
 const name='back2uYouTubeVideoInsightsDirect';
 if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()===name))
  ScriptApp.newTrigger(name).timeBased().inTimezone('Europe/Berlin').atHour(10).everyDays(1).create();
 Logger.log('YouTube Videoanalysen täglich eingerichtet.');
}
