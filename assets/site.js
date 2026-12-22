(function(){
var $=function(i){return document.getElementById(i)},nav=$("nav"),mb=$("mb"),mn=$("mnav");
function sc(){nav.classList.toggle("solid",window.scrollY>40)}sc();window.addEventListener("scroll",sc,{passive:true});
mb.onclick=function(){var o=mn.classList.toggle("open");mb.setAttribute("aria-expanded",o);document.body.style.overflow=o?"hidden":""};
mn.addEventListener("click",function(e){if(e.target.tagName==="A"){mn.classList.remove("open");mb.setAttribute("aria-expanded","false");document.body.style.overflow=""}});
$("yr").textContent=new Date().getFullYear();
var mq=$("mqi");mq.innerHTML+=mq.innerHTML;
/* reveal + counters */
var io=window.IntersectionObserver?new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;e.target.classList.add("in");io.unobserve(e.target);e.target.querySelectorAll("[data-count]").forEach(count)})},{threshold:.15}):null;
document.querySelectorAll(".rv").forEach(function(e){if(io)io.observe(e);else e.classList.add("in")});
function count(el){var t=+el.dataset.count,s=el.dataset.suffix||"",st=performance.now();if(t>1900&&t<2100){el.textContent=t;return}(function f(n){var p=Math.min(1,(n-st)/1200);el.textContent=Math.round(t*(1-Math.pow(1-p,3)))+s;if(p<1)requestAnimationFrame(f)})(st)}
/* reveal anything above the current position once scrolling settles (anchor jumps skip blocks), and before printing */
var st2;function sweep(){document.querySelectorAll(".rv:not(.in)").forEach(function(e){if(e.getBoundingClientRect().top<window.innerHeight*.9){e.classList.add("in");if(io)io.unobserve(e)}})}
window.addEventListener("scroll",function(){clearTimeout(st2);st2=setTimeout(sweep,180)},{passive:true});window.addEventListener("beforeprint",function(){document.querySelectorAll(".rv").forEach(function(e){e.classList.add("in")})});
/* glow + tilt */
document.querySelectorAll(".gc").forEach(function(c){c.addEventListener("pointermove",function(e){var r=c.getBoundingClientRect();c.style.setProperty("--mx",(e.clientX-r.left)+"px");c.style.setProperty("--my",(e.clientY-r.top)+"px")})});
var rm=matchMedia("(prefers-reduced-motion: reduce)").matches;
document.querySelectorAll(".tilt").forEach(function(t){if(rm)return;t.addEventListener("pointermove",function(e){var r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;t.style.transform="perspective(900px) rotateY("+(x*8)+"deg) rotateX("+(-y*8)+"deg)"});t.addEventListener("pointerleave",function(){t.style.transform=""})});
/* 3D hero (Spline), lazy and optional */
var T=$("t3d"),SC="https://prod.spline.design/Slk6b8kz3LRlKiyk/scene.splinecode",VU="https://cdn.jsdelivr.net/npm/@splinetool/viewer@2.0.225/build/spline-viewer.js",loaded=false;
function pref(){try{return localStorage.getItem("kaavadi-3d")}catch(e){return null}}
function on(){if(!loaded){loaded=true;var s=document.createElement("script");s.type="module";s.src=VU;document.head.appendChild(s)}
if(!$("hbg").querySelector("spline-viewer")){var v=document.createElement("spline-viewer");v.setAttribute("url",SC);v.setAttribute("loading-anim-type","spinner-small-dark");$("hbg").appendChild(v)}T.setAttribute("aria-pressed","true");T.textContent="3D on"}
function off(){var v=$("hbg").querySelector("spline-viewer");if(v)v.remove();T.setAttribute("aria-pressed","false");T.textContent="3D off"}
var lite=rm||(navigator.connection&&navigator.connection.saveData)||pref()==="off";
if(lite)off();else window.addEventListener("load",function(){if(window.requestIdleCallback)requestIdleCallback(on,{timeout:1500});else setTimeout(on,200)});
T.onclick=function(){var p=T.getAttribute("aria-pressed")==="true";try{localStorage.setItem("kaavadi-3d",p?"off":"on")}catch(e){}p?off():on()};

