/* ORST Finanças (endereço próprio) — monta o visual das telas e deixa os gráficos no padrão novo. Não muda cálculo nenhum. */
var TELA = {
  P: { 'f-dash': ['inicio', 'Como está o seu mês.'], 'f-lanc': ['lista', 'Tudo o que entrou e saiu, organizado do jeito que você escolher.'], 'f-fixos': ['agenda', 'Fixos, parcelas e contas do mês, prontos para confirmar.'], 'f-transf': ['troca', 'Depósitos e transferências suas. Não contam como ganho nem gasto.'], 'f-importar': ['nuvem', 'Traga os gastos direto do banco. Você confere antes de gravar.'], 'f-formas': ['cartao', 'Quanto passou por cada cartão, Pix e conta.'],
    'f-contas': ['banco', 'Saldo de cada conta e faturas dos cartões.'], 'f-parc': ['parcelas', 'Compras parceladas e o que ainda falta.'], 'f-metas': ['alvo', 'Seus objetivos e quanto falta para cada um.'], 'f-apagar': ['desce', 'O que vence e o que já foi pago.'], 'f-receber': ['sobe', 'O que ainda vai entrar.'],
    'f-invest': ['invest', 'Quanto você tem guardado e de onde veio.'], 'f-anual': ['barras', 'O ano inteiro, mês a mês e por categoria.'], 'f-pat': ['casa', 'Tudo o que você tem menos o que deve.'], 'f-planos': ['estrela', 'O que cada plano oferece.'], 'f-cats': ['etiqueta', 'Categorias e bancos usados nos lançamentos.'], 'f-admin': ['escudo', 'Usuários e acessos.'] }
};
(function () {
  document.body.classList.add('fin');
  // Tela Importar extrato, que não existe no arquivo original
  document.querySelectorAll('.sb-i[data-page="f-fixos"]').forEach(function (i) { var n = i.cloneNode(true); n.dataset.page = 'f-importar'; n.lastElementChild.textContent = 'Importar extrato'; i.parentNode.insertBefore(n, i); var m = i.cloneNode(true); m.dataset.page = 'f-transf'; m.lastElementChild.textContent = 'Entre meus bancos'; i.parentNode.insertBefore(m, i); });
  TRANSF.montar();
  $('page-f-fixos').insertAdjacentHTML('beforebegin', '<div class="page" id="page-f-importar"><div class="panel"><div class="ph"><div class="pt">De onde é o arquivo?</div><button type="button" class="btn btn-sm" onclick="LIGA.outroBanco()">Outro banco</button></div><div id="imp-lista"></div><p class="liga-txt">Aceita CSV e OFX. O que já foi lançado não entra de novo, e datas antes de 01/12/2026 ficam de fora.</p></div><div class="panel liga-av manual"><div><b>Gastou em dinheiro?</b> Lance à mão, em poucos segundos.</div><button type="button" class="btn btn-sm" onclick="FIN.novo()">Lançar à mão</button></div></div>');
  // Menus: ícones de linha e a marca. Patrimônio aparecia duas vezes; fica o de Análise
  var dup = document.querySelectorAll('.sidebar [data-page="f-pat"]'); if (dup.length > 1) dup[0].remove();
  document.querySelectorAll('.sb-i[data-page]').forEach(function (i) {
    var s = i.querySelector('.sb-ic'), p = TELA.P[i.dataset.page]; if (s && p) s.innerHTML = FIN.ic(p[0]);
    i.tabIndex = 0; i.setAttribute('role', 'button');
  });
  document.querySelectorAll('.sb-i[data-page="f-formas"] span:last-child').forEach(function (s) { s.textContent = 'Por forma'; });
  var marca = '<div class="marca"><img src="espiral.png" alt=""><span>ORST<small>FINANÇAS</small></span></div>', conta = '<div class="sb-g sb-conta"><div class="sb-i" role="button" tabindex="0" onclick="goSis(\'perfil\')"><span class="sb-ic">' + FIN.ic('pessoa') + '</span><span>Perfil e backup</span></div><div class="sb-i" role="button" tabindex="0" onclick="doLogout()"><span class="sb-ic">' + FIN.ic('sair') + '</span><span>Sair</span></div></div>';
  var lado = document.querySelector('.sidebar'), gav = document.querySelector('#mob-drawer-fin .mob-sidebar-panel');
  lado.insertAdjacentHTML('afterbegin', marca); lado.querySelector('.sb-foot').insertAdjacentHTML('beforebegin', conta);
  gav.insertAdjacentHTML('afterbegin', marca); gav.insertAdjacentHTML('beforeend', conta); gav.querySelector('.mob-sidebar-close').textContent = 'Fechar menu';
  document.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.sb-i')) { e.preventDefault(); e.target.click(); } });
  // Faixa da marca no topo de cada tela, rolando junto com a página
  var tb = document.querySelector('#sis-financas .sys-tb'), pg = document.querySelector('#sis-financas .pg-area'), t = $('f-ttl');
  pg.insertBefore(tb, pg.firstChild); tb.insertAdjacentHTML('afterbegin', FIN.espiral);
  var tit = document.createElement('div'); tit.className = 'tit'; t.parentNode.insertBefore(tit, t); tit.appendChild(t); tit.insertAdjacentHTML('beforeend', '<p id="fin-sub"></p>');
  t.setAttribute('role', 'heading'); t.setAttribute('aria-level', '1'); $('month-sel').setAttribute('aria-label', 'Mês'); $('year-sel').setAttribute('aria-label', 'Ano');
  tb.querySelector('.mob-menu-btn').innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>';
  var novo = tb.querySelector('.btn-p'); novo.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Novo lançamento'; novo.classList.add('btn-ouro'); novo.setAttribute('onclick', 'FIN.novo()');
  document.querySelectorAll('.mx').forEach(function (b) { b.textContent = '×'; b.setAttribute('aria-label', 'Fechar'); });
  // Opções escritas certo, sem mudar o que é gravado
  var nomes = { Saida: 'Saída', Debito: 'Débito', Credito: 'Crédito', Transferencia: 'Transferência', Poupanca: 'Poupança', 'Dinheiro fisico': 'Dinheiro físico', 'Todos tipos': 'Todos os tipos', 'Todas categorias': 'Todas as categorias', 'Todos status': 'Todas as situações' };
  document.querySelectorAll('#sis-financas option,.modal-ov option').forEach(function (o) { var n = nomes[o.textContent.trim()]; if (n) { o.value = o.value; o.setAttribute('value', o.value); o.textContent = n; } });
  ['nl-forma', 'el-forma'].forEach(function (id) { var s = $(id); if (s && ![].some.call(s.options, function (o) { return o.value === 'Boleto'; })) s.insertAdjacentHTML('beforeend', '<option value="Boleto">Boleto</option>'); });
  // Parcelada: mesmas categorias dos lançamentos e o cartão da compra
  $('p-cat').closest('.fg2').insertAdjacentHTML('afterend', '<div class="fg2"><label class="fl2" for="p-inst">Cartão ou conta</label><select class="fsel" id="p-inst"></select></div>');
  var _as = atualizarSelects; atualizarSelects = function () { var r = _as.apply(this, arguments), a = $('p-cat').value, b = $('p-inst').value, põe = function (id, L, v) { $(id).innerHTML = L.map(function (o) { return '<option value="' + LIGA.attr(o[0]) + '">' + esc(o[1]) + '</option>'; }).join(''); if (v) $(id).value = v; }; põe('p-cat', LIGA.opCat('', 'Saida'), a); põe('p-inst', LIGA.opInst(), b); return r; };
  document.querySelectorAll('.modal label.fl2').forEach(function (l) { var c = l.parentNode.querySelector('input[id],select[id],textarea[id]'); if (c && !l.htmlFor) l.htmlFor = c.id; });
})();
TELA.sub = function () { var p = document.querySelector('#sis-financas .page.active'), x = p && TELA.P[p.id.slice(5)]; if (x) $('fin-sub').textContent = x[1]; if (p && p.id === 'page-f-importar') { $('f-ttl').textContent = 'Importar extrato'; LIGA.renderImportar(); } if (p && p.id === 'page-f-transf') { $('f-ttl').textContent = 'Entre meus bancos'; TRANSF.render(); } };
var _telaGo = goFP; goFP = function () { var r = _telaGo.apply(this, arguments); TELA.sub(); return r; }; TELA.sub();

