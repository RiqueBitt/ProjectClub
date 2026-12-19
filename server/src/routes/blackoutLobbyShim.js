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
function req(m,b,id){return fetch('__mesas'+(id?'/'+encodeURIComponent(id):''),{method:m,credentials:'same-origin',headers:{'Content-Type':'application/json'},body:b?JSON.stringify(b):undefined}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j&&j.error||'Não deu certo agora.');return j})})}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
var D20='<svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"><path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M12 2 7.5 9.5h9zM3 7l4.5 2.5M21 7l-4.5 2.5M7.5 9.5 12 17l4.5-7.5M7.5 9.5 3 17M16.5 9.5 21 17M12 17v5M3 17h18"/></svg>';
var box=null;
function fechar(){if(box){box.remove();box=null}if(location.hash==='#mesa')try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
function erro(t){var e=box&&box.querySelector('.pcm-err');if(e)e.textContent=t||''}
function lista(){
  var ul=box.querySelector('.pcm-lista');ul.innerHTML='<li class="pcm-vazio">Carregando…</li>';
  req('GET').then(function(r){var ms=r.mesas||[];
    if(!ms.length){ul.innerHTML='<li class="pcm-vazio">Você ainda não está em nenhuma mesa. Crie uma embaixo (você vira o mestre) ou espere um convite no privado.</li>';return}
    ul.innerHTML='';ms.forEach(function(m){var li=document.createElement('li');li.className='pcm-item';
      var jog=Math.max(0,(m.members||[]).length-1),pips='';for(var k=0;k<4;k++)pips+='<i class="'+(k<jog?'on':'')+'"></i>';
      li.innerHTML='<span class="pcm-ico">'+D20+'</span>'
        +'<div class="pcm-inf"><div class="pcm-l1"><b class="pcm-nome">'+esc(m.name)+'</b><span class="pcm-tipo">'+esc(m.tipo||'Oneshot')+'</span></div>'
        +'<div class="pcm-l2"><span class="pcm-st"><i></i>'+(m.isMaster?'Mestre':'Convidado')+'</span><span class="pcm-pips">'+pips+'</span><span class="pcm-n">'+jog+'/4 jogadores</span></div></div>'
        +'<div class="pcm-acs">'+(m.isMaster?'<button type="button" class="pcm-bt" data-a="ren">Renomear</button><button type="button" class="pcm-bt" data-a="del">Excluir</button>':'<button type="button" class="pcm-bt" data-a="sair">Sair</button>')+'<button type="button" class="pcm-bt pcm-pri" data-a="ent">Entrar</button></div>';
      li.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button[data-a]');if(!b)return;var a=b.getAttribute('data-a');erro('');
        if(a==='ent')return abrir(m.id,false);
        if(a==='ren'){var n=prompt('Novo nome da mesa',m.name);if(!n)return;req('PATCH',{name:n},m.id).then(lista).catch(function(x){erro(x.message)});return}
        if(a==='del'||a==='sair'){if(!confirm(a==='del'?'Excluir a mesa "'+m.name+'"? O mapa e os tokens dela somem.':'Sair da mesa "'+m.name+'"?'))return;req('DELETE',null,m.id).then(lista).catch(function(x){erro(x.message)})}});
      ul.appendChild(li)})
  }).catch(function(e){ul.innerHTML='<li class="pcm-vazio">'+esc(e.message)+'</li>'})
}
function mostrar(){
  if(box)return;box=document.createElement('div');box.className='pcm-bg';
  box.innerHTML='<div class="pcm" role="dialog" aria-modal="true" aria-label="Jogar"><button type="button" class="pcm-x" aria-label="Fechar">×</button><h2>Jogar</h2>'
   +'<p class="pcm-p">Abra uma mesa e convide seus amigos do Project Club: quem cria é o mestre, e os convidados recebem o convite no privado.</p>'
   +'<p class="pcm-err" role="alert"></p><ul class="pcm-lista"></ul>'
   +'<form class="pcm-nova"><input maxlength="60" placeholder="Nome da nova mesa" aria-label="Nome da nova mesa"><select aria-label="Tipo da mesa"><option>Oneshot</option><option>Campanha curta</option><option>Campanha longa</option></select><button type="submit" class="pcm-bt">+ Criar mesa</button></form></div>';
  document.body.appendChild(box);
  box.addEventListener('mousedown',function(e){if(e.target===box)fechar()});
  box.querySelector('.pcm-x').addEventListener('click',fechar);
  var f=box.querySelector('.pcm-nova');f.addEventListener('submit',function(e){e.preventDefault();var bt=f.querySelector('button');bt.disabled=true;erro('');
    req('POST',{name:f.querySelector('input').value,tipo:f.querySelector('select').value}).then(function(m){abrir(m.id,true)}).catch(function(x){erro(x.message)}).then(function(){bt.disabled=false})});
  lista();
}
var css=document.createElement('style');
css.textContent='.pcm-bg{position:fixed;inset:0;z-index:99999;display:grid;place-items:center;padding:16px;background:rgba(4,5,8,.78)}'
 +'.pcm{position:relative;width:min(760px,100%);max-height:90vh;overflow:auto;display:flex;flex-direction:column;gap:14px;padding:30px 44px 34px;background:linear-gradient(180deg,#1b1d22,#111317);border:1px solid #33373e;border-top:2px solid #6f8fb5;box-shadow:0 30px 80px rgba(0,0,0,.7);color:#e9e6df;font-family:inherit}'
 +'.pcm h2{margin:0;font-size:34px;font-weight:800;letter-spacing:.02em;text-transform:uppercase;line-height:1}'
 +'.pcm-x{position:absolute;top:10px;right:12px;background:none;border:0;color:#8b8f97;font-size:28px;line-height:1;cursor:pointer}.pcm-x:hover{color:#fff}'
 +'.pcm-p{margin:0;color:#b9bcc3;font-size:14.5px;line-height:1.5}'
 +'.pcm-err{margin:0;color:#ff8a7a;font-size:13px}.pcm-err:empty{display:none}'
 +'.pcm-lista{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:10px}'
 +'.pcm-item{display:grid;grid-template-columns:56px minmax(0,1fr) auto;align-items:center;gap:16px;padding:16px 18px;background:repeating-linear-gradient(135deg,rgba(255,255,255,.012) 0 6px,transparent 6px 12px),#1a1c21;border:1px solid #2c3037;border-left:3px solid #9cc7ff;border-radius:4px}'
 +'.pcm-ico{display:grid;place-items:center;width:56px;height:56px;border:1px solid #3a3f47;border-radius:6px;background:#121418;color:#aeb6c4}'
 +'.pcm-inf{min-width:0;display:flex;flex-direction:column;gap:8px}.pcm-l1,.pcm-l2{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0}'
 +'.pcm-nome{font-size:20px;font-weight:800;text-transform:uppercase;letter-spacing:.02em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}'
 +'.pcm-tipo{padding:2px 8px;border-radius:2px;background:rgba(255,180,84,.14);color:#ffb454;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}'
 +'.pcm-st{display:inline-flex;align-items:center;gap:6px;padding:2px 10px;border:1px solid #3d6b4a;border-radius:999px;color:#cfe9d6;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}.pcm-st i{width:7px;height:7px;border-radius:50%;background:#3ddc84}'
 +'.pcm-pips{display:inline-flex;gap:4px}.pcm-pips i{width:9px;height:9px;transform:rotate(45deg);border:1px solid #6f7783}.pcm-pips i.on{background:#9cc7ff;border-color:#9cc7ff}'
 +'.pcm-n{color:#9da2ab;font-size:13px}'
 +'.pcm-acs{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}'
 +'.pcm-bt{padding:9px 16px;border:1px solid #3a3f47;border-radius:2px;background:#15171b;color:#e9e6df;font:inherit;font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;white-space:nowrap}.pcm-bt:hover{border-color:#9cc7ff}'
 +'.pcm-pri{background:#a9cdf7;border-color:#a9cdf7;color:#0c1724}.pcm-pri:hover{background:#c3dcfa}.pcm-bt:disabled{opacity:.5}'
 +'.pcm-vazio{color:#9da2ab;font-size:14px;padding:6px 2px}'
 +'.pcm-nova{display:grid;grid-template-columns:minmax(0,1fr) 170px auto;gap:8px}.pcm-nova input,.pcm-nova select{min-width:0;padding:12px 12px;background:#121418;border:1px solid #33373e;border-radius:2px;color:#fff;font:inherit;font-size:15px}'
 +'@media (max-width:640px){.pcm{padding:24px 18px}.pcm-item{grid-template-columns:44px minmax(0,1fr)}.pcm-ico{width:44px;height:44px}.pcm-acs{grid-column:1/-1;justify-content:stretch}.pcm-acs .pcm-bt{flex:1}.pcm-nova{grid-template-columns:1fr}}';
document.head.appendChild(css);
// O menu esconde "Mesa" na versão estática: mostra de novo e abre a lista.
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href="#mesa"]');if(!a)return;e.preventDefault();e.stopPropagation();mostrar()},true);
document.addEventListener('DOMContentLoaded',function(){
  document.querySelectorAll('a[href="#mesa"]').forEach(function(a){var irm=a.previousElementSibling;var d=irm?getComputedStyle(irm).display:'inline-block';a.style.setProperty('display',d==='none'?'inline-block':d,'important')});
  if(location.hash==='#mesa')mostrar();
});
})();`;
