/* ORST Finanças (endereço próprio) — Visão anual em abas: os totais ficam sempre no alto e cada assunto na sua aba.
 * Só muda de lugar o que já existia: nenhum gráfico, tabela ou conta foi tirado. */
var ANUAL = { aba: 'mov', A: [['mov', 'Entradas e saídas'], ['sai', 'Despesas'], ['ent', 'Entradas'], ['mes', 'Mês a mês'], ['comp', 'Comparação'], ['top', 'Maiores gastos'], ['res', 'Caixinhas'], ['conf', 'Conferência'], ['rel', 'Relatório']] };
ANUAL.montar = function () {
  var pg = $('page-f-anual'), pn = function (id) { return $(id).closest('.panel'); }, g = pg.querySelectorAll('.g4'), cx = document.createElement('div');
  var D = { mov: [pn('anualChart'), g[1]], sai: [pn('anPieSai')], ent: [pn('anPieEnt')], mes: [pn('an-tab')], comp: [pn('an-comp')], top: [pn('an-top')], res: [pn('an-res')], conf: [pn('an-conf')], rel: [pn('an-rel')] };
  g[0].insertAdjacentHTML('afterend', '<div id="an-abas" role="tablist" aria-label="Visão anual">' + ANUAL.A.map(function (a) { return '<button type="button" role="tab" id="an-t-' + a[0] + '" aria-controls="an-p-' + a[0] + '" data-an="' + a[0] + '">' + a[1] + '</button>'; }).join('') + '</div><label class="an-sel"><span>O que ver</span><select class="fsel" id="an-qual">' + ANUAL.A.map(function (a) { return '<option value="' + a[0] + '">' + a[1] + '</option>'; }).join('') + '</select></label>');
  ANUAL.A.forEach(function (a) { var d = document.createElement('div'); d.className = 'an-aba'; d.id = 'an-p-' + a[0]; d.setAttribute('role', 'tabpanel'); d.setAttribute('aria-labelledby', 'an-t-' + a[0]); D[a[0]].forEach(function (x) { d.appendChild(x); }); cx.appendChild(d); });
  pg.appendChild(cx); pg.querySelectorAll('.two-col').forEach(function (x) { if (!x.children.length) x.remove(); });
  $('an-abas').addEventListener('click', function (e) { var b = e.target.closest('[data-an]'); if (b) ANUAL.ver(b.dataset.an); });
  $('an-abas').addEventListener('keydown', function (e) { var p = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!p) return; e.preventDefault(); var i = ANUAL.A.findIndex(function (a) { return a[0] === ANUAL.aba; }), n = ANUAL.A[(i + p + ANUAL.A.length) % ANUAL.A.length][0]; ANUAL.ver(n); $('an-t-' + n).focus(); });
  $('an-qual').onchange = function () { ANUAL.ver(this.value); };
  ANUAL.marcar();
};
ANUAL.marcar = function () {
  ANUAL.A.forEach(function (a) { var s = a[0] === ANUAL.aba, b = $('an-t-' + a[0]); b.setAttribute('aria-selected', String(s)); b.tabIndex = s ? 0 : -1; $('an-p-' + a[0]).hidden = !s; }); $('an-qual').value = ANUAL.aba;
};
// Redesenha ao trocar: gráfico criado escondido fica sem tamanho
ANUAL.ver = function (a) { if (a === ANUAL.aba) return; ANUAL.aba = a; ANUAL.marcar(); renderAnual(); };
// Ajusta o gráfico visível ao espaço dele. Para a animação antes: com ela rodando, o Chart.js adia o ajuste e o gráfico pode ficar vazio
ANUAL.medir = function () { Object.keys(charts).forEach(function (k) { var g = charts[k], c = g && g.canvas; if (c && c.closest('#page-f-anual') && c.parentNode.clientWidth && c.clientWidth !== c.parentNode.clientWidth) { g.stop(); g.resize(); g.update('none'); } }); };
// A tabela cabe na tela: "R$" sai de cada quadradinho e fica escrito uma vez só
var _anualRender = renderAnual; renderAnual = function () {
  var r = _anualRender.apply(this, arguments), t = $('an-tab').querySelector('table');
  if (t) { t.querySelectorAll('td').forEach(function (d) { var x = d.querySelector('b') || d; if (/^[-–−]?\s*R\$/.test(x.textContent)) x.textContent = x.textContent.replace(/R\$\s*/, ''); }); $('an-tab').insertAdjacentHTML('beforebegin', $('an-rs') ? '' : '<p class="liga-txt" id="an-rs">Valores em reais. Clique num valor para ver os lançamentos.</p>'); }
  if ($('an-rs')) $('an-rs').style.display = t ? '' : 'none';
  [0, 60, 300, 1000].forEach(function (ms) { setTimeout(ANUAL.medir, ms); }); ANUAL.medir();
  return r;
};
ANUAL.montar();
// Vigia: se um ajuste atrasado do Chart.js encolher o gráfico, volta ao tamanho certo na hora
if (window.ResizeObserver) { var _anualVigia = new ResizeObserver(function () { ANUAL.medir(); }); document.querySelectorAll('#page-f-anual canvas').forEach(function (c) { _anualVigia.observe(c); _anualVigia.observe(c.parentNode); }); }
