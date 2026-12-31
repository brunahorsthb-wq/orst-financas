// Monta a pasta "site" do endereço próprio (orst-financas.web.app).
// Usa o financas.html e a pasta publicar/base (cópia própria, separada do Hub em 31/12/2026). Não altera nenhum dos dois.
// Uso: node publicar/montar.js   → depois publicar com o firebase-tools (ver CONTEXTO.md).
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..'), HUB = path.join(__dirname, 'base'), SITE = path.join(RAIZ, 'site');
const VERSAO = 'orst-financas-v7'; // sobe 1 a cada publicação

// Troca obrigatória: se o texto não existir mais, para tudo em vez de publicar errado
function troca(txt, de, para, nome) {
  const novo = txt.replace(de, () => para);
  if (novo === txt) throw new Error('Não encontrei: ' + nome);
  return novo;
}
function tirarEntre(txt, ini, fim, nome) {
  const a = txt.indexOf(ini), b = txt.indexOf(fim, a);
  if (a < 0 || b < 0) throw new Error('Não encontrei: ' + nome);
  return txt.slice(0, a) + txt.slice(b);
}
// Menus: sai o que é de outro app
function menus(t) {
  t = troca(t, /<button class="mob-nav-btn[^"]*" id="mn-hub"[\s\S]*?<\/button>/, '', 'menu Hub');
  t = troca(t, /<button class="mob-nav-btn" onclick="location\.href='implantacao\.html'">[\s\S]*?<\/button>/, '', 'menu Implantação');
  t = troca(t, /<button class="mob-nav-btn" id="mn-planner"[\s\S]*?<\/button>/, '', 'menu Planner');
  t = troca(t, /<button class="tb-btn" onclick="location\.href='implantacao\.html'">[\s\S]*?<\/button>/, '', 'topo Implantação');
  t = troca(t, /<button class="tb-btn" id="nav-usab"[\s\S]*?<\/button>/, '', 'topo Usabilidade');
  t = troca(t, /<button class="tb-btn" id="nav-planner"[\s\S]*?<\/button>/, '', 'topo Planner');
  t = troca(t, `<span class="tb-brand" onclick="goSis('hub')">ORST <em>Hub</em></span>`, `<span class="tb-brand" onclick="goSis('financas')">ORST <em>Finanças</em></span>`, 'marca');
  return t.replace(/goSis\('hub'\)/g, "goSis('financas')").replace(/content="ORST Hub"/g, 'content="ORST Finanças"').replace(/Hub Premium/g, 'Finanças Premium');
}
// Menu de baixo do celular: igual na entrada e no Finanças
const svg = d => `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const NAV = (ativo) => `<nav class="mob-nav" id="mob-nav" aria-label="Menu">
  <button class="mob-nav-btn${ativo ? ' active' : ''}" data-nav="f-dash" onclick="goFPid('f-dash')">${svg('<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>')}Início</button>
  <button class="mob-nav-btn" data-nav="f-lanc" onclick="goFPid('f-lanc')">${svg('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>')}Lista</button>
  <button class="mob-nav-btn mais" onclick="FIN.novo()" aria-label="Novo lançamento"><i>${svg('<path d="M12 5v14M5 12h14"/>')}</i></button>
  <button class="mob-nav-btn" data-nav="f-apagar" onclick="goFPid('f-apagar')">${svg('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 2v5M16 2v5"/>')}A pagar</button>
  <button class="mob-nav-btn" onclick="FIN.menu()">${svg('<path d="M3 6h18M3 12h18M3 18h18"/>')}Menu</button>
