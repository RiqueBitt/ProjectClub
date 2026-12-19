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
// (dez/2026: "Psiônico" virou "Psíquico" no site — tokens antigos acham a arte pelo nome novo.)
var cams={};
function dropCam(v){try{v.pause();v.srcObject=null}catch(e){}v.remove()}
function camLoop(){if(document.hidden)return;var vs={};try{vs=(B.videos&&B.videos())||{}}catch(e){vs={}}
  var lis=document.querySelectorAll('#mvParty .ff7-party > li');
  for(var i=0;i<lis.length&&i<4;i++){var sd=docs['mesaSlots/s'+(i+1)],uid=sd&&sd.uid,st=uid&&vs[uid],ret=lis[i].querySelector('.ff7-ret');if(!ret)continue;
    var v=ret.querySelector('video.pc-cam');
    if(!st){if(v)dropCam(v);continue}
    if(!v){v=cams[uid];if(!v){v=document.createElement('video');v.className='pc-cam';v.muted=true;v.autoplay=true;v.playsInline=true;v.setAttribute('playsinline','');cams[uid]=v}ret.appendChild(v)}
    if(v.srcObject!==st){v.srcObject=st;try{v.play()}catch(e){}}}
  // Quem desligou a câmera (ou saiu): solta o vídeo guardado — senão ele segura a transmissão antiga na memória.
  for(var k in cams){if(!vs[k]){dropCam(cams[k]);delete cams[k]}}
}
setInterval(camLoop,700);
var cst=document.createElement('style');cst.textContent='.ff7-ret{position:relative}.ff7-ret video.pc-cam{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;z-index:2}';document.head.appendChild(cst);
// ===== Painel lateral recolhível e mesa em 2D (opção do Project Club) =====
var lay=document.createElement('style');
lay.textContent='.mv-main{position:relative}.mv-main .mv-stage,.mv-side{height:calc(100vh - 96px)!important}'
 +'html.pc-side-off .mv-main{grid-template-columns:minmax(0,1fr)!important}html.pc-side-off .mv-side{display:none!important}'
 +'.pc-side-bt{position:absolute;top:8px;z-index:30;width:26px;height:44px;border:1px solid #3a3f47;border-radius:3px;background:#15171b;color:#ffd28a;font:700 15px sans-serif;cursor:pointer;right:392px}'
 +'html.pc-side-off .pc-side-bt{right:6px}.pc-side-bt:hover{border-color:#ffb454}'
 +'canvas.pc2d,canvas.pc3d{position:absolute;inset:0;width:100%;height:100%;z-index:1;display:none;touch-action:none}html.pc-2d canvas.pc2d,html.pc-3d canvas.pc3d{display:block}html.pc-3d canvas.pc3d{cursor:grab}'
 +'html.pc-2d #mvStage>canvas:not(.pc2d):not(.pc3d),html.pc-3d #mvStage>canvas:not(.pc2d):not(.pc3d){visibility:hidden}html.pc-2d #mvSem,html.pc-3d #mvSem{display:none!important}'
 +'.pc3d-dica{position:absolute;right:10px;bottom:8px;z-index:2;font:600 11px sans-serif;color:rgba(255,255,255,.55);pointer-events:none;display:none}html.pc-3d .pc3d-dica{display:block}'
 +'@media (max-width:760px){.pc-side-bt{display:none}}';
