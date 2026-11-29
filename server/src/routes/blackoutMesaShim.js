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
function entrar(n){var app=document.getElementById('mvApp');if(app&&!app.hidden)return;var bt=document.querySelector('#mvLobby .lb-item .entrar:not([disabled])');if(ok&&bt){bt.click();nudge();return}if(n<160)setTimeout(function(){entrar(n+1)},250)}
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
// ===== Painel lateral recolhível e mesa em 2D (opção do Project Club) =====
var lay=document.createElement('style');
lay.textContent='.mv-main{position:relative}.mv-main .mv-stage,.mv-side{height:calc(100vh - 96px)!important}'
 +'html.pc-side-off .mv-main{grid-template-columns:minmax(0,1fr)!important}html.pc-side-off .mv-side{display:none!important}'
 +'.pc-side-bt{position:absolute;top:8px;z-index:30;width:26px;height:44px;border:1px solid #3a3f47;border-radius:3px;background:#15171b;color:#ffd28a;font:700 15px sans-serif;cursor:pointer;right:392px}'
 +'html.pc-side-off .pc-side-bt{right:6px}.pc-side-bt:hover{border-color:#ffb454}'
 +'canvas.pc2d{position:absolute;inset:0;width:100%;height:100%;z-index:1;display:none;touch-action:none}html.pc-2d canvas.pc2d{display:block}html.pc-2d #mvStage>canvas:not(.pc2d){visibility:hidden}html.pc-2d #mvSem{display:none!important}'
 +'@media (max-width:760px){.pc-side-bt{display:none}}';
