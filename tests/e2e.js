// End-to-end tests in real Chromium. Run: BASE=http://localhost:8765 node tests/e2e.js
// needs: npm i puppeteer-core @sparticuz/chromium  (and a static server serving the repo root)
const fs=require("fs"),path=require("path"),cp=require("child_process");
const chromium=require("@sparticuz/chromium").default||require("@sparticuz/chromium"),pp=require("puppeteer-core");
const BASE=process.env.BASE||"http://localhost:8765",OUT=process.env.OUT||"/tmp/e2e",ROOT=path.join(__dirname,"..");
fs.mkdirSync(OUT,{recursive:true});
let pass=0,fail=0;const ok=(n,c,d)=>{c?pass++:fail++;console.log((c?"PASS ":"FAIL ")+n+(c||d===undefined?"":"  -> "+d))};
const sl=ms=>new Promise(r=>setTimeout(r,ms));
const CORS={"access-control-allow-origin":"*","access-control-allow-headers":"*","access-control-allow-methods":"*"};
function mockAI(req){const u=req.url(),m=req.method();if(m==="OPTIONS")return req.respond({status:204,headers:CORS});
 const j=(o)=>req.respond({status:200,contentType:"application/json",headers:CORS,body:JSON.stringify(o)});
 if(m==="GET"&&u.includes("api.groq.com"))return j({data:[{id:"whisper-large-v3"},{id:"llama-3.3-70b-versatile"},{id:"llama-guard-4-12b"}]});
 if(m==="GET"&&u.includes("generativelanguage"))return j({models:[{name:"models/gemini-2.5-flash",supportedGenerationMethods:["generateContent"]},{name:"models/gemini-2.5-flash-lite",supportedGenerationMethods:["generateContent"]},{name:"models/text-embedding-004",supportedGenerationMethods:["embedContent"]}]});
 let b={};try{b=JSON.parse(req.postData()||"{}")}catch(e){}
 const sys=b.system||(b.systemInstruction&&b.systemInstruction.parts[0].text)||(b.messages&&b.messages[0]&&b.messages[0].role==="system"?b.messages[0].content:"");
 const text=JSON.stringify(b);let out;
 if(/review employee ID card photos/.test(sys))out='{"ok":false,"issues":["Background is busy"],"advice":"Stand in front of a plain wall."}';
 else if(/Extract employee details/.test(sys))out='{"name":"Sita Devi","role":"Supervisor","phone":"91234 56780","email":"sita@x.in","branch":"Hanamkonda"}';
 else if(/TOOL RESULT/.test(text))out='{"final":"Report it to the helpline 9666918823 right away (policies.md)."}';
 else out='{"tool":"search_policies","input":"lost ID card"}';
 if(u.includes("api.groq.com"))return j({choices:[{message:{content:out}}]});
 if(u.includes("generativelanguage"))return j({candidates:[{content:{parts:[{text:out}]}}]});
 return req.respond({status:404,headers:CORS,body:"{}"})}
