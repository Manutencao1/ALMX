// Sincronização com o Supabase: uma tabela por assunto. As fotos (base64) vão para o Storage (bucket "fotos");
// o banco guarda só a referência "sto:f/<hash>.jpg". Na tela, as fotos continuam como antes.
(function(){
window.pcmFoto=function(ref){return baixaFoto(ref)};
var C=window.PCM_CONFIG||{};
if(!C.url||!C.key||C.url.indexOf('COLE')>-1){console.warn('[PCM] Supabase não configurado: funcionando só neste aparelho.');return}
var S=function(x){return x==null?null:String(x)},N=function(x){return +x||0},IDS=new WeakMap(),sb,last={},ready=false,saving=false,tmr=null,rd=null,badge,pend=[];
var FOTOS='fotos',PFX='sto:',ftc=new Map(),fph=new Map();
var SPEC={US:{t:'usuarios',c:function(r){return{nome:S(r[0]),perfil:S(r[1]),online:N(r[2])}}},EQ:{t:'equipamentos',c:function(e){return{codigo:S(e.id),nome:S(e.n),situacao:S(e.s),setor:S(e.loc)}}},
OS:{t:'ordens_servico',c:function(r){return{numero:S(r[0]),equipamento:S(r[1]),tipo:S(r[2]),prioridade:S(r[3]),tecnico:S(r[4]),status:S(r[5]),descricao:S(r[6]),aberta_em:S(r[10]),concluida_em:S(r[12])}}},
PV:{t:'preventivas',c:function(r){return{equipamento:S(r[0]),tarefa:S(r[1]),frequencia:S(r[2]),proxima:S(r[3]),progresso:N(r[4])}}},
CP:{t:'compras',c:function(r){return{sc:S(r[0]),peca:S(r[1]),motivo:S(r[2]),etapa:S(r[3]),fornecedor:S(r[5]),prazo:S(r[6])}}},
PD:{t:'pedidos_peca',c:function(r){return{numero:S(r[0]),peca:S(r[1]),equipamento:S(r[2]),motivo:S(r[3]),quantidade:N(r[4]),tecnico:S(r[5]),situacao:S(r[6])}}},
FN:{t:'fornecedores',c:function(r){return{nome:S(r[0]),cidade:S(r[1]),telefone:S(r[2])}}},PN:{t:'pecas',c:function(r){return{nome:S(r[0]),codigo:S(r[1]),estoque:N(r[2]),minimo:N(r[3])}}},
ENDS:{t:'enderecos',c:function(x){return{rua:S(x.r),nivel:S(x.n),caixa:S(x.c)}}},CH:{t:'chat',c:function(m){return{de:S(m.de),para:S(m.para),texto:S(m.txt),em:S(m.at)}}},NT:{t:'notificacoes',c:function(n){return{para:S(n.to),tipo:S(n.k||'')}}}};
var OBJT={LOCP:'locais_pecas',PFOTO:'fotos_pecas',PF:'perfis_app',SYS:'configuracoes',PERM:'configuracoes',AGENDA:'configuracoes'},BYT={},TABS=['configuracoes','locais_pecas','fotos_pecas','perfis_app'];
Object.keys(SPEC).forEach(function(n){BYT[SPEC[n].t]=n;TABS.push(SPEC[n].t)});
var G=function(n){return window[n]},sp=function(k){var i=k.indexOf('|');return [k.slice(0,i),k.slice(i+1)]};
function uid(){return (window.crypto&&crypto.randomUUID)?crypto.randomUUID():'i'+Date.now().toString(36)+Math.random().toString(36).slice(2,10)}
function idOf(it){var id=IDS.get(it);if(!id){id=uid();IDS.set(it,id)}return id}
function st(t,c){var m=/^⚠/.test(t)?'off':/Salvando|Carregando/.test(t)?'busy':'ok';if(!document.getElementById('pcm-show-sync')){var hs=document.createElement('style');hs.id='pcm-show-sync';hs.textContent='#syncst{display:inline-flex!important;cursor:pointer}#syncst #syncTxt{display:none}#syncst:hover #syncTxt,#syncst:focus #syncTxt,#syncst:active #syncTxt,#syncst.show #syncTxt{display:inline}';document.head.appendChild(hs)}if(window.pcmSetSync)window.pcmSetSync(m);var e=document.getElementById('syncst');if(e){e.removeAttribute('title');e.setAttribute('tabindex','0');if(!e.dataset.tap){e.dataset.tap=1;e.addEventListener('click',function(){e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(function(){e.classList.remove('show')},2500)})}}}

/* ---------- FOTOS NO STORAGE ---------- */
// hashOf(): impressão digital da foto (SHA-256); se o navegador não tiver crypto.subtle, usa um hash simples
async function hashOf(s){
  try{var d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));
    return Array.from(new Uint8Array(d)).map(function(b){return b.toString(16).padStart(2,'0')}).join('')}
  catch(e){var h1=0xdeadbeef,h2=0x41c6ce57;for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}
    return (h1>>>0).toString(16)+(h2>>>0).toString(16)+s.length.toString(16)}
}
// enviaFoto(): sobe a foto (dataURL) para o bucket e devolve a referência curta
async function enviaFoto(du){
  if(fph.has(du))return fph.get(du);
  var caminho='f/'+(await hashOf(du))+'.jpg',ref=PFX+caminho;
  var blob=await (await fetch(du)).blob();
  var r=await sb.storage.from(FOTOS).upload(caminho,blob,{contentType:'image/jpeg',upsert:false});
  if(r.error&&!/already exists|duplicate|409/i.test(String(r.error.statusCode||'')+' '+(r.error.message||'')))throw r.error;
  ftc.set(ref,du);fph.set(du,ref);return ref;
}
// baixaFoto(): busca a foto no bucket e devolve o dataURL para a tela
async function baixaFoto(ref){
  if(ftc.has(ref))return ftc.get(ref);
  try{
    var r=await sb.storage.from(FOTOS).download(ref.slice(PFX.length));if(r.error)throw r.error;
    var du=await new Promise(function(res,rej){var fr=new FileReader();fr.onload=function(){res(fr.result)};fr.onerror=function(){rej(fr.error)};fr.readAsDataURL(r.data)});
    ftc.set(ref,du);fph.set(du,ref);return du;
  }catch(e){console.warn('[PCM] foto não carregada: '+ref,e);return ''}
}
// pra(): troca cada foto (dataURL) por referência, subindo antes ao Storage (copia, sem mexer na tela)
async function pra(v){
  if(typeof v==='string')return v.indexOf('data:image/')===0?await enviaFoto(v):v;
  if(Array.isArray(v)){var a=[];for(var i=0;i<v.length;i++)a.push(await pra(v[i]));return a}
  if(v&&typeof v==='object'){var o={};for(var k in v)if(Object.prototype.hasOwnProperty.call(v,k))o[k]=await pra(v[k]);return o}
  return v;
}
// des(): troca cada referência pela foto (dataURL) baixada do Storage
async function des(v){
  if(typeof v==='string')return v.indexOf(PFX)===0?await baixaFoto(v):v;
  if(Array.isArray(v)){var a=[];for(var i=0;i<v.length;i++)a.push(await des(v[i]));return a}
  if(v&&typeof v==='object'){var o={};for(var k in v)if(Object.prototype.hasOwnProperty.call(v,k))o[k]=await des(v[k]);return o}
  return v;
}

