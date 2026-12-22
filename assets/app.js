(function(){
var $=function(i){return document.getElementById(i)};
var BASE=[{n:"Manager",c:"MGR",l:"3"},{n:"Supervisor",c:"SUP",l:"2"},{n:"Delivery Partner",c:"DLP",l:"1"},{n:"Support Executive",c:"SPT",l:"1"},{n:"Admin",c:"ADM",l:"4"}],CR=load("kaavadi-roles")||[],ROLES=BASE.concat(CR);
var L={name:"Full name",empId:"Employee ID",role:"Designation",level:"Access level",phone:"Phone",email:"Email",branch:"Branch",vehicle:"Vehicle no. (optional)",joined:"Joining date",issued:"Issued",valid:"Valid till",helpline:"Helpline",verify:"Verify page URL (in QR)"};
var DEF={name:"Nikhil Chary Sriramoju",empId:"KVD-MGR-001",role:"Manager",level:"3",phone:"6300556301",email:"sriramojunikhil66@gmail.com",branch:"Thorrur, Telangana",vehicle:"",joined:"16/12/2026",issued:"15/12/2026",valid:"14/12/2027",helpline:"9666918823",verify:"https://nikhil-creat.github.io/kaavadi/verify.html"};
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
function dl(n,t,m){var a=document.createElement("a");a.href=URL.createObjectURL(new Blob([t],{type:m||"application/json"}));a.download=n;a.click()}
function roleBy(f,v){return ROLES.filter(function(r){return r[f]===v})[0]}
/* form */
Object.keys(L).forEach(function(k){var l=document.createElement("label");l.textContent=L[k];var i;
if(k==="role"){i=document.createElement("select");ROLES.forEach(function(r){var o=document.createElement("option");o.textContent=r.n;i.appendChild(o)})}else{i=document.createElement("input");if(k==="vehicle")i.style.textTransform="uppercase"}
i.addEventListener("input",function(){onEdit(k,i.value)});l.appendChild(i);$("form").appendChild(l);F[k]=i});
function setV(k,v){D[k]=v;F[k].value=v}
function setAll(){Object.keys(L).forEach(function(k){F[k].value=D[k]||""})}
function onEdit(k,v){D[k]=k==="vehicle"?v.toUpperCase():v;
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
async function cardsHTML(d,ph){ph=safeImg(ph);var T=tplOf(d.role),cs="--c1:"+T.c1+";--c2:"+T.c2,b=await build(d),n=String(d.name||"Full name"),fs=Math.max(13,Math.min(20,Math.floor(430/n.length))),em=String(d.email||""),efs=em.length>28?8.5:em.length>24?9.5:10.5;
var lg=b.dg.slice(0,6)+" "+b.dg[6]+" "+b.dg.slice(7,13)+" "+b.dg.slice(13,17)+" "+b.dg[17];
var html='<div class="card front" style="'+cs+'"><div class="strip"></div><div class="photo'+(ph?"":" np")+'"'+(ph?' style="background-image:url(\''+esc(ph)+'\')"':"")+'></div>'+
'<svg class="shape" viewBox="0 0 306 485"><path fill="#fff" d="M31,196H125C160,196 172,230 200,263H31Z"/><path style="fill:var(--c1)" d="M190,485V472C190,460 200,457 214,457C238,457 246,442 264,440H306V485Z"/></svg>'+
'<img class="lg" src="assets/logo-tile.jpg" alt="Kaavadi"><div class="name" style="font-size:'+fs+'px">'+esc(n)+'</div>'+
'<div class="pill">'+esc(String(d.role).toUpperCase())+' | LEVEL '+esc(d.level)+'</div>'+
'<div class="kv"><div><b>ID No</b><span>: '+esc(d.empId)+'</span></div><div><b>Joined</b><span>: '+esc(d.joined)+'</span></div><div><b>Phone</b><span>: '+esc(d.phone)+'</span></div><div style="font-size:'+efs+'px"><b>Email</b><span>: '+esc(em)+'</span></div><div>'+(d.vehicle?'<b>Vehicle</b><span>: '+esc(d.vehicle)+'</span>':'<b>Branch</b><span>: '+esc(d.branch)+'</span>')+'</div></div>'+
'<div class="bc">'+b.bar+'<i>'+lg+'</i></div><div class="auth">'+esc(T.tag)+'</div></div>'+
'<div class="card back" style="'+cs+'"><div class="strip"></div><svg class="shape" viewBox="0 0 306 485"><path fill="#fff" d="M0,186C20,170 40,134 85,134H235C265,134 292,128 306,117V335C280,345 265,387 225,387H62C25,387 3,402 0,420Z"/></svg>'+
'<img class="lgl" src="assets/logo-key.png" alt="Kaavadi"><div class="tc">TERMS &amp; CONDITIONS</div>'+
'<div class="terms"><p><b>Identification:</b> Keep this ID badge visible during working hours to confirm identity when needed.</p><p><b>Proper Use:</b> Issued solely for Kaavadi work. It may not be lent, duplicated or used for any non-official purpose.</p><p><b>Security:</b> If lost or compromised, report it to the helpline immediately so access can be disabled.</p></div>'+
'<div class="qrbox">'+b.svg+'</div><div class="det"><div><span>HELPLINE</span><b>'+esc(d.helpline)+'</b></div><div><span>ISSUED</span><b>'+esc(d.issued)+'</b></div><div><span>VALID TILL</span><b>'+esc(d.valid)+'</b></div></div>'+
'<div class="found">If found, return to Kaavadi, '+esc(d.branch)+'</div><div class="idp"><b>ID Number: '+esc(d.empId)+'</b></div><div class="sig">Authorised signatory</div><div class="web">Scan QR to verify</div></div>';
var cut=html.indexOf('<div class="card back"');return{html:html,f:html.slice(0,cut),bk:html.slice(cut),b:b}}
function refresh(sv){if(sv)store("kaavadi-id",{d:D,p:PH});syncTr();clearTimeout(timer);timer=setTimeout(render,120)}
async function render(){var my=++tok,r=await cardsHTML(D,PH);if(my!==tok)return;$("stage").innerHTML=r.html;LAST=r.b;
var info=$("qrinfo");info.textContent="QR: "+TN[r.b.tier]+", "+r.b.mods+" modules (v"+((r.b.mods-17)/4)+"), "+(KEY?"signed, key "+KEY.kid:"unsigned (secure context needed)")+" | Barcode: Code 128, "+r.b.dg.length+" digits with check digit";selfCheck().then(function(t){if(my===tok&&t)info.textContent+=t})}
async function selfCheck(){if(!("BarcodeDetector" in window))return"";try{var det=new BarcodeDetector({formats:["qr_code"]}),sv=$("stage").querySelector(".qrbox svg"),x=new XMLSerializer().serializeToString(sv).replace("<svg",'<svg width="520" height="520"'),im=new Image();im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(x);await im.decode();var cv=document.createElement("canvas");cv.width=cv.height=600;var cx=cv.getContext("2d");cx.fillStyle="#fff";cx.fillRect(0,0,600,600);cx.drawImage(im,40,40,520,520);var r=await det.detect(cv);return r.length&&r[0].rawValue===LAST.url?" | Scan test: passed":" | Scan test: FAILED, enlarge or shorten data"}catch(e){return""}}
/* photo */
$("up").onclick=function(){$("pic").click()};
$("pic").addEventListener("change",function(e){var f=e.target.files[0];if(!f)return;var r=new FileReader();r.onload=function(){var im=new Image();im.onload=function(){var s=Math.min(im.width,im.height),cv=document.createElement("canvas");cv.width=cv.height=480;cv.getContext("2d").drawImage(im,(im.width-s)/2,(im.height-s)*0.12,s,s,0,0,480,480);PH=cv.toDataURL("image/jpeg",.85);refresh(true)};im.src=r.result};r.readAsDataURL(f)});
/* roster */
var SEL=-1;
function safeImg(p){return typeof p==="string"&&(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+\/=]+$/.test(p)||/^assets\/[\w.\-]+$/.test(p))?p:null}
function toast(m,err){var t=document.createElement("div");t.className="toast"+(err?" err":"");t.textContent=m;$("toasts").appendChild(t);setTimeout(function(){t.remove()},err?5000:3500)}
window.toast=toast;
function drawRos(){var q=($("rsearch").value||"").trim().toLowerCase(),l=$("rlist"),t=new Date(),n=0;t.setHours(0,0,0,0);l.innerHTML="";
ROS.forEach(function(e,i){if(q&&(e.d.name+" "+e.d.empId+" "+e.d.role).toLowerCase().indexOf(q)<0)return;n++;
var b=document.createElement("button"),th=document.createElement("span"),m=document.createElement("span"),nm=document.createElement("b"),sm=document.createElement("small"),im=safeImg(e.p);
b.type="button";b.className="ri alt"+(i===SEL?" on":"");th.className="th";if(im)th.style.backgroundImage="url('"+im+"')";else th.textContent=(e.d.name||"?").trim().charAt(0).toUpperCase()||"?";
m.className="mi";nm.textContent=e.d.name||"(no name)";sm.textContent=e.d.empId+" | "+e.d.role;m.appendChild(nm);m.appendChild(sm);b.appendChild(th);b.appendChild(m);
var v=pd(e.d.valid);if(v){var dy=Math.round((v-t)/864e5),x=document.createElement("span");if(dy<0){x.className="ex d";x.textContent="Expired"}else if(dy<=30){x.className="ex w";x.textContent=dy+"d left"}if(x.className)b.appendChild(x)}
b.onclick=function(){pick(i)};l.appendChild(b)});
if(!n){var d=document.createElement("div");d.textContent=ROS.length?"No match":"No saved employees yet";l.appendChild(d)}}
function pick(i){var e=ROS[i];if(!e)return;SEL=i;Object.assign(D,e.d);PH=safeImg(e.p);setAll();refresh(true);drawRos()}
$("rsearch").addEventListener("input",drawRos);
function saveRos(){if(!store("kaavadi-roster",ROS))toast("Browser storage is full. Export the roster and remove some entries.",1)}
$("sv").onclick=function(){if(!String(D.name).trim())return toast("Enter a name before saving",1);var i=ROS.findIndex(function(e){return e.d.empId===D.empId}),e={d:Object.assign({},D),p:PH};if(i>-1)ROS[i]=e;else ROS.push(e);saveRos();SEL=ROS.findIndex(function(x){return x.d.empId===D.empId});drawRos();toast("Saved "+D.name)};
$("dl").onclick=function(){if(SEL<0||!ROS[SEL])return toast("Select an employee first",1);if(!confirm("Delete "+ROS[SEL].d.name+"?"))return;ROS.splice(SEL,1);SEL=-1;saveRos();drawRos()};
$("nw").onclick=function(){var mx=serial(D.empId);ROS.forEach(function(e){mx=Math.max(mx,serial(e.d.empId))});var r=roleBy("n",D.role)||ROLES[2],t=fd(new Date());
Object.assign(D,{name:"",phone:"",email:"",empId:"KVD-"+r.c+"-"+String(mx+1).padStart(3,"0"),joined:t,issued:t,valid:plusYear(t)});PH=null;SEL=-1;setAll();drawRos();refresh(true);F.name.focus()};
async function printAll(sheet){if(!ROS.length)return toast("Save at least one employee first",1);var f=[],b=[],all=[],st=null;
for(var i=0;i<ROS.length;i++){var r=await cardsHTML(ROS[i].d,ROS[i].p);f.push(r.f);b.push(r.bk);all.push(r.html)}
document.body.classList.add("batch");
if(sheet){$("batch").innerHTML='<div class="sheet">'+f.join("")+'</div><div class="sheet bk">'+b.join("")+'</div>';document.body.classList.add("sheetmode");st=document.createElement("style");st.textContent="@page{size:A4;margin:8mm}";document.head.appendChild(st)}else $("batch").innerHTML=all.join("");
var done=function(){document.body.classList.remove("batch","sheetmode");$("batch").innerHTML="";if(st)st.remove();window.removeEventListener("afterprint",done)};window.addEventListener("afterprint",done);window.print()}
$("pa").onclick=function(){printAll(false)};$("pa4").onclick=function(){printAll(true)};
$("ex").onclick=function(){dl("kaavadi-roster.json",JSON.stringify({v:2,roster:ROS,templates:TPL,roles:CR}))};
$("im").onclick=function(){$("rf").click()};
$("rf").addEventListener("change",function(e){var f=e.target.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var j=JSON.parse(r.result);if(!Array.isArray(j)){if(j.templates){Object.assign(TPL,j.templates);store("kaavadi-tpl",TPL)}if(j.roles)j.roles.forEach(function(x){if(x&&x.c&&x.n&&!roleBy("c",x.c)){CR.push(x);ROLES.push(x)}});store("kaavadi-roles",CR);fillRoleSelect();fillTr()}(Array.isArray(j)?j:(j.roster||[])).forEach(function(x){if(!x.d||!x.d.empId)return;var i=ROS.findIndex(function(y){return y.d.empId===x.d.empId});if(i>-1)ROS[i]=x;else ROS.push(x)});saveRos();drawRos()}catch(err){toast("Invalid roster file")}};r.readAsText(f)});
/* auto-fill from pasted text */
function parseText(t){var o={},m=t.match(/[\w.+-]+@[\w-]+\.[\w.-]+/);if(m)o.email=m[0];
m=t.replace(/[\s-]/g,"").match(/(?:\+?91)?([6-9]\d{9})/);if(m)o.phone=m[1];
var low=t.toLowerCase();ROLES.forEach(function(r){if(!o.role&&low.indexOf(r.n.toLowerCase())>-1)o.role=r.n});if(o.role){}else if(/manager/.test(low))o.role="Manager";else if(/supervisor/.test(low))o.role="Supervisor";else if(/admin/.test(low))o.role="Admin";else if(/support/.test(low))o.role="Support Executive";else if(/delivery|rider|partner/.test(low))o.role="Delivery Partner";
var segs=t.split(/[,\n]/).map(function(s){return s.trim()}).filter(Boolean),alpha=/^[A-Za-z .'-]{2,60}$/;
if(segs[0]&&alpha.test(segs[0])&&!/manager|supervisor|admin|support|delivery|rider|partner/i.test(segs[0]))o.name=segs[0].replace(/\b\w/g,function(c){return c.toUpperCase()});
var rest=segs.filter(function(s){return alpha.test(s)&&s!==segs[0]&&!/manager|supervisor|admin|support|delivery|rider|partner|joined|id/i.test(s)});if(rest.length)o.branch=rest[rest.length-1];return o}
function apply(o){o=o||{};["name","phone","email","branch"].forEach(function(k){if(o[k])setV(k,String(o[k]))});if(o.role&&roleBy("n",o.role)){F.role.value=o.role;onEdit("role",o.role)}else refresh(true)}
$("af").onclick=function(){var t=$("paste").value.trim();if(!t)return;(window.KAI&&KAI.ready()?KAI.extract(t,ROLES.map(function(r){return r.n})).then(apply):Promise.reject()).catch(function(){apply(parseText(t))})};
/* keys, NFC */
$("ck").onclick=function(){if(!KEY)return toast("No key yet");var e={};e[KEY.kid]={kty:KEY.pub.kty,crv:KEY.pub.crv,x:KEY.pub.x,y:KEY.pub.y};var s=JSON.stringify(e,null,2);(navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()).then(function(){toast("Copied. Add it inside keys.json in your repo, then push.")}).catch(function(){prompt("Copy this into keys.json:",s)})};
$("kb").onclick=function(){if(KEY&&confirm("This file contains your PRIVATE signing key. Keep it secret."))dl("kaavadi-signing-key.json",JSON.stringify(KEY))};
$("kr").onclick=function(){$("kf").click()};
$("kf").addEventListener("change",function(e){var f=e.target.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{var k=JSON.parse(r.result);if(!k.priv||!k.pub||!k.kid)throw 0;KEY=k;store("kaavadi-key",k);refresh()}catch(x){toast("Invalid key file")}};r.readAsText(f)});
if("NDEFReader" in window){$("nfc").hidden=false;$("nfc").onclick=function(){try{new NDEFReader().write({records:[{recordType:"url",data:LAST.url}]}).then(function(){toast("NFC tag written. Needs NTAG215 or larger. Tap to test.")}).catch(function(e){toast("NFC: "+e.message)})}catch(e){toast("NFC not available")}}}
window.resetAll=function(){try{localStorage.removeItem("kaavadi-id")}catch(e){}location.reload()};