document.head.appendChild(lay);
function nudge(){[60,400,1200].forEach(function(t){setTimeout(function(){window.dispatchEvent(new Event('resize'))},t)})}
window.__pcSide=function(off){document.documentElement.classList.toggle('pc-side-off',!!off);nudge()};
var V2=null;
var V3=null;
window.__pcVista=function(v){var d2=v==='2d';document.documentElement.classList.toggle('pc-2d',d2);document.documentElement.classList.toggle('pc-3d',!d2);if(d2)iniciar2D();else iniciar3D();if(V2)V2.draw();if(V3)V3.draw()};
function arte(){var m={};try{(window.BO_STATIC.classes||[]).forEach(function(g){(g.a||[]).forEach(function(a){m[a.nome]={img:/^[a-f0-9]{8,64}$/i.test(a.img||'')?'_blob/'+a.img+'.webp':null,cor:a.cor||'#4fb8aa'}})})}catch(e){}if(m['Psíquico']&&!m['Psiônico'])m['Psiônico']=m['Psíquico'];return m}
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
// ----- Mesa 3D própria (perspectiva desenhada em canvas, sem WebGL) -----
function iniciar3D(){
  if(V3)return;var st=document.getElementById('mvStage');if(!st)return;
  var cv=document.createElement('canvas');cv.className='pc3d';st.insertBefore(cv,st.firstChild);
  var dica=document.createElement('div');dica.className='pc3d-dica';dica.textContent='Arraste o fundo pra girar · roda do mouse pra zoom · arraste um token pra mover';st.appendChild(dica);
  var cx=cv.getContext('2d'),W=24,H=16,ART=arte(),imgs={},me=null,drag=null,orb=null;ready.then(function(r){me=r});
  var cam={yaw:0,pitch:0.5,dist:19,fov:0.85};
  function img(u){if(!u)return null;if(!imgs[u]){var i=new Image();i.onload=function(){draw()};i.src=u;imgs[u]=i}return imgs[u].complete&&imgs[u].naturalWidth?imgs[u]:null}
  function sub(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]}
  function crs(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}function nrm(a){var l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
  var C,F,R,U,FO,cw,ch;
  function setup(){var r=st.getBoundingClientRect(),dp=window.devicePixelRatio||1;cw=r.width;ch=r.height;
    if(cv.width!==Math.round(cw*dp)||cv.height!==Math.round(ch*dp)){cv.width=Math.round(cw*dp);cv.height=Math.round(ch*dp)}cx.setTransform(dp,0,0,dp,0,0);
    var cp=Math.cos(cam.pitch);C=[cam.dist*cp*Math.sin(cam.yaw),cam.dist*Math.sin(cam.pitch),cam.dist*cp*Math.cos(cam.yaw)];
    F=nrm(sub([0,0,0],C));R=nrm(crs(F,[0,1,0]));U=crs(R,F);FO=ch/(2*Math.tan(cam.fov/2))}
  function pj(p){var v=sub(p,C),z=dot(v,F);if(z<0.2)return null;return [cw/2+dot(v,R)/z*FO,ch/2-dot(v,U)/z*FO,z]}
  function chao(sx,sy){var d=nrm([F[0]+R[0]*(sx-cw/2)/FO-U[0]*(sy-ch/2)/FO,F[1]+R[1]*(sx-cw/2)/FO-U[1]*(sy-ch/2)/FO,F[2]+R[2]*(sx-cw/2)/FO-U[2]*(sy-ch/2)/FO]);if(d[1]>-0.001)return null;var t=-C[1]/d[1];return {x:C[0]+d[0]*t,z:C[2]+d[2]*t}}
  function poly(pts,fill,stroke,lw){var q=[];for(var i=0;i<pts.length;i++){var a=pj(pts[i]);if(!a)return;q.push(a)}cx.beginPath();cx.moveTo(q[0][0],q[0][1]);for(var j=1;j<q.length;j++)cx.lineTo(q[j][0],q[j][1]);cx.closePath();if(fill){cx.fillStyle=fill;cx.fill()}if(stroke){cx.strokeStyle=stroke;cx.lineWidth=lw||1;cx.stroke()}}
  function line(a,b){var p=pj(a),q=pj(b);if(!p||!q)return;cx.moveTo(p[0],p[1]);cx.lineTo(q[0],q[1])}
  function sombra(f,base){var k=0.55+0.45*Math.max(0,dot(f,nrm([0.4,1,0.6])));return 'rgb('+Math.round(base[0]*k)+','+Math.round(base[1]*k)+','+Math.round(base[2]*k)+')'}
  function caixa(x0,z0,x1,z1,h,base){var P=[[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1],[x0,h,z0],[x1,h,z0],[x1,h,z1],[x0,h,z1]];
    var fs=[[[4,5,6,7],[0,1,0]],[[0,1,5,4],[0,0,-1]],[[1,2,6,5],[1,0,0]],[[2,3,7,6],[0,0,1]],[[3,0,4,7],[-1,0,0]]];
    var cen=[(x0+x1)/2,h/2,(z0+z1)/2];
    fs.forEach(function(f){var mid=[0,0,0];f[0].forEach(function(i){mid[0]+=P[i][0]/4;mid[1]+=P[i][1]/4;mid[2]+=P[i][2]/4});var vis=dot(f[1],sub(C,mid))>0;f.vis=vis;f.z=dot(sub(mid,C),F)});
    fs.filter(function(f){return f.vis}).sort(function(a,b){return b.z-a.z}).forEach(function(f){poly(f[0].map(function(i){return P[i]}),sombra(f[1],base),'rgba(0,0,0,.35)',1)});return cen}
  function itens(){var a=[];Object.keys(docs).forEach(function(p){var d=docs[p];if(!d||(d.mesa||'principal')!=='principal')return;if(p.indexOf('mesaTokens/')===0)a.push({k:'t',id:p.slice(11),t:d});else if(p.indexOf('mesaObjs/')===0)a.push({k:'o',id:p.slice(9),o:d})});return a}
  function draw(){
    setup();var g=cx.createLinearGradient(0,0,0,ch);g.addColorStop(0,'#161a24');g.addColorStop(1,'#050608');cx.fillStyle=g;cx.fillRect(0,0,cw,ch);
    var B=0.7;caixa(-W/2-B,-H/2-B,W/2+B,H/2+B,0.001,[92,62,34]);
    poly([[-W/2-B,0,-H/2-B],[W/2+B,0,-H/2-B],[W/2+B,0,H/2+B],[-W/2-B,0,H/2+B]],'#4a3220');
    poly([[-W/2,0.01,-H/2],[W/2,0.01,-H/2],[W/2,0.01,H/2],[-W/2,0.01,H/2]],'#101217');
    for(var i=0;i<W;i++)for(var j=0;j<H;j++)if((i+j)%2===0)poly([[-W/2+i,0.012,-H/2+j],[-W/2+i+1,0.012,-H/2+j],[-W/2+i+1,0.012,-H/2+j+1],[-W/2+i,0.012,-H/2+j+1]],'rgba(255,255,255,.045)');
    cx.beginPath();cx.strokeStyle='rgba(255,255,255,.08)';cx.lineWidth=1;for(var a=0;a<=W;a++)line([-W/2+a,0.015,-H/2],[-W/2+a,0.015,H/2]);for(var b=0;b<=H;b++)line([-W/2,0.015,-H/2+b],[W/2,0.015,-H/2+b]);cx.stroke();
    var es=docs['mesaGM/escuro'],e=es&&typeof es.c==='string'&&es.c.length===W*H?es.c:'';
    if(e){var fogc=me&&me.master?'rgba(0,0,0,.5)':'#050507';for(var q=0;q<e.length;q++)if(e[q]==='1'){var fx=-W/2+(q%W),fz=-H/2+Math.floor(q/W);poly([[fx,0.02,fz],[fx+1,0.02,fz],[fx+1,0.02,fz+1],[fx,0.02,fz+1]],fogc)}}
    var L=itens().map(function(it){var x=it.k==='t'?(drag&&drag.id===it.id?drag.x:it.t.x):it.o.x,z=it.k==='t'?(drag&&drag.id===it.id?drag.z:it.t.z):it.o.z;it.x=x;it.z=z;it.d=dot(sub([x,0,z],C),F);return it}).sort(function(a,b){return b.d-a.d});
    L.forEach(function(it){
      if(it.k==='o'){var o=it.o,Lg=o.tam||1,rx=(o.rot||0)%2===0,w,h,alt,base;
        if(o.tipo==='parede'){w=rx?Lg:.25;h=rx?.25:Lg;alt=1.6;base=[140,146,158]}else if(o.tipo==='porta'){w=rx?1:.2;h=rx?.2:1;alt=1.9;base=[150,98,52]}else if(o.tipo==='elevacao'){w=h=Lg;alt=(o.alt||1)*.5;base=[110,118,136]}else{w=h=.8;alt=.8;base=[120,88,50]}
        caixa(it.x-w/2,it.z-h/2,it.x+w/2,it.z+h/2,alt,base);return}
      var t=it.t,a=ART[t.classe]||{},cor=t.cor||a.cor||'#ffb454',pts=[];
      for(var k=0;k<18;k++){var an=k/18*Math.PI*2;pts.push([it.x+Math.cos(an)*.42,0.03,it.z+Math.sin(an)*.42])}
      poly(pts,'rgba(0,0,0,.55)',cor,2.5);
      var pb=pj([it.x,0.05,it.z]),pt=pj([it.x,1.7,it.z]);if(!pb||!pt)return;
      var hh=Math.max(8,pb[1]-pt[1]),ww=hh*.72,x0=pb[0]-ww/2,y0=pt[1];
      cx.fillStyle='rgba(0,0,0,.35)';cx.fillRect(x0+3,y0+3,ww,hh);
      cx.fillStyle='#14161b';cx.fillRect(x0,y0,ww,hh);
      var im=img(a.img);if(im){var sc=Math.max(ww/im.naturalWidth,hh/im.naturalHeight),iw=im.naturalWidth*sc,ih=im.naturalHeight*sc;cx.save();cx.beginPath();cx.rect(x0,y0,ww,hh);cx.clip();cx.drawImage(im,x0+(ww-iw)/2,y0+(hh-ih)/2,iw,ih);cx.restore()}
      else{cx.fillStyle=cor;cx.globalAlpha=.35;cx.fillRect(x0,y0,ww,hh);cx.globalAlpha=1;cx.fillStyle='#fff';cx.font='800 '+Math.round(hh*.42)+'px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(String(t.nome||'?').slice(0,1).toUpperCase(),x0+ww/2,y0+hh/2)}
      cx.lineWidth=Math.max(1.5,hh*.035);cx.strokeStyle=cor;cx.strokeRect(x0,y0,ww,hh);
      if(t.hp&&t.hp.m>0){var fr=Math.max(0,Math.min(1,t.hp.v/t.hp.m));cx.fillStyle='#000';cx.fillRect(x0,y0+hh+3,ww,4);cx.fillStyle=fr>.5?'#4cd964':fr>.25?'#ffcc00':'#ff3b30';cx.fillRect(x0,y0+hh+3,ww*fr,4)}
      if(hh>26){var nm=String(t.nome||'').slice(0,16);cx.font='700 11px sans-serif';var tw=cx.measureText(nm).width;cx.fillStyle='rgba(0,0,0,.75)';cx.fillRect(pb[0]-tw/2-5,y0-18,tw+10,15);cx.fillStyle='#fff';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(nm,pb[0],y0-10)}
      it.box=[x0,y0,ww,hh]});
    V3.last=L;
  }
  function pode(t){return me&&(me.master||!t.dono||t.dono===me.me.id)}
  function pos(ev){var r=cv.getBoundingClientRect();return [ev.clientX-r.left,ev.clientY-r.top]}
  cv.addEventListener('pointerdown',function(ev){var p=pos(ev),hit=null;(V3.last||[]).slice().reverse().forEach(function(it){if(hit||it.k!=='t'||!it.box)return;var b=it.box;if(p[0]>=b[0]&&p[0]<=b[0]+b[2]&&p[1]>=b[1]-4&&p[1]<=b[1]+b[3]+8)hit=it});
    try{cv.setPointerCapture(ev.pointerId)}catch(e){}
    if(hit&&pode(hit.t)){drag={id:hit.id,x:hit.t.x,z:hit.t.z};return}
    orb={x:p[0],y:p[1],yaw:cam.yaw,pitch:cam.pitch};cv.style.cursor='grabbing'});
  cv.addEventListener('pointermove',function(ev){var p=pos(ev);
    if(drag){var c=chao(p[0],p[1]);if(c){drag.x=Math.max(-W/2+.5,Math.min(W/2-.5,c.x));drag.z=Math.max(-H/2+.5,Math.min(H/2-.5,c.z));draw()}return}
    if(orb){cam.yaw=orb.yaw-(p[0]-orb.x)*0.008;cam.pitch=Math.max(0.35,Math.min(1.45,orb.pitch+(p[1]-orb.y)*0.006));draw()}});
  function solta(){cv.style.cursor='';if(orb){orb=null;return}if(!drag)return;var d=drag;drag=null;doc('mesaTokens/'+d.id).update({x:Math.floor(d.x)+.5,z:Math.floor(d.z)+.5,mov:Date.now()}).catch(function(){});draw()}
  cv.addEventListener('pointerup',solta);cv.addEventListener('pointercancel',solta);
  cv.addEventListener('wheel',function(ev){ev.preventDefault();cam.dist=Math.max(9,Math.min(50,cam.dist*(ev.deltaY>0?1.1:0.9)));draw()},{passive:false});
  window.addEventListener('resize',draw);B.onDoc(function(p){var c=p.split('/')[0];if(c==='mesaTokens'||c==='mesaObjs'||c==='mesaGM')draw()});
  V3={draw:draw,last:[]};draw();
}
var vq=(qs.match(/[?&]vista=(2d|3d)/)||[])[1];
document.addEventListener('DOMContentLoaded',function(){
  var mm=document.querySelector('.mv-main');if(mm){var sb=document.createElement('button');sb.type='button';sb.className='pc-side-bt';sb.title='Recolher ou abrir o painel';sb.textContent='⟩';
    sb.addEventListener('click',function(){var off=!document.documentElement.classList.contains('pc-side-off');window.__pcSide(off);sb.textContent=off?'⟨':'⟩';try{window.parent.postMessage({type:'pc-mesa-side',off:off},location.origin)}catch(e){}});mm.appendChild(sb)}
  setTimeout(function(){window.__pcVista(vq==='2d'?'2d':'3d')},300);
  nudge();
});
document.addEventListener('DOMContentLoaded',function(){var s=document.getElementById('mesa');if(s&&s.parentNode!==document.body)document.body.appendChild(s);entrar(0)});
})();`;
