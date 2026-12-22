/* IDCore: signed compact payloads, numeric Code 128 and Luhn digits for Kaavadi ID cards */
(function(g){
var enc=new TextEncoder(),dec=new TextDecoder();
function b64u(buf){var s="",b=new Uint8Array(buf);for(var i=0;i<b.length;i++)s+=String.fromCharCode(b[i]);return btoa(s).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function unb64u(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u}
async function pipe(data,S,fmt){return new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new S(fmt))).arrayBuffer())}
async function pack(o){var raw=enc.encode(JSON.stringify(o));if(typeof CompressionStream!=="undefined")return"z"+b64u(await pipe(raw,CompressionStream,"deflate-raw"));return"j"+b64u(raw)}
async function unpack(s){var u=unb64u(s.slice(1));if(s[0]==="z")u=await pipe(u,DecompressionStream,"deflate-raw");return JSON.parse(dec.decode(u))}
var EC={name:"ECDSA",namedCurve:"P-256"},SG={name:"ECDSA",hash:"SHA-256"};
async function genKey(){var k=await crypto.subtle.generateKey(EC,true,["sign","verify"]);return{priv:await crypto.subtle.exportKey("jwk",k.privateKey),pub:await crypto.subtle.exportKey("jwk",k.publicKey)}}
async function kid(p){var h=new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(p.x+p.y)));return Array.from(h.slice(0,4)).map(function(x){return("0"+x.toString(16)).slice(-2)}).join("")}
async function sign(priv,m){var k=await crypto.subtle.importKey("jwk",priv,EC,false,["sign"]);return b64u(await crypto.subtle.sign(SG,k,enc.encode(m)))}
async function verify(pub,m,sig){var k=await crypto.subtle.importKey("jwk",{kty:pub.kty,crv:pub.crv,x:pub.x,y:pub.y},EC,false,["verify"]);return crypto.subtle.verify(SG,k,unb64u(sig),enc.encode(m))}
var F={id:"empId",n:"name",r:"role",l:"level",p:"phone",e:"email",b:"branch",vh:"vehicle",j:"joined",s:"issued",x:"valid"};
var TIERS=[["id","n","r","l","p","e","b","vh","j","s","x"],["id","n","r","l","p","vh","j","s","x"],["id","n","r","l","x"]];
function message(d,t){var o={v:1};TIERS[t].forEach(function(k){var v=d[F[k]];if(k==="vh"&&!v)return;o[k]=v||""});return JSON.stringify(o)}
async function payload(d,priv,kd,t){var m=message(d,t),o={m:m};if(priv){o.g=await sign(priv,m);o.k=kd}return pack(o)}
function luhn(s){var sum=0,alt=true;for(var i=s.length-1;i>=0;i--){var n=+s[i];if(alt){n*=2;if(n>9)n-=9}sum+=n;alt=!alt}return(10-sum%10)%10}
function digits(d){var m=String(d.empId).match(/(\d+)\D*$/),ser=("000000"+(m?m[1]:"0")).slice(-6),lv=(String(d.level).replace(/\D/g,"")||"0")[0];
function dm(s){var x=String(s).match(/(\d{2})\/(\d{2})\/(\d{4})/);return x?x[1]+x[2]+x[3].slice(2):"000000"}
var body=ser+lv+dm(d.joined)+dm(d.valid).slice(2);return body+luhn(body)}
function decodeDigits(s){if(!/^\d{18}$/.test(s))return null;return{serial:s.slice(0,6),level:s[6],joined:s.slice(7,9)+"/"+s.slice(9,11)+"/20"+s.slice(11,13),valid:s.slice(13,15)+"/20"+s.slice(15,17),ok:luhn(s.slice(0,17))===+s[17]}}
var P="212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112".split(" ");
function c128(dg){if(dg.length%2)dg="0"+dg;var v=[105],i;for(i=0;i<dg.length;i+=2)v.push(+dg.substr(i,2));var s=105;for(i=1;i<v.length;i++)s+=i*v[i];v.push(s%103,106);return v.map(function(x){return P[x]}).join("")}
function bars128(dg){var w=c128(dg).split("").map(Number),x=10,r="";for(var i=0;i<w.length;i++){if(i%2===0)r+='<rect x="'+x+'" width="'+w[i]+'" height="30"/>';x+=w[i]}return'<svg viewBox="0 0 '+(x+10)+' 30" preserveAspectRatio="none" shape-rendering="crispEdges">'+r+"</svg>"}
var api={pack:pack,unpack:unpack,genKey:genKey,kid:kid,sign:sign,verify:verify,payload:payload,message:message,TIERS:TIERS,digits:digits,decodeDigits:decodeDigits,c128:c128,bars128:bars128,luhn:luhn};
if(typeof module!=="undefined"&&module.exports)module.exports=api;else g.IDCore=api;
})(typeof window!=="undefined"?window:globalThis);
