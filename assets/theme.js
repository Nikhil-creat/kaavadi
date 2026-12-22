/* Light / Dark / System theme, shared by all pages. Loaded in <head> so there is no flash. */
(function(){var k="kaavadi-theme",m=document.documentElement,mq=matchMedia("(prefers-color-scheme: light)");
function mode(){try{return localStorage.getItem(k)||"system"}catch(e){return"system"}}
function apply(){var v=mode();m.dataset.theme=v==="system"?(mq.matches?"light":"dark"):v;m.dataset.mode=v}
apply();if(mq.addEventListener)mq.addEventListener("change",apply);
var NAME={system:"Auto",light:"Light",dark:"Dark"};
window.KTheme={mode:mode,cycle:function(){var n={system:"light",light:"dark",dark:"system"}[mode()];try{localStorage.setItem(k,n)}catch(e){}apply();return n}};
document.addEventListener("DOMContentLoaded",function(){document.querySelectorAll("[data-theme-toggle]").forEach(function(b){function l(){b.textContent="Theme: "+NAME[mode()]}l();b.onclick=function(){KTheme.cycle();l()}})});
})();