/* templates, custom roles, CSV, voice, share, install, insights */
var TD={MGR:{c1:"#424661",c2:"#19e3a0",tag:"MANAGEMENT"},SUP:{c1:"#0f5e6b",c2:"#fbbf24",tag:"SUPERVISION"},DLP:{c1:"#1f6f3d",c2:"#ff8a00",tag:"FIELD TEAM"},SPT:{c1:"#3b3f9e",c2:"#38bdf8",tag:"SUPPORT"},ADM:{c1:"#7a1f2b",c2:"#f5f5f5",tag:"ADMIN"}};
var TPL=load("kaavadi-tpl")||{},PRE=[["Slate","#424661","#19e3a0"],["Teal","#0f5e6b","#fbbf24"],["Forest","#1f6f3d","#ff8a00"],["Indigo","#3b3f9e","#38bdf8"],["Crimson","#7a1f2b","#f5f5f5"],["Midnight","#1b2433","#ffd166"],["Kaavadi Red","#b91c1c","#f59e0b"],["Brand Green","#166534","#fb923c"]];
function hexOk(h){return/^#[0-9a-f]{6}$/i.test(h)}
function lum(r,g,b){return(.299*r+.587*g+.114*b)/255}
function darken(h){var n=parseInt(h.slice(1),16),r=n>>16&255,g=n>>8&255,b=n&255,k=0;while(lum(r,g,b)>.38&&k++<14){r*=.88;g*=.88;b*=.88}return"#"+[r,g,b].map(function(x){return("0"+Math.round(x).toString(16)).slice(-2)}).join("")}
function tplOf(role){var r=roleBy("n",role),b=TD[r?r.c:""]||{c1:"#424661",c2:"#19e3a0",tag:"AUTHORISED STAFF"},o=TPL[r?r.c:""]||{};
return{c1:hexOk(o.c1)?o.c1:b.c1,c2:hexOk(o.c2)?o.c2:b.c2,tag:o.tag!==undefined?String(o.tag).slice(0,24):b.tag}}
function fillRoleSelect(){var s=F.role,v=s.value;s.innerHTML="";ROLES.forEach(function(r){var o=document.createElement("option");o.textContent=r.n;s.appendChild(o)});s.value=v||D.role}
function fillTr(){var s=$("tr"),v=s.value;s.innerHTML="";ROLES.forEach(function(r){var o=document.createElement("option");o.textContent=r.n;s.appendChild(o)});s.value=v||D.role}
function syncTr(){var s=$("tr");if(s&&roleBy("n",D.role)&&s.value!==D.role){s.value=D.role;loadTpl()}}
function curR(){return roleBy("n",$("tr").value)||ROLES[0]}
function loadTpl(){var t=tplOf(curR().n);$("tc1").value=t.c1;$("tc2").value=t.c2;$("ttag").value=t.tag}
function saveTpl(){var r=curR(),c1=$("tc1").value;if(hexOk(c1)&&lum.apply(0,[parseInt(c1.slice(1,3),16),parseInt(c1.slice(3,5),16),parseInt(c1.slice(5,7),16)])>.38){c1=darken(c1);$("tc1").value=c1}
TPL[r.c]={c1:c1,c2:$("tc2").value,tag:$("ttag").value};store("kaavadi-tpl",TPL);refresh()}
$("tp").innerHTML='<option value="">Apply preset...</option>'+PRE.map(function(p,i){return'<option value="'+i+'">'+p[0]+'</option>'}).join("");
$("tp").onchange=function(){var p=PRE[$("tp").value];if(!p)return;$("tc1").value=p[1];$("tc2").value=p[2];$("tp").value="";saveTpl()};
$("tr").onchange=function(){F.role.value=$("tr").value;onEdit("role",$("tr").value);loadTpl()};
["tc1","tc2","ttag"].forEach(function(i){$(i).addEventListener("input",saveTpl)});
$("trs").onclick=function(){delete TPL[curR().c];store("kaavadi-tpl",TPL);loadTpl();refresh()};
$("tra").onclick=function(){if(!confirm("Reset all role templates?"))return;TPL={};store("kaavadi-tpl",TPL);loadTpl();refresh()};
$("nra").onclick=function(){var n=$("nrn").value.trim(),c=$("nrc").value.trim().toUpperCase(),l=String(Math.max(1,Math.min(9,parseInt($("nrl").value)||1)));
if(!/^[A-Za-z][A-Za-z ]{1,29}$/.test(n)||!/^[A-Z]{2,5}$/.test(c))return toast("Name needs letters only, code needs 2 to 5 letters");if(roleBy("c",c)||roleBy("n",n))return toast("That role name or code already exists");
var r={n:n,c:c,l:l};CR.push(r);ROLES.push(r);store("kaavadi-roles",CR);fillRoleSelect();fillTr();$("tr").value=n;$("tr").onchange();$("nrn").value=$("nrc").value=""};
function insights(){var t=new Date();t.setHours(0,0,0,0);var by={},soon=[],exp=[];ROS.forEach(function(e){var r=roleBy("n",e.d.role),k=r?r.c:"?",v=pd(e.d.valid);by[k]=(by[k]||0)+1;if(!v)return;var dy=Math.round((v-t)/864e5);if(dy<0)exp.push(e.d.name);else if(dy<=30)soon.push(e.d.name+" ("+dy+"d)")});
$("ins").textContent=ROS.length?ROS.length+" employees ("+Object.keys(by).map(function(k){return k+" "+by[k]}).join(", ")+")"+(soon.length?" | Expiring in 30 days: "+soon.join(", "):"")+(exp.length?" | Expired: "+exp.join(", "):""):"No saved employees yet."}
var _dr=drawRos;drawRos=function(){_dr();insights()};
$("ecsv").onclick=function(){var q=function(v){return'"'+String(v==null?"":v).replace(/"/g,'""')+'"'},cols=["name","empId","role","level","phone","email","branch","joined","issued","valid"];
dl("kaavadi-roster.csv",[cols.join(",")].concat(ROS.map(function(e){return cols.map(function(c){return q(e.d[c])}).join(",")})).join("\n"),"text/csv")};
$("icsv").onclick=function(){$("cf2").click()};
$("cf2").addEventListener("change",function(e){var f=e.target.files[0];if(!f)return;var r=new FileReader();r.onload=function(){var ls=r.result.split(/\r?\n/).filter(Boolean),n=0,mx=serial(D.empId),t=fd(new Date());if(ls.length&&/name/i.test(ls[0]))ls.shift();
ROS.forEach(function(x){mx=Math.max(mx,serial(x.d.empId))});
ls.forEach(function(l){var c=l.split(",").map(function(s){return s.trim().replace(/^"|"$/g,"")});if(!c[0])return;var ro=roleBy("n",c[1])||roleBy("n","Delivery Partner")||ROLES[0];mx++;
ROS.push({d:Object.assign({},DEF,{name:c[0],role:ro.n,level:ro.l,empId:"KVD-"+ro.c+"-"+String(mx).padStart(3,"0"),phone:String(c[2]||"").replace(/\D/g,"").slice(-10),email:c[3]||"",branch:c[4]||DEF.branch,vehicle:String(c[5]||"").toUpperCase().slice(0,16),joined:t,issued:t,valid:plusYear(t),verify:D.verify,helpline:D.helpline}),p:null});n++});
saveRos();drawRos();toast(n+" employees imported. Add photos by opening each one.")};r.readAsText(f)});
var SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)$("mic").hidden=true;else $("mic").onclick=function(){var r=new SR();r.lang=$("lang").value;r.interimResults=false;r.onresult=function(e){$("paste").value=e.results[0][0].transcript};r.onerror=function(e){toast("Voice input: "+e.error)};r.start()};
$("shr").onclick=function(){if(navigator.share)navigator.share({title:D.name+" | Kaavadi ID",url:LAST.url}).catch(function(){});else(navigator.clipboard?navigator.clipboard.writeText(LAST.url):Promise.reject()).then(function(){toast("Verify link copied")}).catch(function(){prompt("Verify link:",LAST.url)})};
var IP=null;window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();IP=e;$("inst").hidden=false});$("inst").onclick=function(){if(IP){IP.prompt();IP=null;$("inst").hidden=true}};
window.KID={setPhoto:function(u){PH=safeImg(u);refresh(true)},url:function(){return LAST.url||""}};
fillTr();loadTpl();
/* init */
var s=load("kaavadi-id");if(s&&s.d){Object.keys(DEF).forEach(function(k){if(s.d[k]!==undefined)D[k]=s.d[k]});if(s.p!==undefined)PH=s.p===null?null:(safeImg(s.p)||PH)}
if(!/verify\.html$/.test(D.verify)||/kaavadi-id-card/.test(D.verify))D.verify=DEF.verify;
ROS=(load("kaavadi-roster")||[]).filter(function(e){return e&&e.d&&e.d.empId});drawRos();setAll();$("tr").value=D.role;loadTpl();
ensureKey().catch(function(){}).then(render);
if("serviceWorker" in navigator&&location.protocol.indexOf("http")===0)navigator.serviceWorker.register("sw.js").catch(function(){});
})();