</nav>
`;
const trocarNav = (t, ativo) => { t = tirarEntre(t, '<div class="mob-nav" id="mob-nav">', '<div class="topbar">', 'menu de baixo'); return troca(t, '<div class="topbar">', NAV(ativo) + '  <div class="topbar">', 'topo'); };
const BASE_TAG = '<script src="orst-base.js"></script>';
const comExtras = t => troca(troca(t, BASE_TAG, BASE_TAG + '\n<script src="proprio-base.js"></script>\n<script src="proprio-visual.js"></script>', 'base'), '<link rel="stylesheet" href="orst-base.css">', '<link rel="stylesheet" href="orst-base.css">\n<link rel="stylesheet" href="proprio.css">', 'visual');
// Sem desenhinhos: botões viram palavra e os enfeites saem
const semEmoji = t => t.replace(/>✎</g, '>Editar<').replace(/>🔗</gu, '>Ligar<').replace(/'⚙'/g, "'Ajustar saldo'").replace(/✓ já/g, 'já').replace(/(btn-d[^>]*>)x<\/button>/g, '$1Excluir</button>').replace(/(?:&#128179;|[\u{1F300}-\u{1FAFF}✅⚠☁])\uFE0F? ?/gu, '');
// Logo do Finanças no lugar da imagem da ORST Tecnologia
const FONTES = 'family=Cormorant+Garamond:wght@500;600;700&family=DM+Sans:wght@400;500;600;700&family=Montserrat:wght@700&display=swap';
const marca = t => troca(troca(t, /family=Cormorant\+Garamond[^"]*/, FONTES, 'fontes'), /<img class="tb-logo" src="data:[^"]*"/, '<img class="tb-logo" src="espiral.png" alt=""', 'logo do topo');
const ler = (d, f) => fs.readFileSync(path.join(d, f), 'utf8').replace(/\r\n/g, '\n');
const gravar = (f, t) => fs.writeFileSync(path.join(SITE, f), t);

fs.rmSync(SITE, { recursive: true, force: true }); fs.mkdirSync(SITE);
const COMUNS = ['orst-base.css', 'orst-base.js', 'orst-firebase.js', 'orst-teste.js', 'orst-telemetria.js', 'orst-avisos.js', 'orst-instalar.js', 'icon-192-teste.png', 'icon-512-teste.png'];
// O login só responde depois que a página inteira carregou. Sem isso, internet lenta abria a tela pela metade
const baseJs = () => troca(ler(HUB, 'orst-base.js'), 'auth.onAuthStateChanged(function(user) {', "(function (f) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { auth.onAuthStateChanged(f); }); else auth.onAuthStateChanged(f); })(function(user) {", 'espera da página');
COMUNS.forEach(f => fs.copyFileSync(path.join(HUB, f), path.join(SITE, f)));
gravar('orst-base.js', baseJs());
// Ícone próprio, com "FINANÇAS" escrito
['icon-192.png', 'icon-512.png'].forEach(f => fs.copyFileSync(path.join(__dirname, 'icones', f), path.join(SITE, f)));

fs.readdirSync(path.join(__dirname, 'extras')).forEach(f => fs.copyFileSync(path.join(__dirname, 'extras', f), path.join(SITE, f)));

// Backup: só vale o que veio da nuvem. Sem isso, uma cópia feita sem internet poderia sair incompleta.
let bk = ler(HUB, 'orst-backup.js');
bk = bk.replace(/\.get\(\)/g, ".get({ source: 'server' })");
bk = troca(bk, "return Object.assign({ id: d.id }, limpo(d.data())); });\n      }).catch(function () {});", "return Object.assign({ id: d.id }, limpo(d.data())); });\n      });", 'erro no backup baixado');
bk = troca(bk, "out[c][d.id] = d.data(); }); } }).catch(function () {});", "out[c][d.id] = d.data(); }); } });", 'erro na cópia da nuvem');
bk = troca(bk, "'metas-vida', 'orcamento']", "'metas-vida', 'orcamento', 'cartoes']", 'dia de fechamento no backup');
// Lembrete do Google Drive: só para a administradora, e acima do menu do celular
bk = troca(bk, "if (!(w.G && w.G.user)) return false;\n    var ult", "if (!(w.G && w.G.user) || w.G.role !== 'admin') return false;\n    var ult", 'lembrete');
bk = troca(bk, 'right:16px;bottom:16px;', 'right:16px;bottom:calc(100px + env(safe-area-inset-bottom,0px));', 'lugar do lembrete');
bk = semEmoji(bk.replace(/na sua conta no Hub/g, 'na sua conta'));
gravar('orst-backup.js', bk);

// Finanças: ganha a cópia automática semanal, que antes só rodava na tela inicial do Hub
const INSTALAR = `<script>window.ORST_INSTALAR={nome:'ORST Finanças',icone:'icon-192.png',cor:'#0d2d4f',fundo:'#f5f0e8',texto:'#1a1612',textoSuave:'#7a6f64',distanciaInferior:76}</script>\n<script src="orst-instalar.js" defer></script>\n`;
let fin = menus(ler(RAIZ, 'financas.html'));
fin = comExtras(trocarNav(fin, true));
fin = troca(fin, 'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js', 'chart.umd.js', 'gráficos');
const OLHO = `<button type="button" class="fin-olho" onclick="FIN.olho()">${svg('<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/><path class="risco" d="M4 20 20 4"/>')}</button>`;
fin = troca(fin, '<div id="fx-banner"></div>', '<div id="fin-prev"></div>\n              <div id="fin-vence"></div>\n              <div id="fx-banner"></div>', 'avisos do painel');
fin = troca(fin, '<select id="month-sel"', OLHO + '\n            <select id="month-sel"', 'olho');
const LEG = '<div class="lg"><span><i></i>Entradas</span><span><i></i>Saídas</span></div>';
fin = troca(fin, '<div style="height:180px"><canvas id="lineChart"></canvas></div>', LEG + '<div class="gr"><canvas id="lineChart" role="img" aria-label="Entradas e saídas de cada mês"></canvas></div>', 'gráfico de linha');
fin = troca(fin, '<div style="height:240px"><canvas id="anualChart"></canvas></div>', LEG + '<div class="gr"><canvas id="anualChart" role="img" aria-label="Entradas e saídas de cada mês"></canvas></div><details><summary>Ver em números</summary><div id="an-num"></div></details>', 'gráfico de barras');
fin = troca(fin, 'Entradas vs Saídas', 'Entradas e saídas', 'título das barras');
fin = troca(fin, /<div style="display:flex;align-items:center;gap:12px;">\s*<div style="height:140px;width:140px;flex-shrink:0"><canvas id="pieChart">/, '<div class="ro"><div><canvas id="pieChart" role="img" aria-label="Gastos por categoria">', 'rosca');
fin = troca(fin, '<div class="panel"><div class="ph"><div class="pt">🔍 Conferência do mês</div>', '<div id="fin-avalia"></div>\n              <div class="panel"><div class="ph"><div class="pt">🔍 Conferência do mês</div>', 'avaliação');
[['ent', 'ent'], ['sai', 'sai'], ['sal', 'ent-sai'], ['par', 'parcMes']].forEach(([id, v]) => { fin = troca(fin, `$('fd-${id}').textContent = fmt(${v});`, `$('fd-${id}').textContent = fmtCent(${v});`, 'centavos ' + id); });
// Conserto: Patrimônio vazio travava ao abrir, porque estas funções não devolviam a espera da leitura
fin = troca(fin, "  Promise.all([DB.getAll('ativos'), DB.getAll('passivos')])", "  return Promise.all([DB.getAll('ativos'), DB.getAll('passivos')])", 'patrimônio');
[['apagar', 'Apagar'], ['receber', 'Receber'], ['investimentos', 'Invest']].forEach(([c, n]) => { fin = troca(fin, `function load${n}(){\n  DB.getAll('${c}')`, `function load${n}(){\n  return DB.getAll('${c}')`, 'carregar ' + c); });
// Lançamentos: filtros de forma e banco, e a lista por forma de pagamento (proprio-lanc.js)
const SEL = (id, t) => `<select class="fsel" style="width:auto;font-size:12px;" id="${id}" aria-label="${t}"><option value="">${t}</option></select>\n                `;
fin = troca(fin, '<select class="fsel" style="width:auto;font-size:12px;" id="fl-tipo">', SEL('fl-forma', 'Todas as formas') + SEL('fl-banco', 'Todos os bancos') + '<select class="fsel" style="width:auto;font-size:12px;" id="fl-tipo">', 'filtros de lançamentos');
fin = troca(fin, /<div class="panel">\s*<div class="ph"><div class="pt">Transacoes<\/div><span id="lanc-cnt"[^>]*><\/span><\/div>\s*<div class="txl" id="lanc-list"><\/div>\s*<\/div>/,
  '<div id="lanc-res"></div>\n              <div class="lanc-topo"><span>Organizar por</span><div id="lanc-modo" role="group" aria-label="Organizar por">' + [['forma', 'Forma'], ['cat', 'Categoria'], ['sit', 'Situação'], ['valor', 'Valor'], ['data', 'Data']].map(([k, n]) => `<button type="button" data-modo="${k}">${n}</button>`).join('') + '</div><span id="lanc-cnt"></span><button type="button" class="link" onclick="LIGA.importar()">Importar extrato</button></div>\n              <div class="txl" id="lanc-list"></div>', 'lista de lançamentos');
// Data de hoje pelo relógio do Brasil: à noite o horário mundial já é amanhã
fin = fin.replace(/new Date\(\)\.toISOString\(\)\.slice\(0,10\)/g, 'hojeStr');
// Textos: acentos, datas no formato brasileiro e botões com palavra
[["Venc: '+(a.venc||'-')+'", "Vence em '+(a.venc?isoToDisplay(a.venc):'-')+'", 'data a pagar'], ["' - Venc: '+r.venc+diasVenc", "' · Vence em '+isoToDisplay(r.venc)+diasVenc", 'data a receber'], ["bD.textContent='x'", "bD.textContent='Excluir'", 'excluir conta'], ["'f-formas':'Por Forma de Pagamento'", "'f-formas':'Por forma de pagamento'", 'título forma'], ['Entrada e Saida', 'Entrada e saída', 'filtro forma'], ["bd.count+' lancamentos", "bd.count+(bd.count===1?' lançamento':' lançamentos')+'", 'contagem banco'], ["fd.count+' lanc.", "fd.count+(fd.count===1?' lançamento':' lançamentos')+'", 'contagem forma']].forEach(([a, b, n]) => { fin = troca(fin, a, b, n); });
fin = fin.replace(/>Padrao</g, '>Padrão<').replace(/'Padrao'/g, "'Padrão'").replace(/>Custom</g, '>Criada por você<').replace(/\/mes\b/g, '/mês').replace(/'Excluido\.'/g, "'Excluído.'");
fin = marca(semEmoji(fin));
const fimFin = fin.lastIndexOf('</body>');
fin = fin.slice(0, fimFin) + '<script src="proprio-lanc.js"></script>\n<script src="proprio-liga.js"></script>\n<script src="proprio-avalia.js"></script>\n<script src="proprio-transf.js"></script>\n<script src="proprio-fixos.js"></script>\n<script src="proprio-anual.js"></script>\n<script src="proprio.js"></script>\n<script src="proprio-tela.js"></script>\n<script src="orst-backup.js"></script>\n' + INSTALAR + fin.slice(fimFin);
// A tela "Lançar o mês" virou "Fixos do mês"
fin = fin.replace('Criados pelo “Lançar o mês”', 'Ligados a fixos e contas').replace('Fixos, parcelas e contas a pagar lançados pela tela Lançar o mês.', 'Fixos, parcelas e contas que viraram lançamento.').replace('>Lançar o mês</button>', '>Ver fixos</button>').split('Lançar o mês').join('Fixos do mês');
gravar('financas.html', fin);

// Entrada: login e perfil do Hub, sem a tela de cartões
let ini = menus(ler(HUB, 'index.html'));
ini = comExtras(trocarNav(ini, false));
ini = troca(ini, "'auth/invalid-credential':  'Email ou senha incorretos.',", "'auth/invalid-credential':  ERRADA,\n      'auth/invalid-login-credentials': ERRADA,\n      'auth/network-request-failed': 'Sem internet. Conecte e tente de novo.',\n      'auth/user-disabled': 'Esta conta está desativada.',", 'senha errada');
ini = troca(ini, 'var msgs = {', "var ERRADA = 'E-mail ou senha incorretos. Confira ou toque em \"Esqueci minha senha\".';\n    var msgs = {", 'mensagens');
ini = troca(ini, "'Email não encontrado.'", 'ERRADA', 'e-mail não encontrado');
ini = troca(ini, "'Senha incorreta.'", 'ERRADA', 'senha incorreta');
ini = tirarEntre(ini, '<!-- HUB -->', '<div class="sistema" id="sis-perfil">', 'tela inicial do Hub');
ini = troca(ini, '<title>ORST Hub</title>', '<title>ORST Finanças</title>', 'título');
ini = troca(ini, 'Acesse o ORST Hub', 'Acesse o ORST Finanças', 'texto do login');
ini = troca(ini, 'acesso completo ao ORST Hub', 'acesso completo ao ORST Finanças', 'texto do plano');
ini = troca(ini, "goSis(pegarAncora()==='perfil' ? 'perfil' : 'hub');\n  setTimeout(guiaPrimeiroAcesso, 900);", "if(pegarAncora()==='perfil') goSis('perfil'); else location.replace('financas.html');", 'entrada');
ini = troca(ini, '<div class="panel"><div class="ph"><div class="pt">Conta</div>',
  '<div class="panel" style="margin-bottom:16px;"><div class="ph"><div class="pt">Cópias de segurança</div></div><button class="btn orst-bkp-btn" onclick="ORST_BACKUP.baixar()">💾 Backup de tudo</button> <button class="btn" onclick="ORST_BACKUP.nuvem()">☁ Cópias na nuvem</button></div>\n        <div class="panel"><div class="ph"><div class="pt">Conta</div>', 'painel Conta');
ini = tirarEntre(ini, '<script>\n// Site unificado', '<script src="orst-backup.js">', 'atalhos CAFÉ e Dona');
// Convite de instalar só depois de entrar: no login ele podia cobrir o botão "Entrar"
ini = troca(ini, "nome:'ORST Hub'", "ocultarEm:['/','/index.html'],nome:'ORST Finanças'", 'instalar');
ini = troca(ini, '<script src="orst-guia.js" defer></script>\n', '', 'guia do Hub');
ini = troca(ini, /<link rel="icon"[^>]*>/, '<link rel="icon" type="image/png" href="icon-192.png">', 'ícone da aba');
ini = troca(ini, /<link rel="apple-touch-icon"[^>]*>/, '<link rel="apple-touch-icon" href="icon-192.png">', 'ícone do iPhone');
ini = troca(ini, /<img class="ll-logo"[^>]*>\s*<div class="ll-tag">[\s\S]*?<\/div>/, '<img src="espiral.png" alt="">\n    <div class="ll-nome">ORST<span>FINANÇAS</span></div><p class="ll-frase">Suas contas em ordem, todo mês.</p>', 'logo do login');
gravar('index.html', marca(semEmoji(ini)));

gravar('vendas.html', ler(HUB, 'vendas.html').replace(/Acessar o Hub/g, 'Acessar o Finanças').replace('<title>ORST Hub', '<title>ORST Finanças'));

const man = JSON.parse(ler(HUB, 'manifest.json')); man.name = 'ORST Finanças'; man.short_name = 'Finanças'; man.id = '/'; man.lang = 'pt-BR'; man.start_url = './financas.html';
const atalho = (name, h) => ({ name, url: './financas.html#' + h, icons: [{ src: 'icon-192.png', sizes: '192x192' }] });
man.shortcuts = [atalho('Novo lançamento', 'novo'), atalho('A pagar', 'f-apagar'), atalho('Visão anual', 'f-anual')];
gravar('manifest.json', JSON.stringify(man, null, 2));

let sw = ler(HUB, 'sw.js');
sw = troca(sw, /var CACHE = '[^']+';/, `var CACHE = '${VERSAO}';`, 'versão do cache');
sw = troca(sw, /var ASSETS = \[[\s\S]*?\];/, 'var ASSETS = ' + JSON.stringify(['./', ...fs.readdirSync(SITE).map(f => './' + f)], null, 2) + ';', 'lista do cache');
sw = troca(sw, "k.indexOf('orst-hub-') === 0", "k.indexOf('orst-financas-') === 0", 'limpeza do cache');
sw = troca(sw, "[BASE + 'cafe/', BASE + 'dona/']", '[]', 'outros apps');
gravar('sw.js', sw);
console.log('Site montado:', fs.readdirSync(SITE).join(', '));
