"use strict";
var selectedFile=null, analysis=null;
var $=function(id){return document.getElementById(id);};
function status(message,type){$("status").textContent=message;$("status").className="status"+(type?" "+type:"");}
$("chooseAudio").addEventListener("click",function(){$("audioFile").click();});
$("audioFile").addEventListener("change",function(e){
 var f=e.target.files&&e.target.files[0];if(!f)return;
 selectedFile=f;analysis=null;$("audioName").textContent=f.name;$("analyze").disabled=false;$("addMarkers").disabled=true;
 $("bpm").textContent="—";$("beatCount").textContent="—";$("duration").textContent="—";drawWave([]);
 status("فایل انتخاب شد. برای شناسایی ضرب‌ها روی «تحلیل موسیقی» بزن.");
});
$("analyze").addEventListener("click",function(){
 if(!selectedFile)return;$("analyze").disabled=true;status("در حال خواندن و تحلیل فایل صوتی…");
 var reader=new FileReader();
 reader.onload=function(){
  try{var wav=decodeWav(reader.result);analysis=detectBeats(wav.samples,wav.sampleRate);
   $("bpm").textContent=String(analysis.bpm);$("beatCount").textContent=String(analysis.beats.length);
   $("duration").textContent=formatTime(wav.duration);$("confidence").textContent="اعتماد تخمینی: "+analysis.confidence+"%";
   drawWave(analysis.envelope);$("addMarkers").disabled=analysis.beats.length===0;
   status("تحلیل تمام شد. BPM تخمینی "+analysis.bpm+" است.","success");
  }catch(err){status(err.message,"error");}
  $("analyze").disabled=false;
 };
 reader.onerror=function(){$("analyze").disabled=false;status("خواندن فایل ناموفق بود.","error");};
 reader.readAsArrayBuffer(selectedFile);
});
$("addMarkers").addEventListener("click",function(){
 if(!analysis)return;var beats=analysis.beats;
 if($("downbeatsOnly").checked)beats=beats.filter(function(_,i){return i%4===0;});
 if(!beats.length){status("ضربی برای ثبت وجود ندارد.","error");return;}
 if(beats.length>500){status("تعداد نشانگرها بیش از ۵۰۰ است.","error");return;}
 $("addMarkers").disabled=true;status("در حال ثبت نشانگرها روی سکانس فعال…");
 var csv=beats.map(function(x){return x.toFixed(3);}).join(",");
 var call='BeatCutAI_addMarkers("'+csv+'",'+analysis.bpm+')';
 try{
  if(!window.__adobe_cep__||!window.__adobe_cep__.evalScript)throw new Error("CEP bridge is unavailable.");
  window.__adobe_cep__.evalScript(call,function(result){
   $("addMarkers").disabled=false;
   if(result&&result.indexOf("OK:")===0)status(result.substring(3)+" نشانگر روی سکانس فعال ثبت شد.","success");
   else status(result&&result.indexOf("ERROR:")===0?result.substring(6):"Premiere پاسخ معتبری نداد: "+result,"error");
  });
 }catch(err){$("addMarkers").disabled=false;status(err.message,"error");}
});
function decodeWav(buffer){
 var v=new DataView(buffer);if(v.byteLength<44||tag(v,0)!=="RIFF"||tag(v,8)!=="WAVE")throw new Error("فایل WAV استاندارد نیست.");
 var o=12,fmt=null,d=-1,size=0;
 while(o+8<=v.byteLength){var id=tag(v,o),n=v.getUint32(o+4,true),b=o+8;
  if(id==="fmt "){fmt={code:v.getUint16(b,true),channels:v.getUint16(b+2,true),rate:v.getUint32(b+4,true),align:v.getUint16(b+12,true),bits:v.getUint16(b+14,true)};if(fmt.code===65534&&n>=40)fmt.code=v.getUint16(b+24,true);}
  else if(id==="data"){d=b;size=Math.min(n,v.byteLength-b);}o=b+n+(n%2);
 }
 if(!fmt||d<0||!fmt.channels||!fmt.rate)throw new Error("ساختار WAV معتبر نیست.");
 if([1,3].indexOf(fmt.code)<0||[8,16,24,32].indexOf(fmt.bits)<0||(fmt.code===3&&fmt.bits!==32))throw new Error("فقط WAV از نوع PCM 8/16/24/32 یا Float32 پشتیبانی می‌شود.");
 var count=Math.floor(size/fmt.align),samples=new Float32Array(count);
 for(var i=0;i<count;i++){var sum=0;for(var c=0;c<fmt.channels;c++){var p=d+i*fmt.align+c*(fmt.bits/8),x;
  if(fmt.code===3)x=v.getFloat32(p,true);else if(fmt.bits===8)x=(v.getUint8(p)-128)/128;else if(fmt.bits===16)x=v.getInt16(p,true)/32768;
  else if(fmt.bits===24){var z=v.getUint8(p)|(v.getUint8(p+1)<<8)|(v.getUint8(p+2)<<16);if(z&0x800000)z|=0xff000000;x=z/8388608;}else x=v.getInt32(p,true)/2147483648;
  sum+=isFinite(x)?x:0;}samples[i]=sum/fmt.channels;}
 return {samples:samples,sampleRate:fmt.rate,duration:count/fmt.rate};
}
function tag(v,o){return String.fromCharCode(v.getUint8(o),v.getUint8(o+1),v.getUint8(o+2),v.getUint8(o+3));}
function detectBeats(samples,sampleRate){
 var hop=Math.max(1,Math.floor(sampleRate*.01)),n=Math.floor(samples.length/hop);if(n<100)throw new Error("فایل صوتی خیلی کوتاه است.");
 var energy=new Float32Array(n),prev=0;
 for(var i=0;i<n;i++){var sum=0,start=i*hop;for(var j=0;j<hop;j+=4){var x=samples[start+j]||0;sum+=x*x;}var rms=Math.sqrt(sum/Math.max(1,Math.ceil(hop/4)));energy[i]=Math.max(0,rms-prev*.82);prev=rms;}
 var smooth=new Float32Array(n);for(i=2;i<n-2;i++)smooth[i]=(energy[i-2]+energy[i-1]+2*energy[i]+energy[i+1]+energy[i+2])/6;
 var mean=0;for(i=0;i<n;i++)mean+=smooth[i];mean/=n;
 var center=new Float32Array(n);for(i=0;i<n;i++)center[i]=smooth[i]-mean;
 var bestLag=33,best=-Infinity,second=-Infinity;
 for(var lag=33;lag<=100;lag++){var score=0;for(i=lag;i<n;i++)score+=center[i]*center[i-lag];if(score>best){second=best;best=score;bestLag=lag;}else if(score>second)second=score;}
 var bpm=Math.round(60/(bestLag*.01));if(bpm<70)bpm*=2;if(bpm>160)bpm=Math.round(bpm/2);
 var period=Math.max(1,Math.round((60/bpm)/.01)),peaks=[],threshold=Math.max(mean*.7,.00001);
 for(i=2;i<n-2;i++)if(smooth[i]>=threshold&&smooth[i]>=smooth[i-1]&&smooth[i]>smooth[i+1])peaks.push(i);
 var phase=peaks[0]||0,phaseScore=-Infinity;
 for(var q=0;q<Math.min(80,peaks.length);q++){var candidate=peaks[q],s=0;for(var t=candidate;t<n;t+=period)s+=smooth[t]||0;if(s>phaseScore){phaseScore=s;phase=candidate;}}
 var beats=[];for(t=phase;t<n;t+=period)beats.push(Number((t*.01).toFixed(3)));
 var envelope=[],bucket=Math.max(1,Math.floor(n/180));for(i=0;i<n;i+=bucket){var m=0;for(var k=i;k<Math.min(i+bucket,n);k++)m=Math.max(m,smooth[k]);envelope.push(m);}
 var confidence=Math.max(1,Math.min(99,Math.round(best>0?best/(Math.abs(second)+1e-9)*35:0)));
 return {bpm:bpm,beats:beats,envelope:envelope,confidence:confidence};
}
function drawWave(values){var c=$("waveform"),ctx=c.getContext("2d"),w=Math.max(1,c.clientWidth*2),h=180;c.width=w;c.height=h;ctx.clearRect(0,0,w,h);ctx.strokeStyle="#bfe96b";ctx.lineWidth=2;ctx.beginPath();
 if(!values.length){ctx.strokeStyle="#414852";ctx.moveTo(0,h/2);ctx.lineTo(w,h/2);ctx.stroke();return;}
 var max=0;for(var i=0;i<values.length;i++)if(values[i]>max)max=values[i];max=Math.max(max,.00001);var step=w/values.length;
 for(i=0;i<values.length;i++){var a=Math.max(2,values[i]/max*h*.42);ctx.moveTo(i*step,(h-a)/2);ctx.lineTo(i*step,(h+a)/2);}ctx.stroke();}
function formatTime(s){return Math.floor(s/60)+":"+String(Math.floor(s%60)).padStart(2,"0");}
drawWave([]);