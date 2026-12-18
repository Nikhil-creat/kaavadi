(function(){var $=function(i){return document.getElementById(i)};
function tab(t){document.querySelectorAll(".tabs button").forEach(function(b){var on=b.dataset.t===t;b.classList.toggle("on",on);b.setAttribute("aria-selected",on)});document.querySelectorAll(".panel").forEach(function(p){p.classList.toggle("on",p.id==="p-"+t)});try{history.replaceState(null,"","#"+t)}catch(e){}}
document.querySelectorAll(".tabs button").forEach(function(b){b.onclick=function(){tab(b.dataset.t)}});
var h=location.hash.slice(1);if(h&&$("p-"+h))tab(h);
var st=$("stage");function side(s){st.dataset.show=s;document.querySelectorAll(".seg button").forEach(function(b){b.classList.toggle("on",b.dataset.s===s)})}
document.querySelectorAll(".seg button").forEach(function(b){b.onclick=function(){side(b.dataset.s)}});
if(matchMedia("(max-width:1099px)").matches)side("front");
var pv=document.querySelector(".preview"),fab=$("fab");
if(window.IntersectionObserver){new IntersectionObserver(function(e){fab.hidden=e[0].isIntersecting||matchMedia("(min-width:1100px)").matches},{threshold:.05}).observe(pv)}
fab.onclick=function(){pv.scrollIntoView({behavior:"smooth"})};
$("vt").onclick=function(){if(window.KID&&KID.url())window.open(KID.url(),"_blank","noopener")};
})();