/* scroll progress */
var pg=document.createElement("div");pg.className="prog";document.body.appendChild(pg);
function prog(){var h=document.documentElement,m=h.scrollHeight-h.clientHeight;pg.style.transform="scaleX("+(m>0?Math.min(1,window.scrollY/m):0)+")"}prog();window.addEventListener("scroll",prog,{passive:true});
/* command palette (Ctrl/Cmd+K or /) */
var ACT=[["Platform","#platform"],["How it works","#how"],["Kaavadi app","#app"],["Credentials","#about"],["Projects","#projects"],["FAQ","#faq"],["Contact and hiring","#contact"],["Open ID Studio","studio.html"],["Verify a card","verify.html"],["GitHub","https://github.com/Nikhil-creat"],["LinkedIn","https://in.linkedin.com/in/nikhil-chary-sriramoju-95041b38a"],["Call hiring: 63005 56301","tel:+916300556301"],["WhatsApp","https://wa.me/916300556301"],["Toggle 3D background","#3d"]];
var pal=document.createElement("div");pal.className="pal";pal.hidden=true;pal.innerHTML='<div role="dialog" aria-label="Quick navigation"><input aria-label="Search" placeholder="Jump to..."><ul></ul></div>';document.body.appendChild(pal);
var pi=pal.querySelector("input"),pu=pal.querySelector("ul"),pc=0,pf=ACT;
function pr(){pu.innerHTML="";pf.forEach(function(a,i){var li=document.createElement("li");li.className=i===pc?"on":"";li.textContent=a[0];var sm=document.createElement("small");sm.textContent=/^https?:/.test(a[1])?"external":a[1].charAt(0)==="#"&&a[1]!=="#3d"?"section":a[1]==="#3d"?"action":"page";li.appendChild(sm);li.onclick=function(){go(a)};pu.appendChild(li)})}
function go(a){pal.hidden=true;if(a[1]==="#3d")T.click();else if(a[1].charAt(0)==="#")location.hash=a[1];else if(/^https?:/.test(a[1]))window.open(a[1],"_blank","noopener");else location.href=a[1]}
function op(){pal.hidden=false;pi.value="";pf=ACT;pc=0;pr();pi.focus()}
pi.addEventListener("input",function(){var q=pi.value.toLowerCase();pf=ACT.filter(function(a){return a[0].toLowerCase().indexOf(q)>-1});pc=0;pr()});
pi.addEventListener("keydown",function(e){if(e.key==="ArrowDown"){pc=Math.min(pf.length-1,pc+1);pr();e.preventDefault()}else if(e.key==="ArrowUp"){pc=Math.max(0,pc-1);pr();e.preventDefault()}else if(e.key==="Enter"&&pf[pc])go(pf[pc]);else if(e.key==="Escape")pal.hidden=true});
pal.addEventListener("click",function(e){if(e.target===pal)pal.hidden=true});
document.addEventListener("keydown",function(e){var t=e.target.tagName;if((e.key==="k"&&(e.ctrlKey||e.metaKey))||(e.key==="/"&&t!=="INPUT"&&t!=="TEXTAREA")){e.preventDefault();op()}});
var kb=$("kbd");if(kb)kb.onclick=op;
/* contact form -> WhatsApp */
$("cf").addEventListener("submit",function(e){e.preventDefault();var f=e.target,t="Hi, I am "+f.elements.n.value.trim()+" ("+f.elements.p.value.trim()+"). I want to: "+f.elements.t.value+"."+(f.elements.m.value.trim()?" "+f.elements.m.value.trim():"");window.open("https://wa.me/916300556301?text="+encodeURIComponent(t),"_blank","noopener")});
/* backend status */
var st=$("st"),m=window.KAI?KAI.mode():"none";st.textContent=m==="none"?"AI: not connected":m==="keys"?"AI: online (browser keys)":"AI: online ("+m+")";if(m!=="none")st.classList.add("on");
if("serviceWorker" in navigator&&location.protocol.indexOf("http")===0)navigator.serviceWorker.register("sw.js").catch(function(){});
})();
