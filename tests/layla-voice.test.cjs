const {test}=require('node:test');
const assert=require('node:assert/strict');
const s=require('node:fs').readFileSync(require('node:path').join(__dirname,'../assets/tabaq-local-guide.js'),'utf8');
const a=s.indexOf('function createLaylaVoice(host,hooks){'),b=s.indexOf('// END REV239.41 VOICE CONTROLLER',a);
assert.ok(a>=0&&b>a);
const createLaylaVoice=require('node:vm').runInNewContext('('+s.slice(a,b).trim()+')');
function fixture(local=true){
 const events=[],drafts=[],spoken=[],recognizers=[];let visible=true,busy=false,cancelled=0;
 const host={speechSynthesis:{getVoices:()=>[{lang:"en-US",localService:false},{lang:"en-GB",localService:local},{lang:"en-ZA",localService:local}],speak:u=>{spoken.push(u);u.onstart();},cancel:()=>cancelled++},SpeechSynthesisUtterance:class{constructor(text){this.text=text}},SpeechRecognition:class{constructor(){recognizers.push(this)}start(){this.onstart()}abort(){this.aborted=true}},setTimeout:()=>1,clearTimeout:()=>{}};
 const v=createLaylaVoice(host,{visible:()=>visible,busy:()=>busy,draft:t=>drafts.push(t),state:(...e)=>events.push(e)});
 return {v,events,drafts,spoken,recognizers,setVisible:v=>visible=v,setBusy:v=>busy=v,cancelled:()=>cancelled};
}
test('NC3a opt-in, exact text, local English voice',()=>{const f=fixture();assert.equal(f.v.reply('Hello','explain',f.v.begin(),true),false);assert.equal(f.spoken.length,0);assert.equal(f.v.toggle(),true);assert.equal(f.v.reply('Verified text','explain',f.v.begin(),true),true);assert.equal(f.spoken[0].text,'Verified text');assert.equal(f.spoken[0].voice.lang,'en-ZA');f.spoken[0].onend();assert.equal(f.v.phase(),'idle');});
test('NC3a no remote voice or sensitive playback',()=>{assert.equal(fixture(false).v.toggle(),false);const f=fixture();f.v.toggle();assert.equal(f.v.reply('private','privacy',f.v.begin(),false),false);assert.equal(f.v.replay(),false);});
test('NC4a interruption invalidates delayed reply',()=>{const f=fixture();f.v.toggle();const t=f.v.begin();f.v.reply('First','explain',t,true);const u=f.spoken[0];f.v.begin();assert.equal(f.cancelled(),1);u.onend();assert.equal(f.v.reply('Stale','explain',t,true),false);assert.equal(f.v.phase(),'idle');});
test('NC4a explicit dictation creates editable draft only',()=>{const f=fixture();assert.equal(f.recognizers.length,0);assert.equal(f.v.dictate(),true);const r=f.recognizers[0];assert.equal(r.continuous,false);assert.equal(r.interimResults,false);r.onresult({results:[{isFinal:true,0:{transcript:'Warm'}}]});assert.equal(f.drafts[0],'Warm');assert.equal(r.aborted,true);r.onresult({results:[{isFinal:true,0:{transcript:'stale'}}]});assert.equal(f.drafts.length,1);});
test('NC4a busy or hidden cannot capture; close resets opt-in',()=>{const f=fixture();f.setBusy(true);assert.equal(f.v.dictate(),false);f.setBusy(false);f.v.toggle();const t=f.v.begin();f.v.reply('Hello','explain',t,true);f.v.close();assert.equal(f.v.isEnabled(),false);assert.equal(f.v.hasLast(),false);assert.equal(f.v.reply('Delayed','explain',t,true),false);f.setVisible(false);assert.equal(f.v.dictate(),false);});
test('NC5a existing avatar receives listening and speaking cues',()=>{const f=fixture();f.v.toggle();f.v.reply('Hi','recommend',f.v.begin(),true);assert.ok(f.events.some(e=>e[0]==='speaking'&&e[2]==='recommend'));f.v.dictate();assert.ok(f.events.some(e=>e[0]==='listening'&&e[2]==='listen'));assert.equal(f.cancelled(),1);});
test('Voice controller does not add a network transport or auto-send',()=>{assert.ok(s.includes('mountLaylaVoice(form)'));assert.ok(s.includes('voice?.reply('));assert.ok(s.includes('const SHARED_LAYLA_ENDPOINT="https://layla-tabaq-cloud.layla-tabaq-cloud.workers.dev/api/layla"'));assert.doesNotMatch(s.slice(a,b),/\bfetch\s*\(|\.submit\s*\(|getUserMedia\s*\(/);});