// ---------- Gráficos ----------
TELA.E = '#5a7a5a'; TELA.S = '#c94040';
TELA.dinheiro = function (v) { return (v < 0 ? '− ' : '') + fmtCent(Math.abs(v)); };
initCharts = function () {
  if (charts.line) return;
  Chart.defaults.font.family = "'DM Sans',sans-serif"; Chart.defaults.font.size = 12; Chart.defaults.color = '#6d6358';
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) Chart.defaults.animation = false;
  Object.assign(Chart.defaults.plugins.tooltip, { backgroundColor: '#0d2d4f', padding: 12, cornerRadius: 8, boxPadding: 6, usePointStyle: true });
  var M = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'], cel = function () { return innerWidth < 760; };
  var eixo = { x: { grid: { display: false }, border: { color: '#d9d2c6' }, ticks: { autoSkip: false, maxRotation: 0, callback: function (v, i) { return cel() ? M[i][0] : M[i]; } } }, y: { beginAtZero: true, border: { display: false }, grid: { color: '#eee9e0' }, ticks: { maxTicksLimit: 5, callback: function (v) { return FIN.oculto ? '••' : Math.abs(v) >= 1000 ? (v / 1000).toLocaleString('pt-BR') + ' mil' : v.toLocaleString('pt-BR'); } } } };
  var par = function (id, tipo, f) {
    return new Chart($(id), { type: tipo, data: { labels: M, datasets: [Object.assign({ label: 'Entradas', data: Array(12).fill(0) }, f(TELA.E)), Object.assign({ label: 'Saídas', data: Array(12).fill(0) }, f(TELA.S))] },
      options: { responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, scales: eixo, plugins: { legend: { display: false }, tooltip: { callbacks: { title: function (c) { return MESES[c[0].dataIndex]; }, label: function (c) { return ' ' + c.dataset.label + ': ' + fmtCent(c.raw); }, footer: function (c) { return c.length > 1 ? 'Saldo: ' + TELA.dinheiro(c[0].raw - c[1].raw) : ''; } } } } } });
  };
  charts.line = par('lineChart', 'line', function (c) { return { borderColor: c, fill: true, borderWidth: 2.5, tension: 0.35, cubicInterpolationMode: 'monotone', pointRadius: cel() ? 4 : 5, pointHoverRadius: 8, pointBorderWidth: 2, pointBorderColor: '#fff', pointBackgroundColor: c, pointStyle: c === TELA.S ? 'rectRounded' : 'circle',
    backgroundColor: function (x) { var a = x.chart.chartArea; if (!a) return c + '1a'; var g = x.chart.ctx.createLinearGradient(0, a.top, 0, a.bottom); g.addColorStop(0, c + '55'); g.addColorStop(1, c + '05'); return g; } }; });
  charts.anual = par('anualChart', 'bar', function (c) { return { backgroundColor: c, borderRadius: 4, maxBarThickness: 20, barPercentage: 0.88, categoryPercentage: 0.62 }; });
  charts.pie = new Chart($('pieChart'), { type: 'doughnut', data: { labels: ['Sem dados'], datasets: [{ data: [1], backgroundColor: ['#ede6d8'], borderColor: '#fff', borderWidth: 2, borderRadius: 4, hoverOffset: 6 }] },
    options: { responsive: true, maintainAspectRatio: false, cutout: '72%', layout: { padding: 6 }, onClick: function (e, a) { var k = a[0] && charts.pie.data.labels[a[0].index]; if (k && k !== 'Sem dados') AVALIA.abrirCat(k); }, onHover: function (e, a) { e.native.target.style.cursor = a.length ? 'pointer' : 'default'; }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: TELA.dica } } } } });
};
TELA.dica = function (c) { if (c.label === 'Sem dados') return ' Sem dados'; var t = c.dataset.data.reduce(function (a, b) { return a + b; }, 0); return ' ' + fmtCent(c.raw) + ' (' + anPct(c.raw, t) + ')'; };
TELA.meio = function (id, g) {
  var c = $(id); if (!c || !g) return; var p = c.parentNode, m = p.querySelector('.mei'), v = g.data.labels[0] === 'Sem dados' ? 0 : g.data.datasets[0].data.reduce(function (a, b) { return a + b; }, 0);
  if (!m) { m = document.createElement('div'); m.className = 'mei'; p.style.position = 'relative'; p.appendChild(m); } m.innerHTML = '<b>' + fmt(v) + '</b>Total';
};
var _telaUp = updateCharts; updateCharts = function () {
  var r = _telaUp.apply(this, arguments); TELA.meio('pieChart', charts.pie);
  if (charts.pie && charts.pie.data.labels[0] !== 'Sem dados') [].forEach.call($('pie-leg').children, function (d, i) { var k = charts.pie.data.labels[i]; if (!k) return; d.className = 'leg-li'; d.tabIndex = 0; d.setAttribute('role', 'button'); d.title = 'Ver os lançamentos'; d.dataset.avcat = k; d.onkeydown = function (e) { if (e.key === 'Enter') AVALIA.abrirCat(k); }; });
  return r;
};
var _telaPie = anPie; anPie = function (id, key) {
  var r = _telaPie.apply(this, arguments), g = charts[key];
  if (g) { Object.assign(g.options, { cutout: '72%', layout: { padding: 6 } }); g.options.plugins.tooltip.callbacks.label = TELA.dica; Object.assign(g.data.datasets[0], { borderColor: '#fff', borderRadius: 4, hoverOffset: 6 }); g.update('none'); TELA.meio(id, g); }
  return r;
};
// Valores do gráfico também em tabela
var _telaAn = renderAnual; renderAnual = function () {
  var r = _telaAn.apply(this, arguments), g = charts.anual, el = $('an-num'); if (!g || !el || !dataLoaded) return r;
  var e = g.data.datasets[0].data, s = g.data.datasets[1].data;
  el.innerHTML = '<div class="tab-rol"><table class="tab"><thead><tr><th>Mês</th><th class="n">Entradas</th><th class="n">Saídas</th><th class="n">Saldo</th></tr></thead><tbody>' + MESES.map(function (m, i) { return '<tr><td>' + m + '</td><td class="n">' + fmtCent(e[i]) + '</td><td class="n">' + fmtCent(s[i]) + '</td><td class="n">' + TELA.dinheiro(e[i] - s[i]) + '</td></tr>'; }).join('') + '</tbody></table></div>'; return r;
};
