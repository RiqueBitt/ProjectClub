// Modo "mesa" (?pc=mesa&ch=<canal>) do site do BLACKOUT dentro da call.
//
// O site pede window.claude.use('db' | 'user' | 'room' | 'assets') — o mesmo
// jeito dele de rodar com banco compartilhado. Aqui esse window.claude é
// montado em cima da ponte que a call deixa no app (window.parent.__boMesa,
// ver client/src/components/voice/BlackoutMesa.jsx), que fala com o servidor
// (sockets/blackoutMesa.js). Assim a Mesa do site (mapa 3D, tokens, fichas,
// trilhas, level up, aba do Mestre, rolagens com estresse e roleta) fica
// igual pra todo mundo da call.
//
// Isto é código do navegador, entregue como texto dentro do __conta.js.
module.exports = `(function(){
var qs=location.search;if(!/[?&]pc=mesa(&|$)/.test(qs))return;
window.__boMesaModo=true;
if(location.hash!=='#mesa')try{history.replaceState(null,'',location.pathname+location.search+'#mesa')}catch(e){}
var ch=decodeURIComponent((qs.match(/[?&]ch=([^&]+)/)||[])[1]||'');
var B=null;try{B=window.parent&&window.parent!==window&&window.parent.__boMesa?window.parent.__boMesa(ch):null}catch(e){B=null}
var st=document.createElement('style');
st.textContent='body>*:not(#mesa):not(script):not(style):not(.mv-rpop):not(#popPerfil){display:none!important}#mesa{display:block!important}#mvSair{display:none!important}#mesa>.wrap{max-width:none!important;padding:0!important;margin:0!important}html,body{background:#07070a!important;margin:0}'
 +'@media (max-width:760px){.mv-main{flex-direction:column!important}.mv-side{width:auto!important;max-height:42vh;overflow:auto}.mv-hud{flex-wrap:wrap;gap:6px!important}.mv-hud .mv-vis{order:3}}';
document.head.appendChild(st);
if(!B){document.addEventListener('DOMContentLoaded',function(){document.body.innerHTML='<p style="color:#ddd;font:15px sans-serif;padding:24px">Abra a mesa pelo Project Club.</p>'});return}
function cl(v){return v==null?v:JSON.parse(JSON.stringify(v))}
var docs={},subD={},subC={},ok=false,info=null;
var ready=B.join().then(function(r){docs=r.docs||{};info=r;ok=true;return r});
function snapD(p){
  if(p==='cfg/conteudo')return {id:'conteudo',exists:!!window.BO_STATIC,data:function(){return {conteudo:window.BO_STATIC}}};
  var d=docs[p];return {id:p.slice(p.indexOf('/')+1),exists:d!=null,data:function(){return d==null?undefined:cl(d)}}}
function snapC(c){var a=[];Object.keys(docs).forEach(function(p){if(p.indexOf(c+'/')===0&&docs[p]!=null)a.push(snapD(p))});return {docs:a,size:a.length,empty:!a.length,forEach:function(f){a.forEach(f)}}}
function fire(p){var c=p.split('/')[0];(subD[p]||[]).slice().forEach(function(f){try{f(snapD(p))}catch(e){console.error(e)}});(subC[c]||[]).slice().forEach(function(f){try{f(snapC(c))}catch(e){console.error(e)}})}
B.onDoc(function(p,d){if(d==null)delete docs[p];else docs[p]=d;if(ok)fire(p)});
function sub(map,k,f){(map[k]=map[k]||[]).push(f);return function(){var l=map[k]||[];var i=l.indexOf(f);if(i>=0)l.splice(i,1)}}
function err(e){var x=new Error((e&&e.message)||'erro');x.code='permission-denied';return x}
function doc(p){return {
  id:p.slice(p.indexOf('/')+1),
  get:function(){return ready.then(function(){return snapD(p)})},
  onSnapshot:function(f,fe){var u=sub(subD,p,f);ready.then(function(){f(snapD(p))},function(e){if(fe)fe(e)});return u},
  set:function(d,o){if(p.indexOf('cfg/')===0)return Promise.reject(err({message:'Só no compêndio.'}));var m=!!(o&&o.merge);var prev=docs[p];docs[p]=m&&prev?Object.assign(cl(prev),cl(d)):cl(d);fire(p);return B.set(p,cl(d),m).catch(function(e){if(prev==null)delete docs[p];else docs[p]=prev;fire(p);throw err(e)})},
  update:function(d){var prev=docs[p];docs[p]=Object.assign(cl(prev||{}),cl(d));fire(p);return B.set(p,cl(d),true).catch(function(e){if(prev==null)delete docs[p];else docs[p]=prev;fire(p);throw err(e)})},
  delete:function(){var prev=docs[p];delete docs[p];fire(p);return B.del(p).catch(function(e){if(prev!=null){docs[p]=prev;fire(p)}throw err(e)})}
}}
var DB={doc:doc,collection:function(c){return {doc:function(id){return doc(c+'/'+id)},onSnapshot:function(f,fe){var u=sub(subC,c,f);ready.then(function(){f(snapC(c))},function(e){if(fe)fe(e)});return u},get:function(){return ready.then(function(){return snapC(c)})}}}};
var USER={canEdit:function(){return ready.then(function(r){return !!r.master})},id:function(){return ready.then(function(r){return r.me.id})},me:function(){return ready.then(function(r){return {id:r.me.id,name:r.me.name,color:r.me.color}})},profiles:function(ids){return Promise.resolve(B.profiles(ids||[]))}};
var ROOM={on:function(evt,f){return B.onRoom(function(e){if(e&&e.evt===evt)f({data:e.data,from:e.from})})},emit:function(evt,data){return B.emit(evt,data)}};
var api={db:DB,user:USER,room:ROOM,assets:null};
window.claude={use:function(k){return k in api?ready.then(function(){return api[k]},function(){return null}):Promise.resolve(null)}};
// Entra direto na mesa do canal (sem a tela de escolher mesa).
function entrar(n){var app=document.getElementById('mvApp');if(app&&!app.hidden)return;var bt=document.querySelector('#mvLobby .lb-item .entrar:not([disabled])');if(ok&&bt){bt.click();return}if(n<160)setTimeout(function(){entrar(n+1)},250)}
// Câmera da call no lugar da arte da classe (aba Grupo): o app manda os vídeos.
var cams={};
function camLoop(){var vs={};try{vs=(B.videos&&B.videos())||{}}catch(e){vs={}}
  var lis=document.querySelectorAll('#mvParty .ff7-party > li');
  for(var i=0;i<lis.length&&i<4;i++){var sd=docs['mesaSlots/s'+(i+1)],uid=sd&&sd.uid,st=uid&&vs[uid],ret=lis[i].querySelector('.ff7-ret');if(!ret)continue;
    var v=ret.querySelector('video.pc-cam');
    if(!st){if(v)v.remove();continue}
    if(!v){v=cams[uid];if(!v){v=document.createElement('video');v.className='pc-cam';v.muted=true;v.autoplay=true;v.playsInline=true;v.setAttribute('playsinline','');cams[uid]=v}ret.appendChild(v)}
    if(v.srcObject!==st){v.srcObject=st;try{v.play()}catch(e){}}}
}
setInterval(camLoop,700);
var cst=document.createElement('style');cst.textContent='.ff7-ret{position:relative}.ff7-ret video.pc-cam{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;z-index:2}';document.head.appendChild(cst);
document.addEventListener('DOMContentLoaded',function(){var s=document.getElementById('mesa');if(s&&s.parentNode!==document.body)document.body.appendChild(s);entrar(0)});
})();`;