/* ---------- SINCRONIZAÇÃO ---------- */
function items(){var o={},add=function(t,ch,sig,mk){o[t+'|'+ch]={sig:sig,mk:mk}};
Object.keys(SPEC).forEach(function(n){var a=G(n),q=SPEC[n];if(!Array.isArray(a))return;a.forEach(function(it,i){if(it==null)return;var id=idOf(it);add(q.t,id,JSON.stringify([i,it]),function(){var r=q.c(it);r.chave=id;r.ordem=i;r.dados=it;return r})})});
Object.keys(OBJT).forEach(function(n){var b=G(n);if(!b||typeof b!='object')return;Object.keys(b).forEach(function(k){var t=OBJT[n],ch=t=='configuracoes'?n+'.'+k:k,v=b[k]===undefined?null:b[k];add(t,ch,JSON.stringify(v),function(){return{chave:ch,dados:{v:v}}})})});
add('configuracoes','META.seq',JSON.stringify(window.seq),function(){return{chave:'META.seq',dados:{v:window.seq}}});
add('configuracoes','META.pcseq',JSON.stringify(window.PCSEQ||0),function(){return{chave:'META.pcseq',dados:{v:window.PCSEQ||0}}});
if(window.stk){try{stk().forEach(function(s,i){var c=String(s[1]);add('estoque',c,JSON.stringify(s),function(){return{chave:c,ordem:i,codigo:c,nome:S(s[0]),equipamentos:S(s[2]),quantidade:N(s[3]),minimo:N(s[4]),dados:s}})})}catch(e){}}
return o}
// sigs(): assinatura atual de cada item (o que já está salvo na nuvem)
function sigs(){var c=items(),o={};Object.keys(c).forEach(function(k){o[k]=c[k].sig});return o}

