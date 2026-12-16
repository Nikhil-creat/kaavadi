(function(){
var $=function(i){return document.getElementById(i)};
var ROLES=[{n:"Manager",c:"MGR",l:"3"},{n:"Supervisor",c:"SUP",l:"2"},{n:"Delivery Partner",c:"DLP",l:"1"},{n:"Support Executive",c:"SPT",l:"1"},{n:"Admin",c:"ADM",l:"4"}];
var L={name:"Full name",empId:"Employee ID",role:"Designation",level:"Access level",phone:"Phone",email:"Email",branch:"Branch",joined:"Joining date",issued:"Issued",valid:"Valid till",helpline:"Helpline",verify:"Verify page URL (in QR)"};
var DEF={name:"Nikhil Chary Sriramoju",empId:"KVD-MGR-001",role:"Manager",level:"3",phone:"6300556301",email:"sriramojunikhil66@gmail.com",branch:"Thorrur, Telangana",joined:"16/12/2026",issued:"15/12/2026",valid:"14/12/2027",helpline:"9666918823",verify:"https://nikhil-creat.github.io/kaavadi/verify.html"};
var D=window.D=Object.assign({},DEF),PH="assets/photo.jpg",ROS=[],KEY=null,LAST={},F={},tok=0,timer;
var TN=["full data","email and branch dropped","minimal data"];
function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function p2(n){return("0"+n).slice(-2)}
function fd(d){return p2(d.getDate())+"/"+p2(d.getMonth()+1)+"/"+d.getFullYear()}
function pd(s){var m=String(s).match(/^(\d{2})\/(\d{2})\/(\d{4})$/);return m?new Date(+m[3],+m[2]-1,+m[1]):null}
function plusYear(s){var d=pd(s);if(!d)return"";d.setFullYear(d.getFullYear()+1);d.setDate(d.getDate()-1);return fd(d)}
function store(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}
function load(k){try{return JSON.parse(localStorage.getItem(k)||"null")}catch(e){return null}}
function serial(id){var m=String(id).match(/(\d+)\D*$/);return m?+m[1]:0}
function dl(n,t){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:"application/json"}));a.download=n;a.click()}
function roleBy(f,v){return ROLES.filter(function(r){return r[f]===v})[0]}
/* form */
Object.keys(L).forEach(function(k){var l=document.createElement("label");l.textContent=L[k];var i;
if(k==="role"){i=document.createElement("select");ROLES.forEach(function(r){var o=document.createElement("option");o.textContent=r.n;i.appendChild(o)})}else i=document.createElement("input");
i.addEventListener("input",function(){onEdit(k,i.value)});l.appendChild(i);$("form").appendChild(l);F[k]=i});
function setV(k,v){D[k]=v;F[k].value=v}
function setAll(){Object.keys(L).forEach(function(k){F[k].value=D[k]||""})}
function onEdit(k,v){D[k]=v;
if(k==="role"){var r=roleBy("n",v);if(r){setV("level",r.l);setV("empId",D.empId.replace(/^KVD-[A-Z]+-/,"KVD-"+r.c+"-"))}}
if(k==="empId"){var m=v.match(/^KVD-([A-Z]+)-/),r2=m&&roleBy("c",m[1]);if(r2){setV("role",r2.n);setV("level",r2.l)}}
if(k==="issued"&&pd(v))setV("valid",plusYear(v));
refresh(true)}
/* keys */
async function ensureKey(){var s=load("kaavadi-key");if(s&&s.priv){KEY=s;return}
if(!(window.crypto&&crypto.subtle))return;
var k=await IDCore.genKey();k.kid=await IDCore.kid(k.pub);KEY=k;store("kaavadi-key",k)}
/* build QR + barcode, auto-fitting QR density */
async function build(d){var pl,q,mods,t;
for(t=0;t<IDCore.TIERS.length;t++){pl=await IDCore.payload(d,KEY&&KEY.priv,KEY&&KEY.kid,t);q=qrcode(0,"L");q.addData(d.verify+"#"+pl);q.make();mods=q.getModuleCount();if(mods<=77)break}
t=Math.min(t,IDCore.TIERS.length-1);var dg=IDCore.digits(d);
return{svg:q.createSvgTag({cellSize:4,margin:0,scalable:true}).replace("<svg",'<svg shape-rendering="crispEdges"'),mods:mods,tier:t,url:d.verify+"#"+pl,bar:IDCore.bars128(dg),dg:dg}}
async function cardsHTML(d,ph){var b=await build(d),n=String(d.name||"Full name"),fs=Math.max(13,Math.min(20,Math.floor(430/n.length))),em=String(d.email||""),efs=em.length>28?8.5:em.length>24?9.5:10.5;
var lg=b.dg.slice(0,6)+" "+b.dg[6]+" "+b.dg.slice(7,13)+" "+b.dg.slice(13,17)+" "+b.dg[17];
var html='<div class="card front"><div class="photo'+(ph?"":" np")+'"'+(ph?' style="background-image:url(\''+esc(ph)+'\')"':"")+'></div>'+
'<svg class="shape" viewBox="0 0 306 485"><path fill="#fff" d="M31,196H125C160,196 172,230 200,263H31Z"/><path fill="#424661" d="M190,485V472C190,460 200,457 214,457C238,457 246,442 264,440H306V485Z"/></svg>'+
'<img class="lg" src="assets/logo-tile.jpg" alt="Kaavadi"><div class="name" style="font-size:'+fs+'px">'+esc(n)+'</div>'+
'<div class="pill">'+esc(String(d.role).toUpperCase())+' | LEVEL '+esc(d.level)+'</div>'+
'<div class="kv"><div><b>ID No</b>: '+esc(d.empId)+'</div><div><b>Joined</b>: '+esc(d.joined)+'</div><div><b>Phone</b>: '+esc(d.phone)+'</div><div style="font-size:'+efs+'px"><b>Email</b>: '+esc(em)+'</div><div><b>Branch</b>: '+esc(d.branch)+'</div></div>'+
'<div class="bc">'+b.bar+'<i>'+lg+'</i></div><div class="auth">AUTHORISED STAFF</div></div>'+
'<div class="card back"><svg class="shape" viewBox="0 0 306 485"><path fill="#fff" d="M0,186C20,170 40,134 85,134H235C265,134 292,128 306,117V335C280,345 265,387 225,387H62C25,387 3,402 0,420Z"/></svg>'+
'<img class="lgl" src="assets/logo-key.png" alt="Kaavadi"><div class="tc">TERMS &amp; CONDITIONS</div>'+
'<div class="terms"><p><b>Identification:</b> Keep this ID badge visible during working hours to confirm identity when needed.</p><p><b>Proper Use:</b> Issued solely for Kaavadi work. It may not be lent, duplicated or used for any non-official purpose.</p><p><b>Security:</b> If lost or compromised, report it to the helpline immediately so access can be disabled.</p></div>'+
'<div class="qrbox">'+b.svg+'</div><div class="det"><div><span>HELPLINE</span><b>'+esc(d.helpline)+'</b></div><div><span>ISSUED</span><b>'+esc(d.issued)+'</b></div><div><span>VALID TILL</span><b>'+esc(d.valid)+'</b></div></div>'+
'<div class="found">If found, return to Kaavadi, '+esc(d.branch)+'</div><div class="idp"><b>ID Number: '+esc(d.empId)+'</b></div><div class="sig">Authorised signatory</div><div class="web">Scan QR to verify</div></div>';
return{html:html,b:b}}
function refresh(sv){if(sv)store("kaavadi-id",{d:D,p:PH});clearTimeout(timer);timer=setTimeout(render,120)}
async function render(){var my=++tok,r=await cardsHTML(D,PH);if(my!==tok)return;$("stage").innerHTML=r.html;LAST=r.b;
$("qrinfo").textContent="QR: "+TN[r.b.tier]+", "+r.b.mods+" modules (v"+((r.b.mods-17)/4)+"), "+(KEY?"signed, key "+KEY.kid:"unsigned (secure context needed)")+" | Barcode: Code 128, "+r.b.dg.length+" digits with check digit"}
/* photo */
$("up").onclick=function(){$("pic").click()};
$("pic").addEventListener("change",function(e){var f=e.target.files[0];if(!f)return;var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var s=Math.min(im.width,im.height),cv=document.createElement("canvas");cv.width=cv.height=480;cv.getContext("2d").drawImage(im,(im.width-s)/2,(im.height-s)*0.12,s,s,0,0,480,480);PH=cv.toDataURL("image/jpeg",.85);refresh(true)};im.src=r.result};r.readAsDataURL(f)});
/* roster */
function drawRos(){var s=$("ros");s.innerHTML="";var o=document.createElement("option");o.value="";o.textContent="Saved employees ("+ROS.length+")";s.appendChild(o);ROS.forEach(function(e,i){var p=document.createElement("option");p.value=i;p.textContent=e.d.name+" ("+e.d.empId+")";s.appendChild(p)})}
function saveRos(){if(!store("kaavadi-roster",ROS))alert("Browser storage is full. Export the roster and remove some entries.")}
$("sv").onclick=function(){var i=ROS.findIndex(function(e){return e.d.empId===D.empId}),e={d:Object.assign({},D),p:PH};if(i>-1)ROS[i]=e;else ROS.push(e);saveRos();drawRos();$("ros").value=String(ROS.findIndex(function(x){return x.d.empId===D.empId}))};
$("ros").onchange=function(){var e=ROS[$("ros").value];if(!e)return;Object.assign(D,e.d);PH=e.p;setAll();refresh(true)};
$("dl").onclick=function(){var i=$("ros").value;if(i===""||!confirm("Delete "+ROS[i].d.name+"?"))return;ROS.splice(i,1);saveRos();drawRos()};
$("nw").onclick=function(){var mx=serial(D.empId);ROS.forEach(function(e){mx=Math.max(mx,serial(e.d.empId))});var r=roleBy("n",D.role)||ROLES[2],t=fd(new Date());
Object.assign(D,{name:"",phone:"",email:"",empId:"KVD-"+r.c+"-"+String(mx+1).padStart(3,"0"),joined:t,issued:t,valid:plusYear(t)});PH=null;setAll();$("ros").value="";refresh(true);F.name.focus()};
$("pa").onclick=async function(){if(!ROS.length){alert("Save at least one employee first");return}
var parts=[];for(var i=0;i<ROS.length;i++)parts.push((await cardsHTML(ROS[i].d,ROS[i].p)).html);
$("batch").innerHTML=parts.join("");document.body.classList.add("batch");
var done=function(){document.body.classList.remove("batch");$("batch").innerHTML="";window.removeEventListener("afterprint",done)};window.addEventListener("afterprint",done);window.print()};
$("ex").onclick=function(){dl("kaavadi-roster.json",JSON.stringify(ROS))};
$("im").onclick=function(){$("rf").click()};
$("rf").addEventListener("change",function(e){var f=e.target.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{JSON.parse(r.result).forEach(function(x){if(!x.d||!x.d.empId)return;var i=ROS.findIndex(function(y){return y.d.empId===x.d.empId});if(i>-1)ROS[i]=x;else ROS.push(x)});saveRos();drawRos()}catch(err){alert("Invalid roster file")}};r.readAsText(f)});
/* auto-fill from pasted text */
function parseText(t){var o={},m=t.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);if(m)o.email=m[0];
m=t.replace(/[\s-]/g,"").match(/(?:\+?91)?([6-9]\d{9})/);if(m)o.phone=m[1];
var low=t.toLowerCase();if(/manager/.test(low))o.role="Manager";else if(/supervisor/.test(low))o.role="Supervisor";else if(/admin/.test(low))o.role="Admin";else if(/support/.test(low))o.role="Support Executive";else if(/delivery|rider|partner/.test(low))o.role="Delivery Partner";
var segs=t.split(/[,\n]/).map(function(s){return s.trim()}).filter(Boolean),alpha=/^[A-Za-z .'-]{2,60}$/;
if(segs[0]&&alpha.test(segs[0])&&!/manager|supervisor|admin|support|delivery|rider|partner/i.test(segs[0]))o.name=segs[0].replace(/\b\w/g,function(c){return c.toUpperCase()});
var rest=segs.filter(function(s){return alpha.test(s)&&s!==segs[0]&&!/manager|supervisor|admin|support|delivery|rider|partner|joined|id/i.test(s)});if(rest.length)o.branch=rest[rest.length-1];return o}
function apply(o){o=o||{};["name","phone","email","branch"].forEach(function(k){if(o[k])setV(k,String(o[k]))});if(o.role&&roleBy("n",o.role)){F.role.value=o.role;onEdit("role",o.role)}else refresh(true)}
$("af").onclick=function(){var t=$("paste").value.trim();if(!t)return;
(window.post&&window.KAAVADI_API?window.post("/api/extract",{text:t}).then(function(j){apply(j.fields)}):Promise.reject()).catch(function(){apply(parseText(t))})};
/* keys, NFC */
$("ck").onclick=function(){if(!KEY)return alert("No key yet");var e={};e[KEY.kid]={kty:KEY.pub.kty,crv:KEY.pub.crv,x:KEY.pub.x,y:KEY.pub.y};var s=JSON.stringify(e,null,2);(navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()).then(function(){alert("Copied. Add it inside keys.json in your repo, then push.")}).catch(function(){prompt("Copy this into keys.json:",s)})};
$("kb").onclick=function(){if(KEY&&confirm("This file contains your PRIVATE signing key. Keep it secret."))dl("kaavadi-signing-key.json",JSON.stringify(KEY))};
$("kr").onclick=function(){$("kf").click()};
$("kf").addEventListener("change",function(e){var f=e.target.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var k=JSON.parse(r.result);if(!k.priv||!k.pub||!k.kid)throw 0;KEY=k;store("kaavadi-key",k);refresh()}catch(x){alert("Invalid key file")}};r.readAsText(f)});
if("NDEFReader" in window){$("nfc").hidden=false;$("nfc").onclick=function(){try{new NDEFReader().write({records:[{recordType:"url",data:LAST.url}]}).then(function(){alert("NFC tag written. Needs NTAG215 or larger. Tap to test.")}).catch(function(e){alert("NFC: "+e.message)})}catch(e){alert("NFC not available")}}}
window.resetAll=function(){try{localStorage.removeItem("kaavadi-id")}catch(e){}location.reload()};
/* init */
var s=load("kaavadi-id");if(s&&s.d){Object.keys(DEF).forEach(function(k){if(s.d[k]!==undefined)D[k]=s.d[k]});if(s.p!==undefined)PH=s.p}
if(!/verify\.html$/.test(D.verify)||/kaavadi-id-card/.test(D.verify))D.verify=DEF.verify;
ROS=load("kaavadi-roster")||[];drawRos();setAll();
ensureKey().catch(function(){}).then(render);
if("serviceWorker" in navigator&&location.protocol.indexOf("http")===0)navigator.serviceWorker.register("sw.js").catch(function(){});
})();
