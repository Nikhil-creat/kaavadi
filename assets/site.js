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
if(lite)off();else window.addEventListener("load",function(){(window.requestIdleCallback||setTimeout)(on,200)});
T.onclick=function(){var p=T.getAttribute("aria-pressed")==="true";try{localStorage.setItem("kaavadi-3d",p?"off":"on")}catch(e){}p?off():on()};
/* contact form -> WhatsApp */
$("cf").addEventListener("submit",function(e){e.preventDefault();var f=e.target,t="Hi, I am "+f.elements.n.value.trim()+" ("+f.elements.p.value.trim()+"). I want to: "+f.elements.t.value+"."+(f.elements.m.value.trim()?" "+f.elements.m.value.trim():"");window.open("https://wa.me/916300556301?text="+encodeURIComponent(t),"_blank","noopener")});
/* backend status */
var api=window.KAAVADI_API||"",st=$("st");
if(api)fetch(api+"/api/health").then(function(r){return r.json()}).then(function(j){st.textContent="Backend online: "+(j.providers.join(", ")||"no keys");st.classList.add("on")}).catch(function(){st.textContent="Backend offline (Studio still works)"});else st.textContent="Backend not configured";
if("serviceWorker" in navigator&&location.protocol.indexOf("http")===0)navigator.serviceWorker.register("sw.js").catch(function(){});
})();