(async()=>{
const br=await pp.launch({executablePath:await chromium.executablePath(),args:[...chromium.args,"--no-sandbox"],headless:"shell"});
async function page(w,h,extra,cloud){const p=await br.newPage();const errs=[];p.errs=errs;await p.setBypassServiceWorker(true);await p.setRequestInterception(true);
 p.on("request",r=>{const u=r.url();if(cloud&&cloud(r))return;if(u.startsWith(BASE)||u.startsWith("data:")||u.startsWith("blob:")){if(extra&&extra(r))return;return r.continue()}
  if(/api\.groq\.com|generativelanguage|api\.anthropic\.com/.test(u))return mockAI(r);r.abort()});
 p.on("pageerror",e=>errs.push(e.message));p.on("dialog",d=>d.accept());
 await p.setViewport({width:w,height:h,deviceScaleFactor:1,isMobile:w<600,hasTouch:w<600});return p}
const ev=(p,f,...a)=>p.evaluate(f,...a);
/* ---------- STUDIO ---------- */
let p=await page(1366,900);await p.goto(BASE+"/studio.html",{waitUntil:"load"});await sl(1500);
ok("studio: no JS errors on load",p.errs.length===0,p.errs.join("|"));
ok("studio: two cards rendered",await ev(p,()=>document.querySelectorAll("#stage .card").length)===2);
ok("studio: QR svg and barcode present",await ev(p,()=>!!document.querySelector(".qrbox svg")&&document.querySelectorAll(".bc rect").length>20));
const dup=await ev(p,()=>{const c={};document.querySelectorAll("[id]").forEach(e=>c[e.id]=(c[e.id]||0)+1);return Object.keys(c).filter(k=>c[k]>1)});ok("studio: no duplicate element ids",dup.length===0,dup.join(","));
ok("studio: QR info shows signed full data",/full data.*signed/.test(await ev(p,()=>document.getElementById("qrinfo").textContent)),await ev(p,()=>document.getElementById("qrinfo").textContent));
const inp=async(label,v)=>{await ev(p,(l,v)=>{const lb=[...document.querySelectorAll("#form label")].find(x=>x.textContent.startsWith(l));const i=lb.querySelector("input,select");i.value=v;i.dispatchEvent(new Event("input",{bubbles:true}))},label,v);await sl(350)};
await inp("Full name","Lakshmi Prasanna Devi");ok("form: name updates card",(await ev(p,()=>document.querySelector(".front .name").textContent))==="Lakshmi Prasanna Devi");
await inp("Designation","Delivery Partner");ok("role change: pill, level, ID code and template follow",await ev(p,()=>/DELIVERY PARTNER \| LEVEL 1/.test(document.querySelector(".pill").textContent)&&/KVD-DLP-001/.test(document.querySelector(".kv").textContent)&&/FIELD TEAM/.test(document.querySelector(".auth").textContent)&&document.querySelector(".card.front").getAttribute("style").includes("#1f6f3d")));
await inp("Employee ID","KVD-SUP-005");ok("ID typing auto-detects role",await ev(p,()=>/SUPERVISOR \| LEVEL 2/.test(document.querySelector(".pill").textContent)));
await inp("Issued","01/03/2027");ok("issued date auto-sets valid till",true);
const vt=await ev(p,()=>[...document.querySelectorAll("#form label")].find(x=>x.textContent.startsWith("Valid")).querySelector("input").value);ok("valid till = issued + 1 year - 1 day (leap year 29/02/2028)",vt==="29/02/2028",vt);
await inp("Email","a-very-long-email-address-for-testing@subdomain.example.com");ok("long email shrinks (no overflow)",await ev(p,()=>{const e=document.querySelectorAll(".kv div")[3],c=document.querySelector(".card.front").getBoundingClientRect();return e.getBoundingClientRect().right<=c.right-4}));
await inp("Full name",'<img src=x onerror=window.__x=1> Z');ok("XSS in name is escaped",await ev(p,()=>!window.__x&&!document.querySelector(".front .name img")));
await inp("Full name","Lakshmi Prasanna Devi");await inp("Email","lakshmi@kaavadi.test");
/* templates */
await ev(p,()=>document.querySelector('[data-t="design"]').click());await sl(200);
await ev(p,()=>{const c=document.getElementById("tc1");c.value="#ffee99";c.dispatchEvent(new Event("input",{bubbles:true}))});await sl(300);
const dk=await ev(p,()=>document.getElementById("tc1").value);ok("template: light primary auto-darkens",dk!=="#ffee99"&&/^#[0-9a-f]{6}$/.test(dk),dk);
await ev(p,()=>{const s=document.getElementById("tp");s.value="3";s.dispatchEvent(new Event("change",{bubbles:true}))});await sl(300);
ok("template: preset applies (Indigo)",await ev(p,()=>document.querySelector(".card.front").getAttribute("style").includes("#3b3f9e")));
await ev(p,()=>{const t=document.getElementById("ttag");t.value="RIDERS";t.dispatchEvent(new Event("input",{bubbles:true}))});await sl(250);ok("template: footer tag editable",await ev(p,()=>document.querySelector(".front .auth").textContent==="RIDERS"));
await ev(p,()=>{document.getElementById("nrn").value="Warehouse Staff";document.getElementById("nrc").value="whs";document.getElementById("nrl").value="2";document.getElementById("nra").click()});await sl(500);
ok("custom role: added and selected",await ev(p,()=>/WAREHOUSE STAFF \| LEVEL 2/.test(document.querySelector(".pill").textContent)&&/KVD-WHS-/.test(document.querySelector(".kv").textContent)));
/* roster */
await ev(p,()=>document.querySelector('[data-t="team"]').click());await sl(200);
await ev(p,()=>document.getElementById("sv").click());await sl(300);ok("roster: save adds a list row",await ev(p,()=>document.querySelectorAll("#rlist .ri").length)===1);
await ev(p,()=>document.getElementById("nw").click());await sl(400);ok("roster: new employee increments ID and clears name",await ev(p,()=>/KVD-WHS-0*(\d+)/.test(document.querySelector(".kv").textContent)&&document.querySelector(".front .name").textContent==="Full name"));
const csv=path.join(OUT,"people.csv");fs.writeFileSync(csv,'name,role,phone,email,branch\nRavi Kumar,Delivery Partner,98765 43210,ravi@x.in,Warangal\n"Lata, S",Supervisor,9000000001,,Hyderabad\n');
await(await p.$("#cf2")).uploadFile(csv);await sl(800);ok("csv import: 2 employees added (3 total)",await ev(p,()=>document.querySelectorAll("#rlist .ri").length)===3);
ok("roster insights text",/3 employees/.test(await ev(p,()=>document.getElementById("ins").textContent)),await ev(p,()=>document.getElementById("ins").textContent));
await p.type("#rsearch","ravi");await sl(200);ok("roster: search filters list",await ev(p,()=>document.querySelectorAll("#rlist .ri").length)===1);
await ev(p,()=>document.querySelector("#rlist .ri").click());await sl(500);ok("roster: pick loads employee into card",await ev(p,()=>document.querySelector(".front .name").textContent==="Ravi Kumar"&&/9876543210/.test(document.querySelector(".kv").textContent)));
await ev(p,()=>{document.getElementById("rsearch").value="";document.getElementById("rsearch").dispatchEvent(new Event("input"))});
await ev(p,()=>document.getElementById("dl").click());await sl(300);ok("roster: delete removes row",await ev(p,()=>document.querySelectorAll("#rlist .ri").length)===2);
/* photo upload + check */
await ev(p,()=>document.querySelector('[data-t="card"]').click());
await(await p.$("#pic")).uploadFile(path.join(ROOT,"assets/photo.jpg"));const phOk=await p.waitForFunction(()=>/data:image\/jpeg/.test((document.querySelector(".photo")||{getAttribute(){return""}}).getAttribute("style")||""),{timeout:6000}).then(()=>true,()=>false);ok("photo upload: card shows uploaded photo (data URL)",phOk);
await(await p.$("#pc")).uploadFile(path.join(ROOT,"assets/photo.jpg"));await sl(900);const pcres=await ev(p,()=>document.getElementById("pres").textContent);ok("photo check: on-device score with 5 checks",/On-device score: \d+\/100/.test(pcres)&&(pcres.match(/PASS|FIX/g)||[]).length===5,pcres.slice(0,120));
/* AI (mocked providers) */
await ev(p,()=>document.querySelector('[data-t="ai"]').click());
await ev(p,()=>{document.querySelector("#p-ai details").open=true});await p.type("#k-groq","gsk_test");await p.type("#k-gemini","AIza_test");await p.type("#kbtext","## Night shift\nThe night allowance code is ZEBRA42.");
await ev(p,()=>document.getElementById("aisave").click());await sl(1200);
const ml=await ev(p,()=>document.getElementById("aimodels").textContent);ok("AI: models auto-detected",/groq = llama-3\.3-70b-versatile \(auto\)/.test(ml)&&/gemini = gemini-2\.5-flash \(auto\)/.test(ml),ml);
ok("AI: custom knowledge persisted (id fix)",await ev(p,()=>JSON.parse(localStorage.getItem("kaavadi-ai")).kb.includes("ZEBRA42")));
ok("AI: status badge shows keys",/Browser keys: groq, gemini/.test(await ev(p,()=>document.getElementById("status").textContent)));
await p.type("#q","What if my card is lost?");await p.keyboard.press("Enter");await sl(1500);
const chat=await ev(p,()=>document.getElementById("log").textContent);ok("AI chat: agent used tool and cited source",/helpline 9666918823/.test(chat)&&/search_policies/.test(chat)&&/policies\.md/.test(chat),chat.slice(-220));
await ev(p,()=>document.querySelector('[data-t="card"]').click());await p.type("#paste","sita devi supervisor hanamkonda 9123456780");await ev(p,()=>document.getElementById("af").click());await sl(1500);
ok("AI auto-fill: fields applied",await ev(p,()=>document.querySelector(".front .name").textContent==="Sita Devi"&&/SUPERVISOR/.test(document.querySelector(".pill").textContent)&&/9123456780/.test(document.querySelector(".kv").textContent)));
await ev(p,()=>document.getElementById("pai").click());await sl(1500);ok("AI photo review shows issues from vision model",/Background is busy/.test(await ev(p,()=>document.getElementById("pres").textContent)));
/* print outputs */
await ev(p,()=>{window.print=()=>{window.__pr=1}});
const pdf=async(name,opts)=>{const f=path.join(OUT,name);await p.pdf({path:f,preferCSSPageSize:true,printBackground:true,...opts});const i=cp.execSync("pdfinfo "+f).toString();return{f,pages:+i.match(/Pages:\s+(\d+)/)[1],size:i.match(/Page size:\s+(.*)/)[1]}};
await p.emulateMediaType("print");let r=await pdf("single.pdf");ok("print single: 2 pages of CR80 (54 x 85.6 mm)",r.pages===2&&/15[23]\.\d+ x 24[23]\.\d+/.test(r.size),r.pages+" "+r.size);await p.emulateMediaType("screen");
await ev(p,()=>document.querySelector('[data-t="team"]').click());await ev(p,()=>document.getElementById("pa").click());await sl(900);await p.emulateMediaType("print");r=await pdf("batch.pdf");ok("print all: 2 pages per employee (4 for 2 saved)",r.pages===4&&/15[23]/.test(r.size),r.pages+" "+r.size);await p.emulateMediaType("screen");
await p.reload({waitUntil:"load"});await sl(1200);await ev(p,()=>{window.print=()=>{}});
await ev(p,()=>document.querySelector('[data-t="team"]').click());await ev(p,()=>document.getElementById("pa4").click());await sl(900);await p.emulateMediaType("print");r=await pdf("sheet.pdf");ok("print A4 sheet: A4 pages (fronts + backs)",r.pages>=2&&/59[45]\.\d+ x 84[12]/.test(r.size),r.pages+" "+r.size);await p.emulateMediaType("screen");
/* NFC/Share exposure and tabs */
ok("tabs: security tab shows steps",await ev(p,()=>{document.querySelector('[data-t="secure"]').click();return document.getElementById("p-secure").classList.contains("on")&&!document.getElementById("p-team").classList.contains("on")}));
ok("studio: still no JS errors after all actions",p.errs.length===0,p.errs.join("|"));
/* ---------- VERIFY (real signature flow) ---------- */
const url=await ev(p,()=>KID.url()),key=await ev(p,()=>JSON.parse(localStorage.getItem("kaavadi-key")));
ok("verify url is compact (< 480 chars)",url.length<480,url.length);
const vp=async(u,keys)=>{const q=await page(390,800,r=>{if(r.url().endsWith("keys.json")){r.respond({status:200,contentType:"application/json",body:JSON.stringify(keys)});return true}});await q.goto(u.replace(/^https?:\/\/[^/]+\/[^#]*?verify\.html/,BASE+"/verify.html"),{waitUntil:"load"});await sl(900);const t=await q.evaluate(()=>document.querySelector(".badge").textContent+" || "+[...document.querySelectorAll("dd")].map(x=>x.textContent).join(", "));return{q,t}};
let v=await vp(url,{[key.kid]:key.pub});ok("verify: signed card is VERIFIED",/VERIFIED EMPLOYEE/.test(v.t)&&/Sita Devi/.test(v.t),v.t.slice(0,160));await v.q.screenshot({path:OUT+"/verify-ok.png"});ok("verify: no JS errors",v.q.errs.length===0,v.q.errs.join("|"));await v.q.close();
v=await vp(url,{});ok("verify: unknown key => UNVERIFIED",/UNVERIFIED CARD/.test(v.t),v.t.slice(0,80));await v.q.close();
const flip=url.slice(0,-6)+(url.slice(-6,-5)==="A"?"B":"A")+url.slice(-5);v=await vp(flip,{[key.kid]:key.pub});ok("verify: a flipped character is never accepted as VERIFIED",!/VERIFIED EMPLOYEE/.test(v.t),v.t.slice(0,90));await v.q.close();
const tam=BASE+"/verify.html#"+await ev(p,async()=>{const o=await IDCore.unpack(KID.url().split("#")[1]);o.m=o.m.replace(/"r":"[^"]*"/,'"r":"Admin"');return IDCore.pack(o)});v=await vp(tam,{[key.kid]:key.pub});ok("verify: edited data with a valid old signature => TAMPERED",/DO NOT TRUST/.test(v.t)&&/TAMPERED/.test(v.t),v.t.slice(0,120));const rep=await v.q.evaluate(()=>{const a=document.querySelector("a.rep");return !!a&&/wa\.me\/919666918823/.test(a.href)&&a.rel==="noopener"});ok("verify: non-verified result offers a report link to support",rep);await v.q.close();

/* ---------- CLOUDFLARE (mocked Worker) ---------- */
const PXY="https://kaavadi-ai.test.workers.dev",CL={revoked:new Set(),scans:[],kb:0,kbq:0,auth:[]};
const cloudMock=(req)=>{const u=req.url(),m=req.method();
 if(u===BASE+"/config.js"){req.respond({status:200,contentType:"application/javascript",body:`window.KAAVADI_PROXY="${PXY}";window.KAAVADI_API="";`});return true}
 if(!u.startsWith(PXY))return false;const path=u.slice(PXY.length).split("?")[0];
 if(m==="OPTIONS"){req.respond({status:204,headers:CORS});return true}
 const j=(o,s=200)=>{req.respond({status:s,contentType:"application/json",headers:CORS,body:JSON.stringify(o)});return true};
 let b={};try{b=JSON.parse(req.postData()||"{}")}catch(e){}
 if(path==="/health")return j({ok:true,providers:["groq","cloudflare"],d1:true,kv:true,ai:true});
 let mm=path.match(/^\/status\/(.+)$/);if(mm)return j({id:mm[1],revoked:CL.revoked.has(mm[1].toUpperCase()),available:true});
 if(path==="/scan"){CL.scans.push(b);return j({ok:true})}
 if(path==="/kb/search"){CL.kbq++;return j({results:[{source:"policies.md",text:"## ID card rules\nReport a lost card to the helpline 9666918823 immediately. (cloud semantic)",score:.8}],available:true})}
 if(path==="/vision/check")return j({available:true,persons:1,box:{xmin:120,ymin:40,xmax:480,ymax:700},classes:[{label:"suit",score:.6}]});
 if(path.startsWith("/admin/")){const a=req.headers().authorization||"";CL.auth.push(a);if(a!=="Bearer test-admin-token")return j({error:"unauthorized"},401);
  if(path==="/admin/revoke"){CL.revoked.add(b.id.toUpperCase());return j({ok:true})}if(path==="/admin/restore"){CL.revoked.delete(b.id.toUpperCase());return j({ok:true})}
  if(path==="/admin/revoked")return j({revoked:[...CL.revoked].map(id=>({emp_id:id}))});
  if(path==="/admin/scans"){const c={};CL.scans.forEach(s=>c[s.result]=(c[s.result]||0)+1);return j({recent:CL.scans.map(s=>({emp_id:s.id,result:s.result,ts:"2026-12-19T10:00:00Z"})).reverse(),stats:Object.entries(c).map(([result,n])=>({result,n}))})}
  if(path==="/admin/kb"){CL.kb=b.chunks.length;return j({ok:true,chunks:b.chunks.length})}}
 return j({error:"not found"},404)};
let c1=await page(1366,900,null,cloudMock);await c1.goto(BASE+"/studio.html#secure",{waitUntil:"load"});await sl(1500);const cid=await ev(c1,()=>D.empId);
ok("cloud: Security tab shows Worker health with D1, KV and Workers AI",/Worker online \| D1 yes \| KV yes \| Workers AI yes/.test(await ev(c1,()=>document.getElementById("cfst").textContent)),await ev(c1,()=>document.getElementById("cfst").textContent));
await ev(c1,()=>document.querySelector('[data-t="team"]').click());await ev(c1,()=>document.getElementById("rv").click());await sl(700);
ok("cloud: revoke without a token is refused with a clear message",/admin token/i.test(await ev(c1,()=>document.querySelector(".toast")?document.querySelector(".toast").textContent:"")),await ev(c1,()=>document.getElementById("toasts").textContent));
await ev(c1,()=>document.querySelector('[data-t="secure"]').click());await c1.type("#atok","wrong-token");await ev(c1,()=>document.getElementById("atsave").click());
await ev(c1,()=>document.querySelector('[data-t="team"]').click());await ev(c1,()=>document.getElementById("rv").click());await sl(700);ok("cloud: wrong token => unauthorized",/unauthorized/.test(await ev(c1,()=>document.getElementById("toasts").textContent)));
await ev(c1,()=>{localStorage.setItem("kaavadi-admin","test-admin-token")});await ev(c1,()=>document.getElementById("rv").click());await sl(800);
ok("cloud: revoke sends bearer token and registers the card",CL.revoked.has(cid)&&CL.auth.includes("Bearer test-admin-token"),[...CL.revoked].join());
const curl=await ev(c1,()=>KID.url()),ckey=await ev(c1,()=>JSON.parse(localStorage.getItem("kaavadi-key")));
const cv=async()=>{const q=await page(390,800,r=>{if(r.url().endsWith("keys.json")){r.respond({status:200,contentType:"application/json",body:JSON.stringify({[ckey.kid]:ckey.pub})});return true}},cloudMock);await q.goto(curl.replace(/^https?:\/\/[^/]+\/[^#]*?verify\.html/,BASE+"/verify.html"),{waitUntil:"load"});await sl(1300);const tx=await q.evaluate(()=>document.querySelector(".badge").textContent);return{q,tx}};
let cvp=await cv();ok("cloud: verify page shows REVOKED for a revoked (but validly signed) card",/REVOKED CARD/.test(cvp.tx)&&/do not accept/i.test(cvp.tx),cvp.tx.slice(0,100));await cvp.q.screenshot({path:OUT+"/verify-revoked.png"});await cvp.q.close();
await ev(c1,()=>document.getElementById("rs").click());await sl(700);cvp=await cv();ok("cloud: after restore the card verifies again with revocation check clear",/VERIFIED EMPLOYEE/.test(cvp.tx)&&/Revocation check: clear/.test(cvp.tx),cvp.tx.slice(0,120));await cvp.q.close();
ok("cloud: verify pages logged REVOKED then VERIFIED scans",CL.scans.map(s=>s.result).join()==="REVOKED,VERIFIED"&&CL.scans[0].id===cid,JSON.stringify(CL.scans));
await ev(c1,()=>document.getElementById("sl").click());await sl(700);const sl1=await ev(c1,()=>document.getElementById("adm").textContent);ok("cloud: scan log shows stats and recent scans",/REVOKED 1/.test(sl1)&&/VERIFIED 1/.test(sl1)&&sl1.includes(cid),sl1.slice(0,120));
await ev(c1,()=>{document.querySelector('[data-t="ai"]').click();document.querySelector("#p-ai details").open=true});await c1.type("#k-groq","gsk_test");await ev(c1,()=>document.getElementById("aisave").click());await sl(1200);
await ev(c1,()=>document.querySelector('[data-t="secure"]').click());await ev(c1,()=>document.getElementById("kbsync").click());await sl(900);ok("cloud: knowledge sync uploads RAG chunks",CL.kb>=5,CL.kb);
await ev(c1,()=>document.querySelector('[data-t="ai"]').click());await c1.type("#q","What if my card is lost?");await c1.keyboard.press("Enter");await sl(1800);ok("cloud: agent uses semantic /kb/search (hybrid RAG)",CL.kbq>=1&&/helpline 9666918823/.test(await ev(c1,()=>document.getElementById("log").textContent)),CL.kbq);
await ev(c1,()=>document.querySelector('[data-t="card"]').click());await(await c1.$("#pc")).uploadFile(path.join(ROOT,"assets/photo.jpg"));await sl(1000);
ok("cloud: CNN button appears when the Worker is configured",await ev(c1,()=>!document.getElementById("pcnn").hidden));
await ev(c1,()=>document.getElementById("pcnn").click());await sl(1200);const cnn=await ev(c1,()=>document.getElementById("pres").textContent);ok("cloud: CNN result rows (one person, size, centred)",/Exactly one person: found 1/.test(cnn)&&/Subject size/.test(cnn)&&/Centred/.test(cnn)&&/suit/.test(cnn),cnn.slice(-200));
ok("cloud: no JS errors in studio or verify",c1.errs.length===0,c1.errs.join("|"));await c1.close();

/* ---------- v9: vehicle, Telugu verify page, theme ---------- */
let f9=await page(1366,900);await f9.goto(BASE+"/studio.html",{waitUntil:"load"});await sl(1500);
await ev(f9,()=>{const i=[...document.querySelectorAll("#form label")].find(x=>x.textContent.startsWith("Vehicle")).querySelector("input");i.value="ts 36 ab 1234";i.dispatchEvent(new Event("input",{bubbles:true}))});await sl(600);
ok("vehicle: uppercased and shown on the card instead of branch",await ev(f9,()=>/Vehicle\s*: TS 36 AB 1234/.test(document.querySelector(".kv").textContent)&&!/Branch/.test(document.querySelector(".kv").textContent)),await ev(f9,()=>document.querySelector(".kv").textContent));
const u9=await ev(f9,()=>KID.url()),k9=await ev(f9,()=>JSON.parse(localStorage.getItem("kaavadi-key")));
const v9=await vp(u9,{[k9.kid]:k9.pub});ok("vehicle: appears on the verify page",/VERIFIED EMPLOYEE/.test(v9.t)&&/TS 36 AB 1234/.test(v9.t),v9.t.slice(0,200));
await v9.q.evaluate(()=>document.getElementById("lg").click());await sl(700);
const te=await v9.q.evaluate(()=>document.querySelector(".badge").textContent+"|"+[...document.querySelectorAll("dt")].map(x=>x.textContent).join(","));ok("verify: Telugu toggle translates status and labels",/ధృవీకరించబడిన ఉద్యోగి/.test(te)&&/పేరు/.test(te)&&/వాహనం/.test(te),te.slice(0,140));
await v9.q.evaluate(()=>document.getElementById("lg").click());await sl(600);ok("verify: switches back to English",/VERIFIED EMPLOYEE/.test(await v9.q.evaluate(()=>document.querySelector(".badge").textContent)));
await v9.q.evaluate(()=>{localStorage.setItem("kaavadi-theme","light")});await v9.q.reload({waitUntil:"load"});await sl(900);
ok("theme: light theme applies and the badge stays readable",await v9.q.evaluate(()=>{const b=getComputedStyle(document.querySelector(".badge")),bg=getComputedStyle(document.body).backgroundColor;return document.documentElement.dataset.theme==="light"&&bg!=="rgb(11, 13, 24)"&&b.color!==b.backgroundColor}));
await v9.q.screenshot({path:OUT+"/verify-light.png"});await v9.q.evaluate(()=>{localStorage.removeItem("kaavadi-theme")});await v9.q.close();
await f9.evaluate(()=>{localStorage.setItem("kaavadi-theme","system")});
const cyc=await f9.evaluate(()=>{const o=[];localStorage.removeItem("kaavadi-theme");for(let i=0;i<3;i++){KTheme.cycle();o.push(KTheme.mode())}return o.join(">")});ok("theme: cycle goes light > dark > system",cyc==="light>dark>system",cyc);
await f9.evaluate(()=>{const b=document.querySelector("[data-theme-toggle]");b.click()});ok("theme: the toggle button changes the page theme",await f9.evaluate(()=>document.documentElement.dataset.mode==="light"&&/Light/.test(document.querySelector("[data-theme-toggle]").textContent)));
await f9.evaluate(()=>{localStorage.removeItem("kaavadi-theme")});await f9.close();
/* ---------- LANDING ---------- */
let l=await page(1366,800);await l.goto(BASE+"/index.html",{waitUntil:"load"});await sl(1800);
ok("landing: no JS errors",l.errs.length===0,l.errs.join("|"));
ok("landing: Spline viewer injected (idle callback fix)",await ev(l,()=>!!document.querySelector("#hbg spline-viewer")));
await l.keyboard.down("Control");await l.keyboard.press("k");await l.keyboard.up("Control");await sl(300);ok("landing: Ctrl+K opens palette",await ev(l,()=>!document.querySelector(".pal").hidden));
await l.keyboard.type("faq");await l.keyboard.press("Enter");await sl(700);ok("landing: palette jumps to FAQ",/#faq/.test(l.url())&&await ev(l,()=>document.querySelector(".pal").hidden));
await ev(l,()=>{const b=document.getElementById("t3d");b.click()});ok("landing: 3D toggle removes viewer",await ev(l,()=>!document.querySelector("#hbg spline-viewer")));
await ev(l,()=>window.scrollTo(0,99999));await sl(600);ok("landing: scroll progress bar fills",await ev(l,()=>/scaleX\((0\.9|1)/.test(document.querySelector(".prog").style.transform)),await ev(l,()=>document.querySelector(".prog").style.transform));
await ev(l,async()=>{for(let y=0;y<document.body.scrollHeight;y+=300){window.scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}});ok("landing: all reveal blocks visible after scroll",await l.waitForFunction(()=>document.querySelectorAll(".rv:not(.in)").length===0,{timeout:6000}).then(()=>true,()=>false));
ok("landing: Kaavadi app section with six feature cards",await ev(l,()=>document.querySelectorAll("#app .gc").length===6&&!!document.querySelector("#app a[href*=\"play.google.com\"]")));
await l.close();
for(const [w,h,tag] of [[390,844,"m"],[820,1100,"t"],[1366,768,"d"]]){const q=await page(w,h);await q.goto(BASE+"/studio.html",{waitUntil:"load"});await sl(1300);
 const ovf=await ev(q,()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);ok(`responsive studio ${w}px: no horizontal overflow`,ovf<=1,ovf+" "+(ovf>1?await ev(q,()=>{const W=document.documentElement.clientWidth;return [...document.querySelectorAll("body *")].filter(e=>e.getBoundingClientRect().right>W+1&&getComputedStyle(e).position!=="fixed"&&e.offsetParent!==null).slice(0,5).map(e=>e.tagName+"."+e.className+"#"+e.id+":"+Math.round(e.getBoundingClientRect().right)).join(" ")}):""));await q.screenshot({path:`${OUT}/studio-${tag}.png`,fullPage:false});await q.close();
 const q2=await page(w,h);await q2.goto(BASE+"/index.html",{waitUntil:"load"});await sl(1300);const o2=await ev(q2,()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);ok(`responsive landing ${w}px: no horizontal overflow`,o2<=1,o2);await q2.screenshot({path:`${OUT}/land-${tag}.png`});await q2.close()}
for(const [w,h,tag] of [[390,844,"m"],[1366,768,"d"]]){for(const pg of ["studio","index"]){const q=await page(w,h);await q.evaluateOnNewDocument(()=>{try{localStorage.setItem("kaavadi-theme","light")}catch(e){}});await q.goto(BASE+"/"+pg+".html",{waitUntil:"load"});await sl(1400);const o=await ev(q,()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);ok(`light theme ${pg} ${w}px: no overflow, light background`,o<=1&&await ev(q,()=>document.documentElement.dataset.theme==="light"),o);await q.screenshot({path:`${OUT}/light-${pg}-${tag}.png`});await q.close()}}
console.log(`\n${pass} passed, ${fail} failed`);await br.close();process.exit(fail?1:0)})().catch(e=>{console.log("HARNESS ERROR",e);process.exit(2)});
