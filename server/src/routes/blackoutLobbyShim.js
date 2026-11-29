// Mesas no site do compêndio (sem ?pc=...): o link "Mesa" do menu volta e
// abre a lista das suas mesas. "Abrir mesa" cria uma (você vira o mestre) e
// leva pra /mesa/<id> no Project Club, já com o convite de amigos aberto.
// Rotas: GET/POST /blackout/__mesas (routes/blackoutSite.js).
//
// Isto é código do navegador, entregue como texto dentro do __conta.js.
module.exports = `(function(){
if(/[?&]pc=/.test(location.search))return;
function abrir(id,conv){
  try{if(window.parent&&window.parent!==window){window.parent.postMessage({type:'bo-mesa-open',id:id,convidar:!!conv},location.origin);return}}catch(e){}
  location.href='/mesa/'+encodeURIComponent(id)+(conv?'?convidar=1':'');
}
function req(m,b){return fetch('__mesas',{method:m,credentials:'same-origin',headers:{'Content-Type':'application/json'},body:b?JSON.stringify(b):undefined}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j&&j.error||'Não deu certo agora.');return j})})}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var box=null;
function fechar(){if(box){box.remove();box=null}if(location.hash==='#mesa')try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
function lista(){
  var ul=box.querySelector('.pcm-lista');ul.innerHTML='<li class="pcm-vazio">Carregando…</li>';
  req('GET').then(function(r){var ms=r.mesas||[];
    if(!ms.length){ul.innerHTML='<li class="pcm-vazio">Você ainda não está em nenhuma mesa. Abra uma e convide seus amigos, ou espere um convite no privado.</li>';return}
    ul.innerHTML='';ms.forEach(function(m){var li=document.createElement('li');li.className='pcm-item';
      li.innerHTML='<div class="pcm-inf"><b>'+esc(m.name)+'</b><small>'+(m.isMaster?'Você é o mestre':'Convidado')+' · '+m.members.length+' na mesa</small></div><button type="button" class="pcm-bt pcm-pri">Entrar</button>';
      li.querySelector('button').addEventListener('click',function(){abrir(m.id,false)});ul.appendChild(li)})
  }).catch(function(e){ul.innerHTML='<li class="pcm-vazio">'+esc(e.message)+'</li>'})
}
function mostrar(){
  if(box)return;box=document.createElement('div');box.className='pcm-bg';
  box.innerHTML='<div class="pcm" role="dialog" aria-modal="true" aria-label="Mesas"><div class="pcm-hd"><h2>Jogar</h2><button type="button" class="pcm-x" aria-label="Fechar">×</button></div>'
   +'<p class="pcm-p">Abra uma mesa: você vira o mestre e convida amigos do Project Club. Eles recebem o convite no privado.</p>'
   +'<form class="pcm-nova"><input maxlength="60" placeholder="Nome da mesa" aria-label="Nome da mesa"><button type="submit" class="pcm-bt pcm-pri">Abrir mesa</button></form>'
   +'<p class="pcm-err" role="alert"></p><h3>Suas mesas</h3><ul class="pcm-lista"></ul></div>';
  document.body.appendChild(box);
  box.addEventListener('mousedown',function(e){if(e.target===box)fechar()});
  box.querySelector('.pcm-x').addEventListener('click',fechar);
  var f=box.querySelector('.pcm-nova');f.addEventListener('submit',function(e){e.preventDefault();var bt=f.querySelector('button'),er=box.querySelector('.pcm-err');bt.disabled=true;er.textContent='';
    req('POST',{name:f.querySelector('input').value}).then(function(m){abrir(m.id,true)}).catch(function(x){er.textContent=x.message}).then(function(){bt.disabled=false})});
  lista();
}
var css=document.createElement('style');
css.textContent='.pcm-bg{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:16px;background:rgba(0,0,0,.72)}'
 +'.pcm{width:min(480px,100%);max-height:90vh;overflow:auto;display:flex;flex-direction:column;gap:10px;padding:20px;background:linear-gradient(180deg,#16181d,#0d0e11);border:1px solid #3a3f47;border-radius:4px;box-shadow:0 0 0 1px #000,0 24px 60px rgba(0,0,0,.7);color:#e8dcc4;font-family:inherit}'
 +'.pcm-hd{display:flex;align-items:center;justify-content:space-between}.pcm h2{margin:0;font-size:22px;letter-spacing:.08em;text-transform:uppercase}.pcm h3{margin:6px 0 0;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#8d8576}'
 +'.pcm-x{background:none;border:0;color:#aaa;font-size:26px;cursor:pointer;line-height:1}.pcm-p{margin:0;color:#b9b0a0;font-size:14px}'
 +'.pcm-nova{display:flex;gap:8px}.pcm-nova input{flex:1;min-width:0;padding:9px 11px;background:#0b0c0f;border:1px solid #3a3f47;border-radius:3px;color:#fff;font:inherit}'
 +'.pcm-bt{padding:9px 14px;border:1px solid #3a3f47;border-radius:3px;background:#15171b;color:#e8dcc4;font:inherit;font-weight:700;letter-spacing:.05em;text-transform:uppercase;cursor:pointer;white-space:nowrap}'
 +'.pcm-pri{background:linear-gradient(180deg,#ffc66d,#e0922a);border-color:#ffc66d;color:#1a1205}.pcm-bt:disabled{opacity:.5}'
 +'.pcm-err{margin:0;color:#ff7a6b;font-size:13px}.pcm-err:empty{display:none}.pcm-lista{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}'
 +'.pcm-item{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#101216;border:1px solid #2a2e35;border-left:3px solid #ffb454;border-radius:3px}'
 +'.pcm-inf{flex:1;min-width:0;display:flex;flex-direction:column}.pcm-inf small{color:#8d8576}.pcm-vazio{color:#8d8576;font-size:13.5px;padding:8px 2px}'
 +'@media (max-width:520px){.pcm-nova{flex-direction:column}}';
document.head.appendChild(css);
// O menu esconde "Mesa" na versão estática: mostra de novo e abre a lista.
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href="#mesa"]');if(!a)return;e.preventDefault();e.stopPropagation();mostrar()},true);
document.addEventListener('DOMContentLoaded',function(){
  document.querySelectorAll('a[href="#mesa"]').forEach(function(a){var irm=a.previousElementSibling;var d=irm?getComputedStyle(irm).display:'inline-block';a.style.setProperty('display',d==='none'?'inline-block':d,'important')});
  if(location.hash==='#mesa')mostrar();
});
})();`;
