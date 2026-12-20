(function(){var $=function(i){return document.getElementById(i)};if(!$("rv"))return;
var px=function(){return String(window.KAAVADI_PROXY||"").replace(/\/$/,"")};
function tok(){try{return localStorage.getItem("kaavadi-admin")||""}catch(e){return""}}
async function api(path,method,body){if(!px())throw new Error("Set KAAVADI_PROXY in config.js to your Worker URL");if(!tok())throw new Error("Save the admin token in the Security tab first");
var r=await fetch(px()+path,{method:method||"GET",headers:{Authorization:"Bearer "+tok(),"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined}),j={};try{j=await r.json()}catch(e){}if(!r.ok)throw new Error(j.error||("Error "+r.status));return j}
var out=$("adm"),say=function(t){out.textContent=t},err=function(e){window.toast?toast(e.message,1):say(e.message)};
$("atok").value=tok()?"********":"";
$("atsave").onclick=function(){var v=$("atok").value.trim();if(!v||/^\*+$/.test(v))return err(new Error("Paste the token first"));try{localStorage.setItem("kaavadi-admin",v)}catch(e){}$("atok").value="********";toast("Admin token saved on this device")};
$("rv").onclick=async function(){try{var why=prompt("Reason (optional)","Lost card");if(why===null)return;if(!confirm("Revoke "+D.empId+"? Every verify page will show REVOKED."))return;await api("/admin/revoke","POST",{id:D.empId,reason:why});toast("Revoked "+D.empId);say("Revoked: "+D.empId)}catch(e){err(e)}};
$("rs").onclick=async function(){try{await api("/admin/restore","POST",{id:D.empId});toast("Restored "+D.empId);say("Restored: "+D.empId)}catch(e){err(e)}};
$("sl").onclick=async function(){try{var s=await api("/admin/scans"),rv=await api("/admin/revoked");say("Scans: "+(s.stats.map(function(x){return x.result+" "+x.n}).join(" | ")||"none yet")+"\n"+s.recent.slice(0,8).map(function(x){return x.ts.slice(5,16).replace("T"," ")+"  "+x.emp_id+"  "+x.result}).join("\n")+"\nRevoked cards: "+(rv.revoked.map(function(x){return x.emp_id}).join(", ")||"none"))}catch(e){err(e)}};
$("kbsync").onclick=async function(){try{var ch=await KAI.kbChunks();var j=await api("/admin/kb","POST",{chunks:ch});toast("Synced "+j.chunks+" knowledge chunks (semantic search on)")}catch(e){err(e)}};
if(px())fetch(px()+"/health").then(function(r){return r.json()}).then(function(j){$("cfst").textContent="Worker online | D1 "+(j.d1?"yes":"no")+" | KV "+(j.kv?"yes":"no")+" | Workers AI "+(j.ai?"yes":"no")+" | providers: "+(j.providers.join(", ")||"none")}).catch(function(){$("cfst").textContent="Worker not reachable at "+px()});
})();
