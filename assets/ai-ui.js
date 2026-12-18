(function(){var $=function(i){return document.getElementById(i)};if(!window.KAI||!$("aisave"))return;
var P=["groq","gemini","anthropic"],log=$("log");
function mt(){var m=KAI.mode();return m==="keys"?"Browser keys: "+KAI.avail().join(", "):m==="proxy"?"Proxy":m==="api"?"Backend API":"Not connected"}
function status(){var c=KAI.cfg(),a=c.auto||{},m=c.models||{};$("aimode").textContent=mt();if($("status"))$("status").textContent="AI: "+mt();
$("aimodels").textContent=KAI.avail().length?"Models in use: "+KAI.avail().map(function(p){return p+" = "+(m[p]||a[p]||KAI.MODELS[p])+(m[p]?" (manual)":a[p]?" (auto)":" (default)")}).join(" | "):""}
function fill(){var c=KAI.cfg(),k=c.keys||{},m=c.models||{};P.forEach(function(p){$("k-"+p).value=k[p]||"";$("m-"+p).value=m[p]||""});$("kbtext").value=c.kb||"";status()}
function add(c,t,meta){var d=document.createElement("div");d.className="msg "+c;d.textContent=t;if(meta){var s=document.createElement("small");s.textContent=meta;d.appendChild(s)}log.appendChild(d);log.scrollTop=log.scrollHeight}
$("aisave").onclick=async function(){var c=KAI.cfg();c.keys={};c.models={};P.forEach(function(p){var k=$("k-"+p).value.trim(),m=$("m-"+p).value.trim();if(k)c.keys[p]=k;if(m)c.models[p]=m});c.kb=$("kbtext").value;KAI.saveCfg(c);status();
if(!KAI.avail().length)return add("a","No key entered. Paste at least one key.");add("a","Detecting the best model for each key...");
var r=await KAI.detectModels();status();var bad=Object.keys(r.errors);add("a",bad.length?"Could not list models for: "+bad.map(function(p){return p+" ("+r.errors[p]+")"}).join(", ")+". Check the key.":"Saved. Using "+Object.keys(r.models).map(function(p){return r.models[p]}).join(", "))};
$("aitest").onclick=function(){KAI.ping().then(function(p){add("a","Connected via "+p)}).catch(function(e){add("a","Failed: "+e.message)})};
$("aiclear").onclick=function(){var c=KAI.cfg();c.keys={};c.auto={};KAI.saveCfg(c);fill()};
function ask(t){t=(t||"").trim();if(!t)return;add("u",t);$("q").value="";
KAI.chat(t,window.D||{},$("prov").value).then(function(j){add("a",j.answer,j.provider+(j.trace&&j.trace.length?" | steps: "+j.trace.map(function(x){return x.tool}).join(" > "):"")+(j.sources&&j.sources.length?" | sources: "+j.sources.join(", "):""))}).catch(function(e){add("a","Sorry: "+e.message)})}
$("send").onclick=function(){ask($("q").value)};$("q").addEventListener("keydown",function(e){if(e.key==="Enter")ask(e.target.value)});
document.querySelectorAll(".chips button").forEach(function(b){b.onclick=function(){ask(b.dataset.q)}});
/* photo: local convolution check, AI vision review, use as ID photo */
var IM=null,o=$("pres");function show(t,sc){var h=document.createElement("div");h.textContent=t;h.style.fontWeight="700";o.appendChild(h);return h}
function row(ok,txt){var d=document.createElement("div"),s=document.createElement("span");s.className=ok?"ok":"no";s.textContent=ok?"PASS ":"FIX ";d.appendChild(s);d.appendChild(document.createTextNode(txt));o.appendChild(d)}
$("pc").addEventListener("change",function(e){var f=e.target.files[0];if(!f)return;var u=URL.createObjectURL(f),im=new Image();im.onload=function(){IM=im;var cv=document.createElement("canvas");cv.width=cv.height=256;var x=cv.getContext("2d");x.drawImage(im,0,0,256,256);var d=x.getImageData(0,0,256,256).data,g=new Float64Array(65536),i;for(i=0;i<65536;i++)g[i]=.299*d[4*i]+.587*d[4*i+1]+.114*d[4*i+2];
var r=KAI.analyze(g,256,256,im.naturalWidth,im.naturalHeight);o.textContent="";show("On-device score: "+r.score+"/100");r.checks.forEach(function(c){row(c.ok,c.name+": "+c.detail)});$("pai").hidden=false;$("puse").hidden=false};im.onerror=function(){o.textContent="Could not read this image"};im.src=u});
function jpeg(max){var s=Math.min(1,max/Math.max(IM.naturalWidth,IM.naturalHeight)),cv=document.createElement("canvas");cv.width=Math.round(IM.naturalWidth*s);cv.height=Math.round(IM.naturalHeight*s);cv.getContext("2d").drawImage(IM,0,0,cv.width,cv.height);return cv.toDataURL("image/jpeg",.8)}
$("pai").onclick=function(){if(!IM)return;var b=$("pai");b.disabled=true;b.textContent="Reviewing...";KAI.reviewPhoto({mime:"image/jpeg",b64:jpeg(768).split(",")[1]}).then(function(r){show("AI review ("+r.provider+"): "+(r.ok?"looks good":"needs changes"));r.issues.forEach(function(t){row(false,t)});if(r.advice)show(r.advice).style.fontWeight="400"}).catch(function(e){show("AI review failed: "+e.message).style.fontWeight="400"}).then(function(){b.disabled=false;b.textContent="AI review"})};
$("puse").onclick=function(){if(!IM||!window.KID)return;var s=Math.min(IM.naturalWidth,IM.naturalHeight),cv=document.createElement("canvas");cv.width=cv.height=480;cv.getContext("2d").drawImage(IM,(IM.naturalWidth-s)/2,(IM.naturalHeight-s)*.12,s,s,0,0,480,480);KID.setPhoto(cv.toDataURL("image/jpeg",.85));document.getElementById("generator").scrollIntoView()};
fill()})();