async function save(){if(!ready||saving)return;var cur=items(),ks=[],del=[],up={};
Object.keys(cur).forEach(function(k){if(last[k]!==cur[k].sig)ks.push(k)});
Object.keys(last).forEach(function(k){if(!(k in cur))del.push(sp(k))});
if(!ks.length&&!del.length)return;saving=true;st('☁ Salvando…');
try{
  // Preventiva ou OS já excluída em outro aparelho não pode ser recriada por um aparelho desatualizado
  var tabs=['preventivas','ordens_servico'];
  for(var a=0;a<tabs.length;a++){var tb=tabs[a],ja=ks.filter(function(k){return k in last&&sp(k)[0]==tb}).map(function(k){return sp(k)[1]});
    for(var b=0;b<ja.length;b+=50){var lote=ja.slice(b,b+50),rs=await sb.from(tb).select('chave').in('chave',lote);if(rs.error)throw rs.error;
      var tem=rs.data.map(function(x){return x.chave});
      lote.forEach(function(ch){if(tem.indexOf(ch)<0){aplica(tb,{chave:ch},true);ks.splice(ks.indexOf(tb+'|'+ch),1);agendaRd()}})}}
  for(var q=0;q<ks.length;q++){var p=sp(ks[q]);(up[p[0]]=up[p[0]]||[]).push(await pra(cur[ks[q]].mk()))}
  for(var t in up){for(var i=0;i<up[t].length;i+=50){var r=await sb.from(t).upsert(up[t].slice(i,i+50),{onConflict:'chave'});if(r.error){if(t=='notificacoes'){console.warn('[PCM] notificações não salvas: rode supabase-notificacoes.sql',r.error);break}throw r.error}}}
  for(var j=0;j<del.length;j++){var r2=await sb.from(del[j][0]).delete().eq('chave',del[j][1]);if(r2.error)throw r2.error}
  ks.forEach(function(k){last[k]=cur[k].sig});del.forEach(function(d){delete last[d[0]+'|'+d[1]]});st('☁ Sincronizado')
}catch(e){console.error('[PCM] erro ao salvar',e);st('⚠ '+(e&&(e.message||e.hint)||'Sem conexão'),'#a33')}
finally{saving=false}}