document.head.appendChild(lay);
function nudge(){[60,400,1200].forEach(function(t){setTimeout(function(){window.dispatchEvent(new Event('resize'))},t)})}
window.__pcSide=function(off){document.documentElement.classList.toggle('pc-side-off',!!off);nudge()};
var V2=null;
window.__pcVista=function(v){var on=v==='2d';document.documentElement.classList.toggle('pc-2d',on);if(on)iniciar2D();else nudge();if(V2)V2.draw()};
function arte(){var m={};try{(window.BO_STATIC.classes||[]).forEach(function(g){(g.a||[]).forEach(function(a){m[a.nome]={img:/^[a-f0-9]{8,64}$/i.test(a.img||'')?'_blob/'+a.img+'.webp':null,cor:a.cor||'#4fb8aa'}})})}catch(e){}return m}
function iniciar2D(){
  if(V2)return;var st=document.getElementById('mvStage');if(!st)return;
  var cv=document.createElement('canvas');cv.className='pc2d';st.insertBefore(cv,st.firstChild);
  var cx=cv.getContext('2d'),W=24,H=16,ART=arte(),imgs={},drag=null,me=null;ready.then(function(r){me=r})
  function img(u){if(!u)return null;if(!imgs[u]){var i=new Image();i.onload=function(){draw()};i.src=u;imgs[u]=i}return imgs[u].complete&&imgs[u].naturalWidth?imgs[u]:null}
  function geo(){var r=st.getBoundingClientRect(),dp=window.devicePixelRatio||1;if(cv.width!==Math.round(r.width*dp)){cv.width=Math.round(r.width*dp);cv.height=Math.round(r.height*dp)}
    var c=Math.min((r.width-24)/W,(r.height-24)/H);return {dp:dp,c:c,ox:(r.width-c*W)/2,oy:(r.height-c*H)/2}}
  function toks(){var a=[];Object.keys(docs).forEach(function(p){if(p.indexOf('mesaTokens/')===0&&docs[p]&&(docs[p].mesa||'principal')==='principal'){var t=docs[p];a.push({id:p.slice(11),t:t})}});return a}
  function draw(){
    var g=geo(),c=g.c;cx.setTransform(g.dp,0,0,g.dp,0,0);cx.clearRect(0,0,cv.width,cv.height);
    cx.fillStyle='#3b2a1a';cx.fillRect(g.ox-10,g.oy-10,c*W+20,c*H+20);
    cx.fillStyle='#262b33';cx.fillRect(g.ox,g.oy,c*W,c*H);
    cx.strokeStyle='rgba(255,255,255,.09)';cx.lineWidth=1;cx.beginPath();
    for(var i=0;i<=W;i++){cx.moveTo(g.ox+i*c+.5,g.oy);cx.lineTo(g.ox+i*c+.5,g.oy+c*H)}for(var j=0;j<=H;j++){cx.moveTo(g.ox,g.oy+j*c+.5);cx.lineTo(g.ox+c*W,g.oy+j*c+.5)}cx.stroke();
    Object.keys(docs).forEach(function(p){if(p.indexOf('mesaObjs/')!==0||!docs[p]||(docs[p].mesa||'principal')!=='principal')return;var o=docs[p],L=o.tam||1,rx=(o.rot||0)%2===0;
      var w=o.tipo==='parede'?(rx?L:.2):o.tipo==='porta'?(rx?1:.2):(o.tipo==='elevacao'?L:.8),h=o.tipo==='parede'?(rx?.2:L):o.tipo==='porta'?(rx?.2:1):(o.tipo==='elevacao'?L:.8);
      cx.fillStyle=o.tipo==='parede'?'#8a8f99':o.tipo==='porta'?'#a0703c':o.tipo==='elevacao'?'rgba(140,150,170,.35)':'#6b5232';
      cx.fillRect(g.ox+(o.x+W/2-w/2)*c,g.oy+(o.z+H/2-h/2)*c,w*c,h*c)});
    toks().forEach(function(k){var t=k.t,x=drag&&drag.id===k.id?drag.x:t.x,z=drag&&drag.id===k.id?drag.z:t.z,a=ART[t.classe]||{},cor=t.cor||a.cor||'#ffb454';
      var px=g.ox+(x+W/2)*c,py=g.oy+(z+H/2)*c,r=c*.42;cx.save();cx.beginPath();cx.arc(px,py,r,0,7);cx.fillStyle='#111';cx.fill();
      var im=img(a.img);if(im){cx.clip();cx.drawImage(im,px-r,py-r,r*2,r*2)}else{cx.fillStyle=cor;cx.globalAlpha=.85;cx.fill();cx.globalAlpha=1;cx.fillStyle='#fff';cx.font='700 '+Math.round(r*.9)+'px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(String(t.nome||'?').slice(0,1).toUpperCase(),px,py+1)}
      cx.restore();cx.beginPath();cx.arc(px,py,r,0,7);cx.lineWidth=Math.max(2,c*.07);cx.strokeStyle=cor;cx.stroke();
      if(t.hp&&t.hp.m>0){var f=Math.max(0,Math.min(1,t.hp.v/t.hp.m));cx.fillStyle='#000';cx.fillRect(px-r,py+r+2,r*2,4);cx.fillStyle=f>.5?'#4cd964':f>.25?'#ffcc00':'#ff3b30';cx.fillRect(px-r,py+r+2,r*2*f,4)}
      if(c>26){cx.fillStyle='rgba(0,0,0,.7)';var nm=String(t.nome||'').slice(0,14);cx.font='600 11px sans-serif';var tw=cx.measureText(nm).width;cx.fillRect(px-tw/2-4,py-r-17,tw+8,15);cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(nm,px,py-r-9)}});
    var es=docs['mesaGM/escuro'],e=es&&typeof es.c==='string'&&es.c.length===W*H?es.c:'';
    if(e){cx.fillStyle=me&&me.master?'rgba(0,0,0,.45)':'#050507';for(var q=0;q<e.length;q++)if(e[q]==='1')cx.fillRect(g.ox+(q%W)*c,g.oy+Math.floor(q/W)*c,c+.5,c+.5)}
  }
  function cel(ev){var g=geo(),r=cv.getBoundingClientRect();return {x:(ev.clientX-r.left-g.ox)/g.c-W/2,z:(ev.clientY-r.top-g.oy)/g.c-H/2}}
  function pode(t){return me&&(me.master||!t.dono||t.dono===me.me.id)}
  cv.addEventListener('pointerdown',function(ev){var p=cel(ev),best=null;toks().forEach(function(k){var d=Math.hypot(k.t.x-p.x,k.t.z-p.z);if(d<.5&&(!best||d<best.d))best={k:k,d:d}});
    if(best&&pode(best.k.t)){drag={id:best.k.id,x:best.k.t.x,z:best.k.t.z};try{cv.setPointerCapture(ev.pointerId)}catch(e){}}});
  cv.addEventListener('pointermove',function(ev){if(!drag)return;var p=cel(ev);drag.x=Math.max(-W/2+.5,Math.min(W/2-.5,p.x));drag.z=Math.max(-H/2+.5,Math.min(H/2-.5,p.z));draw()});
  function solta(){if(!drag)return;var d=drag;drag=null;var x=Math.floor(d.x)+.5,z=Math.floor(d.z)+.5;doc('mesaTokens/'+d.id).update({x:x,z:z,mov:Date.now()}).catch(function(){});draw()}
  cv.addEventListener('pointerup',solta);cv.addEventListener('pointercancel',solta);
  window.addEventListener('resize',draw);B.onDoc(function(p){var c=p.split('/')[0];if(c==='mesaTokens'||c==='mesaObjs'||c==='mesaGM')draw()});
  V2={draw:draw};draw();
}
var vq=(qs.match(/[?&]vista=(2d|3d)/)||[])[1];
document.addEventListener('DOMContentLoaded',function(){
  var mm=document.querySelector('.mv-main');if(mm){var sb=document.createElement('button');sb.type='button';sb.className='pc-side-bt';sb.title='Recolher ou abrir o painel';sb.textContent='⟩';
    sb.addEventListener('click',function(){var off=!document.documentElement.classList.contains('pc-side-off');window.__pcSide(off);sb.textContent=off?'⟨':'⟩';try{window.parent.postMessage({type:'pc-mesa-side',off:off},location.origin)}catch(e){}});mm.appendChild(sb)}
  if(vq==='2d')setTimeout(function(){window.__pcVista('2d')},300);
  nudge();
});
document.addEventListener('DOMContentLoaded',function(){var s=document.getElementById('mesa');if(s&&s.parentNode!==document.body)document.body.appendChild(s);entrar(0)});
})();`;
