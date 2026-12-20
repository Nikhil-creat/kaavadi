// Static integrity check: every local link, asset, anchor, manifest icon and service-worker file exists. Run: node tests/links.js
const fs=require("fs"),path=require("path"),R=path.join(__dirname,"..")+"/";
let bad=0;const fail=(m)=>{bad++;console.log("FAIL "+m)};const ids={};
const pages=fs.readdirSync(R).filter(f=>f.endsWith(".html"));
pages.forEach(p=>{const h=fs.readFileSync(R+p,"utf8");ids[p]=new Set([...h.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
 const dup=[...h.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]).filter((x,i,a)=>a.indexOf(x)!==i);if(dup.length)fail(p+": duplicate ids "+[...new Set(dup)].join(","))});
pages.forEach(p=>{const h=fs.readFileSync(R+p,"utf8");
 for(const m of h.matchAll(/\b(?:href|src)="([^"]*)"/g)){const u=m[1];if(!u||/^(https?:|mailto:|tel:|data:|blob:|javascript:)/.test(u))continue;
  const [file,hash]=u.split("#");const target=file?file.split("?")[0]:p;
  if(target!=="./"&&!fs.existsSync(R+target))fail(p+": missing file "+u);
  else if(hash&&!/^(card|team|design|ai|secure)$/.test(hash)){const t=target==="./"?"index.html":target;if(ids[t]&&!ids[t].has(hash))fail(p+": anchor #"+hash+" not found in "+t)}}
 for(const m of h.matchAll(/getElementById\('([^']+)'\)/g))if(!ids[p].has(m[1]))fail(p+": inline handler uses missing id "+m[1])});
const mf=JSON.parse(fs.readFileSync(R+"manifest.webmanifest","utf8"));
mf.icons.forEach(i=>{if(!fs.existsSync(R+i.src))fail("manifest icon "+i.src)});(mf.shortcuts||[]).forEach(s=>{if(!fs.existsSync(R+s.url.split("#")[0]))fail("manifest shortcut "+s.url)});
if(!fs.existsSync(R+mf.start_url.split("#")[0]))fail("manifest start_url");
const sw=fs.readFileSync(R+"sw.js","utf8"),list=sw.match(/A=\[([^\]]*)\]/)[1].match(/"([^"]+)"/g).map(s=>s.slice(1,-1));
list.forEach(f=>{if(f!=="./"&&!fs.existsSync(R+f))fail("sw.js caches missing file "+f)});
// every script/style file used by the pages is precached (offline use)
pages.filter(p=>["index.html","studio.html"].includes(p)).forEach(p=>{const h=fs.readFileSync(R+p,"utf8");for(const m of h.matchAll(/\b(?:href|src)="((?:assets\/)[^"]+\.(?:js|css))"/g))if(!list.includes(m[1]))fail(p+": "+m[1]+" is not in the service worker cache list")});
["CLOUDFLARE_API_TOKEN","wrangler-action"].forEach(k=>{if(!fs.readFileSync(R+".github/workflows/deploy-worker.yml","utf8").includes(k))fail("deploy workflow missing "+k)});
const wt=fs.readFileSync(R+"worker/wrangler.toml","utf8");["d1_databases","kv_namespaces","[ai]","ALLOWED_ORIGINS"].forEach(k=>{if(!wt.includes(k))fail("wrangler.toml missing "+k)});
console.log(bad?`\n${bad} problem(s)`:"links and assets: all OK ("+pages.length+" pages, "+list.length+" cached files)");process.exit(bad?1:0);