function objSet(n,k,v,t,ch,del){var b=G(n),key=t+'|'+ch;if(!b)return;if(del){delete b[k];delete last[key];return}if(JSON.stringify(b[k])!==JSON.stringify(v))b[k]=v;last[key]=JSON.stringify(v===undefined?null:v)}
function aplica(t,r,del){if(t=='estoque')return;
if(t=='configuracoes'){var i=r.chave.indexOf('.'),c=r.chave.slice(0,i),k=r.chave.slice(i+1);if(c=='META'){if(!del&&k=='seq'){window.seq=Math.max(+window.seq||1,+r.dados.v||1);last[t+'|'+r.chave]=JSON.stringify(+r.dados.v||1)}if(!del&&k=='pcseq'){window.PCSEQ=Math.max(+window.PCSEQ||0,+r.dados.v||0);last[t+'|'+r.chave]=JSON.stringify(window.PCSEQ)}return}return objSet(c,k,del?undefined:r.dados.v,t,r.chave,del)}
var on=Object.keys(OBJT).filter(function(n){return OBJT[n]==t})[0];if(on){var vv=del?undefined:r.dados.v;if(!del&&on=='LOCP'&&vv&&LOCP[r.chave]&&typeof LOCP[r.chave].foto=='string'&&LOCP[r.chave].foto.indexOf('data:image/')==0){vv=Object.assign({},vv,{foto:LOCP[r.chave].foto})}return objSet(on,r.chave,vv,t,r.chave,del)};
var n=BYT[t];if(!n)return;var a=G(n),idx=-1,key=t+'|'+r.chave;a.forEach(function(it,j){if(it!=null&&IDS.get(it)===r.chave)idx=j});
if(del){if(idx>-1)a.splice(idx,1);delete last[key];return}
var it=r.dados;if(idx>-1){if(JSON.stringify(a[idx])!==JSON.stringify(it)){a[idx]=it;IDS.set(it,r.chave)}last[key]=JSON.stringify([idx,a[idx]])}else{if(key in last)return;var pos=Math.min(Math.max(+r.ordem||0,0),a.length);a.splice(pos,0,it);IDS.set(it,r.chave);last[key]=JSON.stringify([pos,it])}}
function redesenha(){var t=((document.activeElement||{}).tagName||'');if(/INPUT|TEXTAREA|SELECT/.test(t)||document.getElementById('sgov')){rd=setTimeout(redesenha,3000);return}rd=null;window.draw(1)}
function agendaRd(){if(!rd)rd=setTimeout(redesenha,400)}

async function baixaTab(t){var all=[],from=0;for(;;){var r=await sb.from(t).select('chave,ordem,dados').range(from,from+999);if(r.error)throw r.error;all=all.concat(r.data);if(r.data.length<1000)break;from+=1000}await Promise.all(all.map(async function(x){x.dados=await des(x.dados)}));return all}
async function carrega(){var dados={},total=0;
// busca todas as tabelas ao mesmo tempo (antes eram uma por vez)
var res=await Promise.all(TABS.map(function(t){return baixaTab(t).catch(function(e){if(t=='notificacoes'){console.warn('[PCM] tabela de notificações ausente: rode supabase-notificacoes.sql',e);return []}throw e})}));TABS.forEach(function(t,i){dados[t]=res[i];total+=res[i].length});
if(total){Object.keys(SPEC).forEach(function(n){var a=G(n);a.length=0;dados[SPEC[n].t].sort(function(x,y){return x.ordem-y.ordem}).forEach(function(r){a.push(r.dados);IDS.set(r.dados,r.chave)})});
TABS.forEach(function(t){if(!BYT[t])dados[t].forEach(function(r){aplica(t,r,false)})});
if(!G('US').length)G('US').push(['Dev','Dev',0]);last=sigs();Object.keys(last).forEach(function(k){if(k.indexOf('estoque|')==0)delete last[k]});
// Migração: itens que ainda têm foto em base64 no banco são reenviados, e a foto vai para o Storage
Object.keys(last).forEach(function(k){if(last[k].indexOf('data:image/')>-1)delete last[k]})}
else{last={};if(!G('US').length)G('US').push(['Dev','Dev',0])}
if(total&&window.pcmLimpaOrfas)window.pcmLimpaOrfas();if(window.movSnap)window.MS=window.movSnap();ready=true;window.PCM_CLOUD_PENDING=false;pend.splice(0).forEach(function(e){aplica(e[0],e[1],e[2])});window.draw(1);save()}

