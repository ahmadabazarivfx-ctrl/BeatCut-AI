"use strict";
const { entrypoints } = require("uxp");
const uxp = require("uxp");
const ppro = require("premierepro");
const fs = uxp.storage.localFileSystem;
const formats = uxp.storage.formats;
let selectedAudio = null, analysis = null;
const $ = id => document.getElementById(id);
const setStatus = (message,type="") => { const n=$("status"); n.textContent=message; n.className="status"+(type?" "+type:""); };
entrypoints.setup({panels:{beatcutPanel:{show(){}}}});
$("chooseAudio").addEventListener("click",async()=>{
 try {
  const file=await fs.getFileForOpening({types:["wav"]}); if(!file)return;
  selectedAudio=file; analysis=null; $("audioName").textContent=file.name;
  $("analyze").disabled=false; $("addMarkers").disabled=true;
  $("bpm").textContent="—"; $("beatCount").textContent="—"; $("duration").textContent="—";
  drawWave([]); setStatus("فایل انتخاب شد. برای شناسایی ضرب‌ها روی «تحلیل موسیقی» بزن.");
 } catch(e){setStatus("خطا در انتخاب فایل: "+e.message,"error");}
});
$("analyze").addEventListener("click",async()=>{
 if(!selectedAudio)return; $("analyze").disabled=true; setStatus("در حال خواندن و تحلیل فایل صوتی…");
 try{
  const raw=await selectedAudio.read({format:formats.binary});
  const wav=decodeWav(raw); analysis=detectBeats(wav.samples,wav.sampleRate);
  $("bpm").textContent=String(analysis.bpm); $("beatCount").textContent=String(analysis.beats.length);
  $("duration").textContent=formatTime(wav.duration); $("confidence").textContent="اعتماد تخمینی: "+analysis.confidence+"%";
  drawWave(analysis.envelope); $("addMarkers").disabled=analysis.beats.length===0;
  setStatus("تحلیل تمام شد. BPM تخمینی "+analysis.bpm+" است. می‌توانی ضرب‌ها را روی سکانس فعال ثبت کنی.","success");
 }catch(e){setStatus(e.message,"error");}finally{$("analyze").disabled=false;}
});
$("addMarkers").addEventListener("click",async()=>{
 if(!analysis)return; $("addMarkers").disabled=true;
 try{
  const project=await ppro.Project.getActiveProject(); if(!project)throw new Error("پروژه فعالی در پریمیر پیدا نشد.");
  const sequence=await project.getActiveSequence(); if(!sequence)throw new Error("ابتدا یک Sequence را در پریمیر فعال کن.");
  const markers=await ppro.Markers.getMarkers(sequence);
  const beats=$("downbeatsOnly").checked?analysis.beats.filter((_,i)=>i%4===0):analysis.beats;
  if(beats.length>500)throw new Error("تعداد Markerها بیش از ۵۰۰ است. فایل کوتاه‌تر یا حالت ضرب اول میزان را انتخاب کن.");
  project.lockedAccess(()=>{
   project.executeTransaction(compoundAction=>{
    beats.forEach((seconds,index)=>{
     const action=markers.createAddMarkerAction("Beat "+String(index+1).padStart(3,"0"),"Comment",ppro.TickTime.createWithSeconds(seconds),ppro.TickTime.createWithSeconds(0),"BeatCut AI | BPM "+analysis.bpm);
     compoundAction.addAction(action);
    });
   },"BeatCut AI - Add Beat Markers");
  });
  setStatus(beats.length+" نشانگر روی سکانس فعال ثبت شد. می‌توانی آن‌ها را در تایم‌لاین ببینی.","success");
 }catch(e){setStatus("ثبت Marker ناموفق بود: "+e.message,"error");}finally{$("addMarkers").disabled=false;}
});
function decodeWav(buffer){
 const v=new DataView(buffer);
 if(v.byteLength<44||tag(v,0)!=="RIFF"||tag(v,8)!=="WAVE")throw new Error("نسخه اولیه فقط فایل WAV استاندارد را می‌خواند.");
 let o=12,fmt=null,d=-1,size=0;
 while(o+8<=v.byteLength){
  const id=tag(v,o),n=v.getUint32(o+4,true),b=o+8;
  if(id==="fmt "){fmt={code:v.getUint16(b,true),channels:v.getUint16(b+2,true),rate:v.getUint32(b+4,true),align:v.getUint16(b+12,true),bits:v.getUint16(b+14,true)};if(fmt.code===65534&&n>=40)fmt.code=v.getUint16(b+24,true);}
  else if(id==="data"){d=b;size=Math.min(n,v.byteLength-b);}
  o=b+n+(n%2);
 }
 if(!fmt||d<0||!fmt.channels||!fmt.rate)throw new Error("ساختار WAV معتبر نیست.");
 if(![1,3].includes(fmt.code)||![8,16,24,32].includes(fmt.bits)||(fmt.code===3&&fmt.bits!==32))throw new Error("فرمت WAV پشتیبانی نمی‌شود. PCM 8/16/24/32 یا Float32 لازم است.");
 const count=Math.floor(size/fmt.align),samples=new Float32Array(count);
 for(let i=0;i<count;i++){
  let sum=0;
  for(let c=0;c<fmt.channels;c++){
   const p=d+i*fmt.align+c*(fmt.bits/8);let x;
   if(fmt.code===3)x=v.getFloat32(p,true);
   else if(fmt.bits===8)x=(v.getUint8(p)-128)/128;
   else if(fmt.bits===16)x=v.getInt16(p,true)/32768;
   else if(fmt.bits===24){let z=v.getUint8(p)|(v.getUint8(p+1)<<8)|(v.getUint8(p+2)<<16);if(z&0x800000)z|=0xff000000;x=z/8388608;}
   else x=v.getInt32(p,true)/2147483648;
   sum+=Number.isFinite(x)?x:0;
  } samples[i]=sum/fmt.channels;
 }
 return {samples,sampleRate:fmt.rate,duration:count/fmt.rate};
}
function tag(v,o){return String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3));}
function detectBeats(samples,sampleRate){
 const hop=Math.max(1,Math.floor(sampleRate*.01)),n=Math.floor(samples.length/hop);
 if(n<100)throw new Error("فایل صوتی خیلی کوتاه است.");
 const energy=new Float32Array(n);let prev=0;
 for(let i=0;i<n;i++){let sum=0,start=i*hop;for(let j=0;j<hop;j+=4){const x=samples[start+j]||0;sum+=x*x;}const rms=Math.sqrt(sum/Math.max(1,Math.ceil(hop/4)));energy[i]=Math.max(0,rms-prev*.82);prev=rms;}
 const smooth=new Float32Array(n);
 for(let i=2;i<n-2;i++)smooth[i]=(energy[i-2]+energy[i-1]+2*energy[i]+energy[i+1]+energy[i+2])/6;
 const mean=smooth.reduce((a,b)=>a+b,0)/n,center=Float32Array.from(smooth,x=>x-mean);
 let bestLag=33,best=-Infinity,second=-Infinity;
 for(let lag=33;lag<=100;lag++){let score=0;for(let i=lag;i<n;i++)score+=center[i]*center[i-lag];if(score>best){second=best;best=score;bestLag=lag;}else if(score>second)second=score;}
 let bpm=Math.round(60/(bestLag*.01));if(bpm<70)bpm*=2;if(bpm>160)bpm=Math.round(bpm/2);
 const periodFrames=Math.max(1,Math.round((60/bpm)/.01)),peaks=[],threshold=Math.max(mean*.7,.00001);
 for(let i=2;i<n-2;i++)if(smooth[i]>=threshold&&smooth[i]>=smooth[i-1]&&smooth[i]>smooth[i+1])peaks.push(i);
 let phase=peaks[0]||0,phaseScore=-Infinity;
 for(const candidate of peaks.slice(0,Math.min(80,peaks.length))){let score=0;for(let t=candidate;t<n;t+=periodFrames)score+=smooth[t]||0;if(score>phaseScore){phaseScore=score;phase=candidate;}}
 const beats=[];for(let t=phase;t<n;t+=periodFrames)beats.push(Number((t*.01).toFixed(3)));
 const envelope=[],bucket=Math.max(1,Math.floor(n/180));
 for(let i=0;i<n;i+=bucket){let m=0;for(let j=i;j<Math.min(i+bucket,n);j++)m=Math.max(m,smooth[j]);envelope.push(m);}
 const confidence=Math.max(1,Math.min(99,Math.round(best>0?best/(Math.abs(second)+1e-9)*35:0)));
 return {bpm,beats,envelope,confidence};
}
function drawWave(values){
 const c=$("waveform"),ctx=c.getContext("2d"),w=Math.max(1,c.clientWidth*2),h=180;c.width=w;c.height=h;ctx.clearRect(0,0,w,h);ctx.strokeStyle="#bfe96b";ctx.lineWidth=2;ctx.beginPath();
 if(!values.length){ctx.strokeStyle="#414852";ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.stroke();return;}
 const max=Math.max(...values,.00001),step=w/values.length;
 values.forEach((v,i)=>{const a=Math.max(2,v/max*h*.42);ctx.moveTo(i*step,(h-a)/2);ctx.lineTo(i*step,(h+a)/2);});ctx.stroke();
}
function formatTime(s){return Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");}