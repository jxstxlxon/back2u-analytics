/* BACK2U V8.7.1: OFFICIAL-API orchestrator for PRIVATE Apps Script.
 * Source file only: uploading it to GitHub does not install Apps Script
 * triggers. No API credentials, access tokens or data are embedded here.
 * Existing Windsor Sheets and D1 data are never removed or modified.
 */
const B2U_OFFICIAL_KEY='B2U_OFFICIAL_PIPELINE_V1';
const B2U_OFFICIAL_PHASES=[
 [['youtube_daily','back2uYouTubeDailyRepair'],['youtube_media','back2uYouTubeMediaDirect']],
 [['instagram_daily','back2uInstagramDailyDirect'],['instagram_followers','back2uInstagramFollowerSync']],
 [['youtube_insights','back2uYouTubeVideoInsightsDirect']],
 [['instagram_reel_insights','back2uInstagramReelInsightsDirect']],
 [['youtube_audience','back2uYouTubeAudienceDirect'],['instagram_audience','back2uInstagramAudienceDirect']],
 [['instagram_media','back2uInstagramMediaDirect']]
];
function back2uOfficialPhaseRun(){
 return b2uOfficialPhaseRun_(null);
}
function b2uOfficialPhaseRun_(requestedPhase){
 const lock=LockService.getScriptLock();
 if(!lock.tryLock(1000))throw Error('BACK2U Official API pipeline already running');
 try{
  const props=PropertiesService.getScriptProperties();
  const stamp=new Date(),hour=Number(Utilities.formatDate(stamp,'UTC','H'));
  const phase=requestedPhase===null?Math.floor(hour/4):requestedPhase;
  const old=JSON.parse(props.getProperty(B2U_OFFICIAL_KEY)||'{}');
  const next={schema:1,phase,updatedAt:stamp.toISOString(),
   successes:[],failed:[],previousSuccessAt:old.lastSuccessAt||null};
  const funcs=B2U_OFFICIAL_PHASES[phase]||[];
  for(const [key,name] of funcs){
   try{
    const handler=globalThis[name];
    if(typeof handler!=='function'){next.failed.push({source:key,reason:'function_not_installed'});continue;}
    handler();
    next.successes.push(key);
   }catch(e){
    // Avoid logging error messages or HTTP responses that could contain secrets.
    next.failed.push({source:key,reason:'source_unavailable'});
   }
  }
  if(next.successes.length)next.lastSuccessAt=stamp.toISOString();
  else next.lastSuccessAt=old.lastSuccessAt||null;
  props.setProperty(B2U_OFFICIAL_KEY,JSON.stringify(next));
  Logger.log('BACK2U direct API phase '+phase+': '+next.successes.length+
   ' verified; '+next.failed.length+' unavailable. No Windsor sources changed.');
  if(next.successes.length===0)
   throw Error('No official API report succeeded in phase '+phase);
  return next;
 }finally{lock.releaseLock();}
}
function back2uInstallOfficialPipeline(){
 // Validate the installed YouTube sources independently of the current UTC hour.
 // Instagram failures remain visible in their scheduled phases; Windsor stays on.
 const report=b2uOfficialPhaseRun_(0);
 if(!report.successes.length)throw Error('Official API source is not operational');
 const name='back2uOfficialPhaseRun';
 if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()===name))
  ScriptApp.newTrigger(name).timeBased().everyHours(4).create();
 Logger.log('BACK2U official API pipeline: one 4h trigger installed, Windsor tasks unchanged.');
}