function tempoReal(){var ch=sb.channel('pcm');TABS.forEach(function(t){ch=ch.on('postgres_changes',{event:'*',schema:'public',table:t},async function(p){try{var d=p.eventType=='DELETE',r=d?p.old:p.new;if(!r||r.chave===undefined)return;if(!d)r.dados=await des(r.dados);if(!ready){pend.push([t,r,d]);return}aplica(t,r,d);agendaRd()}catch(e){console.error('[PCM] erro na atualização em tempo real',e)}})});ch.subscribe()}
async function inicia(){try{st('☁ Carregando…');tempoReal();await carrega();setInterval(save,5000);setInterval(atualizaAvisos,30000);setInterval(conferirExclusoes,10000);document.addEventListener('visibilitychange',function(){if(!document.hidden){conferirExclusoes();atualizaAvisos();if(window.pcmAtualizar&&typeof role!='undefined'&&role=='tecnico')window.pcmAtualizar()}});var d0=window.draw;window.draw=function(){var r=d0.apply(this,arguments);if(!tmr)tmr=setTimeout(function(){tmr=null;save()},700);return r};st('☁ Sincronizado')}catch(e){console.error('[PCM] erro ao carregar',e);window.PCM_CLOUD_PENDING=false;st('⚠ Não foi possível carregar da nuvem','#a33');alert('Não foi possível carregar os dados da nuvem: '+(e&&(e.message||e.details)||e)+'\n\nConfira a internet, se o script supabase-schema.sql foi rodado e se a chave em config.js é a publishable/anon do projeto.')}}

// atualizaAvisos: busca na nuvem as notificações novas (sem depender do tempo real).
async function atualizaAvisos(){if(!ready||saving)return;try{var rows=await baixaTab('notificacoes');rows.sort(function(x,y){return x.ordem-y.ordem});
if(JSON.stringify(NT)===JSON.stringify(rows.map(function(r){return r.dados})))return;
NT.length=0;rows.forEach(function(r){NT.push(r.dados);IDS.set(r.dados,r.chave);last['notificacoes|'+r.chave]=JSON.stringify([NT.length-1,r.dados])});
if(window.draw)window.draw(1)}catch(e){console.warn('[PCM] não foi possível atualizar avisos',e)}}
// conferirExclusoes: tira da tela as preventivas e OS que já não existem na nuvem.
async function conferirExclusoes(){if(!ready||saving)return;try{var tabs=['preventivas','ordens_servico'],mudou=false;
for(var a=0;a<tabs.length;a++){var tb=tabs[a],antes=Object.keys(last).filter(function(k){return sp(k)[0]==tb}),rows=[],from=0;
for(;;){var r=await sb.from(tb).select('chave').range(from,from+999);if(r.error)throw r.error;rows=rows.concat(r.data);if(r.data.length<1000)break;from+=1000}
var tem=new Set(rows.map(function(x){return x.chave}));
antes.forEach(function(k){var ch=sp(k)[1];if(k in last&&!tem.has(ch)){aplica(tb,{chave:ch},true);mudou=true}})}
if(mudou)agendaRd()}catch(e){console.warn('[PCM] não foi possível conferir exclusões',e)}}
// pcmAtualizar: botão ⟳ — salva o que está pendente e recarrega tudo da nuvem.
window.pcmAtualizar=async function(){if(!ready)return;try{st('☁ Atualizando…');await save();await carrega();st('☁ Atualizado')}catch(e){console.error('[PCM] erro ao atualizar',e);st('⚠ Não foi possível atualizar','#a33')}};
function arranca(){sb=window.supabase.createClient(C.url,C.key,{auth:{persistSession:false}});inicia()}
window.PCM_CLOUD_PENDING=true;var s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js';s.onload=arranca;s.onerror=function(){alert('Sem internet: não foi possível carregar a conexão com a nuvem.')};document.head.appendChild(s);
})();