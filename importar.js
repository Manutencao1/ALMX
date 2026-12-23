/* ---------- IMPORTAR PEÇAS DE PLANILHA (Excel .xlsx ou .csv) ----------
   Como funciona:
   1) A pessoa escolhe o arquivo da planilha.
   2) O app lê a primeira linha como títulos das colunas e mostra uma prévia.
   3) A pessoa escolhe QUAL coluna da planilha vai para cada campo do app
      (nome da peça, especificação, estoque, mínimo, rua, nível, caixa, equipamento).
   4) O app mostra quantas peças serão criadas e a pessoa confirma.
   Nada é salvo antes de confirmar. */
(function(){
var XLS='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
var IMP={},xlPronto=false;
window.IMP=IMP;

// ipeCampos: campos do app que podem receber uma coluna da planilha.
function campos(){
  return [
    ['nm','Nome da peça','obrigatório'],
    ['spec','Especificação','ex.: M5 X 25'],
    ['q','Estoque inicial','quantidade'],
    ['m','Estoque mínimo','quantidade'],
    ['eq','Equipamento','código do equipamento'],
    ['rua','Rua','ex.: A'],
    ['nivel','Nível','ex.: 2'],
    ['caixa','Caixa','ex.: 5']
  ];
}

// ipeCarregaXls: baixa a biblioteca que lê o Excel, só quando alguém importa (fica mais leve).
function carregaXls(cb){
  if(window.XLSX){cb();return}
  var s=document.createElement('script');s.src=XLS;
  s.onload=function(){cb()};
  s.onerror=function(){toast('Sem internet: não foi possível carregar o leitor de planilha.');ipeFechar()};
  document.head.appendChild(s);
}

// ipeAbrir: monta a janela de importação.
IMP.abrir=function(){
  IMP.pend=null;IMP.f=null;IMP.sheet='';IMP.linhas=[];IMP.titulos=[];IMP.mapa={};IMP.wb=null;IMP.abas=[];
  var velho=document.getElementById('impbox');if(velho)velho.remove();
  document.body.appendChild(montar());
  IMP.pintar();
};

function montar(){
  var d=document.createElement('div');
  d.id='impbox';
  d.setAttribute('role','dialog');
  d.setAttribute('aria-modal','true');
  d.setAttribute('aria-label','Importar peças de planilha');
  d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px';
  d.innerHTML='<div class="card" id="impcard" style="max-width:640px;width:100%;max-height:88vh;overflow:auto;display:grid;gap:12px;margin:0"></div>';
  d.addEventListener('click',function(ev){if(ev.target===d)ipeFechar()});
  return d;
}

function card(){var c=document.getElementById('impcard');return c}
IMP.pintar=function(){var c=card();if(!c)return;
  if(!IMP.linhas.length){c.innerHTML=passo1();return}
  c.innerHTML=passo2();
};
window.ipePintar=IMP.pintar;

// passo1: escolha do arquivo.
function passo1(){
  return '<b style="font-size:17px">Importar peças de planilha</b>'+
  '<p style="margin:0;color:var(--mute);font-size:14px">Escolha o arquivo do Excel (.xlsx) ou um arquivo .csv. A primeira linha da planilha deve ter os títulos das colunas.</p>'+
  '<label class="btn ghost" style="cursor:pointer;margin:0;text-align:center">📄 Escolher planilha<input type="file" id="impfile" accept=".xlsx,.xls,.csv,text/csv" hidden></label>'+
  '<p style="margin:0;display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" id="impx" style="margin:0">Cancelar</button></p>';
}

// passo2: escolha das colunas e prévia.
function passo2(){
  var t=IMP.titulos,n=IMP.linhas.length,ops=function(v,cur){return '<option value=""></option>'+t.map(function(x,i){return '<option value="'+i+'"'+(i==cur?' selected':'')+'>'+esc(x||('Coluna '+(i+1)))+'</option>'}).join('')};
  var lin='';
  for(var i=0;i<campos().length;i++){var c=campos()[i],k=c[0];
    lin+='<label style="display:grid;gap:4px">'+
      '<span style="font-size:13px;color:var(--mute)">'+esc(c[1])+(c[2]?' · '+esc(c[2]):'')+'</span>'+
      '<select class="inp" data-imp="'+k+'" id="imp_'+k+'">'+ops(k,IMP.mapa[k])+'</select></label>';
  }
  var cab=t.map(function(x,i){return '<th>'+esc(x||('Coluna '+(i+1)))+'</th>'}).join('');
  var corp='';
  IMP.linhas.slice(0,5).forEach(function(r){corp+='<tr>'+t.map(function(x,i){return '<td>'+esc(r[i]==null?'':r[i])+'</td>'}).join('')+'</tr>'});
  var av=ipePrev();
  var abas=(IMP.abas||[]).length;
  var selAba='';
  if(abas>1){
    selAba='<label style="display:grid;gap:4px;max-width:320px">'+
      '<span style="font-size:13px;color:var(--mute)">Aba da planilha ('+abas+' abas encontradas)</span>'+
      '<select class="inp" id="imp_aba">'+(IMP.abas||[]).map(function(x){return '<option value="'+ea(x)+'"'+(x==IMP.sheet?' selected':'')+'>'+esc(x)+'</option>'}).join('')+'</select></label>';
  }else if(abas==1){
    selAba='<p style="margin:0;color:var(--mute);font-size:13px">Aba: <b>'+esc(IMP.sheet||'')+'</b></p>';
  }
  return '<b style="font-size:17px">Qual coluna vai para cada campo?</b>'+
  selAba+
  '<p style="margin:0;color:var(--mute);font-size:13px">Achei <b>'+n+'</b> linha'+(n==1?'':'s')+' na aba <b>'+esc(IMP.sheet||'')+'</b>. Escolha abaixo de qual coluna vem cada informação. Deixe em branco as que não quiser importar.</p>'+
  '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px">'+lin+'</div>'+
  '<details class="card" style="margin:0"><summary style="cursor:pointer;font-weight:700;color:var(--ink)">Ver primeiras linhas da planilha</summary><div class="tw" style="margin-top:8px"><table><tr>'+cab+'</tr>'+corp+'</table></div></details>'+
  '<div id="imp_aviso" style="border-left:4px solid var(--amber);padding:8px 12px;background:color-mix(in srgb,var(--amber) 12%,transparent);border-radius:8px;font-size:14px">'+av+'</div>'+
  '<p style="margin:0;display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="impok"'+(ipeQtd()?'':' disabled')+' style="margin:0'+(ipeQtd()?'':';opacity:.5')+'">Importar '+ipeQtd()+' peça'+(ipeQtd()==1?'':'s')+'</button><button class="btn ghost" id="imptroca" style="margin:0">Trocar arquivo</button><button class="btn ghost" id="impx" style="margin:0">Cancelar</button></p>';
}

// ipeAtualiza: depois de escolher uma coluna, atualiza só o aviso e o botão
// (sem redesenhar a janela toda, para não perder o que já foi escolhido).
function ipeAtualiza(){
  var a=document.getElementById('imp_aviso');if(a)a.innerHTML=ipePrev();
  var b=document.getElementById('impok');
  if(b){var n=ipeQtd();b.textContent='Importar '+n+' peça'+(n==1?'':'s');b.disabled=!n;b.style.opacity=n?1:.5}
}
// ipePrev: texto de pré-visualização e conferência das linhas que serão criadas.
function ipePrev(){
  if(IMP.mapa.nm===undefined||IMP.mapa.nm==='')return 'Escolha a coluna do <b>nome da peça</b> para continuar.';
  var L=ipeLinhas(),ok=0,comp=0,sem=0;
  L.forEach(function(r){if(!r.nm)sem++;else{ok++;if(r.comp)comp++}});
  var s='Serão criadas <b>'+ok+'</b> peça'+(ok==1?'':'s')+'.';
  if(comp)s+=' '+comp+' já existe'+(comp==1?'':'m')+' no estoque (vão entrar como peça nova, com chave própria).';
  if(sem)s+=' <b style="color:var(--red)">'+sem+' linha'+(sem==1?'':'s')+' sem nome</b> será'+(sem==1?'':'ão')+' ignorada'+(sem==1?'':'s')+'.';
  return s;
}
function ipeQtd(){var n=0;ipeLinhas().forEach(function(r){if(r.nm)n++});return n}

// ipeLinhas: transforma a planilha nas peças que serão criadas, usando o mapa de colunas.
function ipeLinhas(){
  var M=IMP.mapa,out=[];
  IMP.linhas.forEach(function(r){
    var g=function(k){return M[k]===undefined||M[k]===''?'':String(r[M[k]]==null?'':r[M[k]]).trim()};
    var o={nm:g('nm'),spec:g('spec'),q:g('q'),m:g('m'),eq:g('eq'),rua:g('rua'),nivel:g('nivel'),caixa:g('caixa')};
    o.comp=!!o.nm&&ipeExiste(o.nm,o.spec);
    out.push(o);
  });
  return out;
}
// ipeExiste: vê se já existe uma peça com esse nome e especificação no estoque.
function ipeExiste(nm,spec){var a=String(nm).toLowerCase(),b=String(spec||'').toLowerCase();
  return stk().some(function(s){return String(s[0]).toLowerCase()==a&&String((locP(s[1])||{}).spec||'').toLowerCase()==b})}

// ipeLer: lê o arquivo escolhido (.xlsx, .xls ou .csv).
function ipeLer(f){
  var rd=new FileReader();
  var csv=/\.csv$/i.test(f.name||'');
  rd.onerror=function(){toast('Não foi possível ler o arquivo.')};
  rd.onload=function(){
    try{
      var wb;
      if(csv){
        // CSV é texto: tenta UTF-8 e, se vier com acento quebrado, usa Latin-1.
        var txt=new TextDecoder('utf-8').decode(new Uint8Array(rd.result));
        if(txt.indexOf('\uFFFD')>-1)txt=new TextDecoder('latin1').decode(new Uint8Array(rd.result));
        wb=XLSX.read(txt,{type:'string',raw:false,FS:txt.indexOf(';')>-1&&txt.indexOf(',')<0?';':','});
      }else{
        wb=XLSX.read(new Uint8Array(rd.result),{type:'array'});
      }
      ipeUsa(wb);
    }catch(e){console.error('[PCM] erro ao ler planilha',e);toast('Não consegui ler esta planilha. Salve como .xlsx ou .csv e tente de novo.')}
  };
  rd.readAsArrayBuffer(f);
}
// ipeUsa: guarda o arquivo lido e abre a primeira aba que tiver dados.
function ipeUsa(wb){
  var abas=(wb&&wb.SheetNames)||[];
  if(!abas.length){toast('A planilha está vazia.');return}
  IMP.wb=wb;IMP.abas=abas;
  // começa pela primeira aba que tenha dados; se nenhuma tiver, avisa.
  for(var i=0;i<abas.length;i++){
    if(ipeAba(abas[i],1))return;
  }
  toast('A planilha não tem dados abaixo dos títulos.');
  IMP.sheet='';IMP.titulos=[];IMP.linhas=[];IMP.mapa={};IMP.pintar();
}
// ipeTrocaAba: reage à escolha de outra aba no seletor.
// Mostra o efeito de "carregando" e só depois lê a aba, para a tela não parecer travada.
function ipeTrocaAba(sel){
  var nome=sel.value;
  if(!nome||nome===IMP.sheet&&IMP.linhas.length)return;
  if(IMP.trocando)return;IMP.trocando=1;
  ipeCarregando(sel,true);
  // 60 ms é o tempo de o navegador pintar o efeito antes de começar o trabalho pesado.
  setTimeout(function(){
    try{
      IMP.mapa={};
      if(!ipeAba(nome)){
        // aba sem dados: volta o seletor para a aba que continua valendo
        var s=document.getElementById('imp_aba');
        if(s&&IMP.sheet)s.value=IMP.sheet;
      }
    }catch(e){console.error('[PCM] erro ao trocar de aba',e);toast('Não consegui abrir esta aba.')}
    ipeCarregando(sel,false);
    IMP.trocando=0;
  },60);
}
// ipeCarregando: efeito de carregando dados sobre a janela de importação.
// on=true cobre a janela com um aviso girando e trava os cliques.
function ipeCarregando(sel,on){
  var c=card();if(!c)return;
  if(sel)sel.disabled=!!on;
  var v=document.getElementById('imp_ovelha'); // camada por cima da janela
  if(on){
    if(v)return;
    var st=document.getElementById('imp_style');
    if(!st){st=document.createElement('style');st.id='imp_style';
      st.textContent='@keyframes impGira{to{transform:rotate(360deg)}}'+
        '@keyframes impBarra{0%{margin-left:-42%}100%{margin-left:100%}}'+
        '.impSpin{width:34px;height:34px;border-radius:50%;border:4px solid var(--line,#e2e8f0);border-top-color:var(--pri,#2563eb);animation:impGira .8s linear infinite}'+
        '.impBarraW{width:170px;height:5px;border-radius:99px;background:var(--line,#e2e8f0);overflow:hidden}'+
        '.impBarra{width:42%;height:100%;border-radius:99px;background:var(--pri,#2563eb);animation:impBarra 1.1s ease-in-out infinite}';
      document.head.appendChild(st);
    }
    v=document.createElement('div');
    v.id='imp_ovelha';
    v.setAttribute('role','status');
    v.setAttribute('aria-live','polite');
    v.style.cssText='position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:rgba(15,23,42,.45);padding:16px';
    v.innerHTML='<div class="card" style="margin:0;padding:20px 24px;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center;max-width:300px">'+
      '<div class="impSpin" aria-hidden="true"></div>'+
      '<div style="font-weight:700;color:var(--ink);font-size:15px">Carregando dados…</div>'+
      '<div class="impBarraW" aria-hidden="true"><div class="impBarra"></div></div>'+
      '<div style="font-size:13px;color:var(--mute)">Lendo a aba e conferindo as colunas</div></div>';
    var cx=document.getElementById('impbox')||c;
    cx.appendChild(v);
  }else if(v){v.remove()}
}
// ipeLerAba: lê uma aba e devolve os títulos e as linhas (sem mexer na tela).
// Devolve null quando a aba está vazia ou não tem dados abaixo dos títulos.
function ipeLerAba(nome){
  if(!IMP.wb||!IMP.wb.Sheets||IMP.wb.Sheets[nome]==null)return null;
  var a=[];
  try{a=XLSX.utils.sheet_to_json(IMP.wb.Sheets[nome],{header:1,defval:'',raw:false,blankrows:false})}catch(e){return null}
  if(!a.length)return null;
  var linhas=a.slice(1).filter(function(r){return r.some(function(x){return String(x||'').trim()})});
  if(!linhas.length)return null;
  return {titulos:a[0].map(function(x){return String(x||'').trim()}),linhas:linhas};
}
// ipeAba: troca a aba em uso e redesenha a janela.
// silencioso=1 não mostra aviso quando a aba está vazia (usado ao procurar a primeira com dados).
function ipeAba(nome,silencioso){
  var d=ipeLerAba(nome);
  if(!d){
    if(!silencioso){toast('Esta aba não tem dados abaixo dos títulos. Escolha outra aba.');IMP.pintar()}
    return false;
  }
  IMP.sheet=nome;
  IMP.titulos=d.titulos;
  IMP.linhas=d.linhas;
  IMP.mapa=ipeSugere();
  IMP.pintar();
  return true;
}

// ipeSugere: adivinha a coluna certa pelo título (a pessoa pode trocar depois).
function ipeSugere(){
  var M={},T=IMP.titulos.map(function(x){return estNorm(x)});
  var regras={
    nm:['nome','peca','produto','descricao','item'],
    spec:['especificacao','espec','medida','tamanho','codigo','referencia'],
    q:['estoque','quantidade','qtd','saldo','qnt'],
    m:['minimo','min','estoqueMinimo'],
    eq:['equipamento','equip','maquina','tag'],
    rua:['rua','ruas'],
    nivel:['nivel','nivelRua','nvl','nv'],
    caixa:['caixa','caixote','box','cx']
  };
  Object.keys(regras).forEach(function(k){
    for(var i=0;i<regras[k].length;i++){var p=estNorm(regras[k][i]),j=T.indexOf(p);if(j>-1&&M[k]===undefined){M[k]=j;return}}
  });
  return M;
}

// ipeConfirmar: cria as peças escolhidas.
IMP.confirmar=function(){
  var L=ipeLinhas(),criadas=0,ign=0;
  if(IMP.mapa.nm===undefined||IMP.mapa.nm===''){toast('Escolha a coluna do nome da peça.');return}
  L.forEach(function(r){
    if(!r.nm){ign++;return}
    var cd=novaChave(),q=Math.max(0,Math.floor(+String(r.q).replace(',','.')||0)),m=Math.max(0,Math.floor(+String(r.m).replace(',','.')||0));
    var pc=[r.nm,cd,q,m];
    var e=r.eq?EQ.filter(function(x){return String(x.id).toLowerCase()==r.eq.toLowerCase()})[0]:null;
    if(e)e.parts.push(pc);else PN.push(pc);
    LOCP[cd]=LOCP[cd]||{};
    if(r.spec)LOCP[cd].spec=r.spec;
    if(r.rua||r.nivel||r.caixa){LOCP[cd].rua=r.rua;LOCP[cd].nivel=r.nivel;LOCP[cd].caixa=r.caixa}
    criadas++;
  });
  ipeFechar();draw(1);
  toast('✓ '+criadas+' peça'+(criadas==1?'':'s')+' importada'+(criadas==1?'':'s')+(ign?' · '+ign+' linha(s) sem nome ignorada(s)':'')+'.');
};

// ipeFechar: fecha a janela de importação.
window.ipeFechar=ipeFechar;
function ipeFechar(){var d=document.getElementById('impbox');if(d)d.remove();IMP.linhas=[];IMP.titulos=[];IMP.mapa={};IMP.wb=null;IMP.abas=[]}

// Eventos da janela de importação.
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.id=='impfile'){var f=t.files&&t.files[0];if(!f)return;carregaXls(function(){ipeLer(f)});return}
  if(t.id=='imp_aba'){ipeTrocaAba(t);return}
  if(t.dataset&&t.dataset.imp!==undefined){IMP.mapa[t.dataset.imp]=t.value===''?'':+t.value;ipeAtualiza();return}
},true);

document.addEventListener('click',function(e){
  var b=e.target.closest?e.target.closest('button'):null;if(!b)return;
  if(b.id=='impok'){IMP.confirmar();return}
  if(b.id=='impx'){ipeFechar();return}
  if(b.id=='imptroca'){IMP.linhas=[];IMP.titulos=[];IMP.mapa={};IMP.wb=null;IMP.abas=[];IMP.sheet='';IMP.pintar();return}
});

// Estilo do botão de importar (usado na tela de Estoque).
window.IPE_BTN='<button class="btn ghost" id="impnew" style="margin:0 0 0 8px">📄 Importar planilha</button>';
})();
