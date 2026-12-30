/* ORST Finanças (endereço próprio) — carregado depois do código do Finanças.
 * Saldo em destaque, contas a vencer, esconder valores, atalhos do ícone e atualização ao voltar a internet. */
FIN.oculto = FIN.ler('orst_fin_oculto') === '1';

// ---------- Esconder valores ----------
var _fmtReal = fmt;
fmt = function (v) { return FIN.oculto ? 'R$ ••••' : _fmtReal(v); };
function fmtCent(v) { return FIN.oculto ? 'R$ ••••' : 'R$ ' + vNum(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
FIN.olho = function () {
  FIN.oculto = !FIN.oculto; FIN.gravar('orst_fin_oculto', FIN.oculto ? '1' : null);
  FIN.pintarOlho(); FIN.redesenhar();
};
FIN.pintarOlho = function () {
  document.body.classList.toggle('fin-oculto', FIN.oculto);
  document.querySelectorAll('.fin-olho').forEach(function (b) {
    b.setAttribute('aria-label', FIN.oculto ? 'Mostrar valores' : 'Esconder valores'); b.title = b.getAttribute('aria-label');
  });
};
FIN.redesenhar = function () {
  if (!dataLoaded) return;
  loadFDash(); renderLanc(); renderContas(); renderParceladas(); renderMetasFin(); renderApagar(); renderReceber(); renderInvest(); renderPatrimonio(); renderPatrimonioDash();
  var p = document.querySelector('#sis-financas .page.active'), pid = p ? p.id.slice(5) : '';
  if (pid === 'f-anual') renderAnual(); if (pid === 'f-formas') renderFormas(); if (pid === 'f-fixos') renderFixos();
};

// ---------- Vence nos próximos 7 dias ----------
FIN.iso = function (v) { v = String(v || ''); return /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0, 10) : displayToIso(v); };
FIN.dias = function (iso) { var h = new Date(); h.setHours(12, 0, 0, 0); return Math.round((new Date(iso + 'T12:00') - h) / 864e5); };
FIN.aVencer = function () {
  var L = [];
  (apagar || []).forEach(function (a) { var d = FIN.iso(a.venc); if (a.status !== 'Pago' && d) L.push({ nome: a.desc, valor: a.valor, n: FIN.dias(d), pid: 'f-apagar' }); });
  (parceladas || []).forEach(function (p) {
    (p.parcelas || []).forEach(function (x, i) { var d = FIN.iso(x.data); if (x.status === 'Pendente' && d) L.push({ nome: (p.desc || p.nome || 'Parcela') + ' (' + (i + 1) + '/' + p.parcelas.length + ')', valor: x.valor, n: FIN.dias(d), pid: 'f-parc' }); });
  });
  return L.filter(function (x) { return x.n <= 7; }).sort(function (a, b) { return a.n - b.n; });
};
FIN.quandoVence = function (n) { return n === 0 ? 'vence hoje' : n === 1 ? 'vence amanhã' : n > 1 ? 'vence em ' + n + ' dias' : n === -1 ? 'venceu ontem' : 'venceu há ' + (-n) + ' dias'; };
FIN.vence = function () {
  var el = $('fin-vence'); if (!el) return;
  var L = FIN.aVencer(), M = L.slice(0, 5);
  if (!L.length) { el.innerHTML = ''; return; }
  var atras = L.filter(function (x) { return x.n < 0; }).length;
  el.innerHTML = '<div class="panel"><div class="ph"><div class="pt">' + (atras === L.length ? 'Contas vencidas' : atras ? 'Vencidas e próximos 7 dias' : 'Vence nos próximos 7 dias') + '</div></div>' +
    M.map(function (x) {
      return '<button type="button" class="fin-v' + (x.n < 0 ? ' atras' : '') + '" onclick="goFPid(\'' + x.pid + '\')"><span>' + esc(x.nome || 'Sem descrição') + '<small>' + FIN.quandoVence(x.n) + '</small></span><b>' + fmtCent(x.valor) + '</b></button>';
    }).join('') + (L.length > M.length ? '<button type="button" class="fin-v" onclick="goFPid(\'f-apagar\')"><span>Mais ' + (L.length - M.length) + '</span><b>Ver</b></button>' : '') + '</div>';
};
var _finRA = renderApagar; renderApagar = function () { var r = _finRA.apply(this, arguments); FIN.vence(); return r; };
var _finLD = loadFDash; loadFDash = function () {
  var r = _finLD.apply(this, arguments); if (!dataLoaded) return r;
  var m = $('fin-mes'); if (m) m.textContent = MESES[+$('month-sel').value] + ' de ' + $('year-sel').value;
  FIN.vence(); return r;
};

// ---------- Menu de baixo e atalhos ----------
var _finGo = goFP; goFP = function (el) {
  var r = _finGo.apply(this, arguments), p = document.querySelector('#sis-financas .page.active'), pid = p ? p.id.slice(5) : '';
  document.querySelectorAll('#mob-nav [data-nav]').forEach(function (b) { var on = b.dataset.nav === pid; b.classList.toggle('active', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  return r;
};
FIN.abrirAncora = function (a) {
  if (a === 'sair') doLogout(); else if (a === 'novo') FIN.novo(); else if (a === 'menu') FIN.menu(); else if (/^f-[a-z]+$/.test(a)) goFPid(a);
};
window.addEventListener('hashchange', function () { if (dataLoaded && location.hash) FIN.abrirAncora(pegarAncora()); });

// ---------- Internet voltou: busca tudo de novo ----------
FIN.voltou = function () {
  loadAllData().then(function () {
    if (FIN.doAparelho) return;
    _fxCarregado = false; _orcCarregado = false;
    return Promise.all([loadCategorias(), loadApagar(), loadReceber(), loadInvest(), loadPatrimonio()]).then(function () { FIN.redesenhar(); toast('Internet voltou. Dados atualizados.'); });
  });
};

(function () {
  // No menu lateral do celular, o caminho para o perfil e o backup
  var fechar = document.querySelector('#mob-drawer-fin .mob-sidebar-close');
  if (fechar) fechar.insertAdjacentHTML('afterend', '<div class="sb-g"><div class="sb-i" onclick="goSis(\'perfil\')"><span class="sb-ic">&#9711;</span><span>Meu perfil e backup</span></div></div>');
  FIN.pintarOlho(); FIN.pintar();
  if (FIN.ancora === 'sair') aoEntrar = function () { pegarAncora(); doLogout().then(function () { if (!_saindo) location.replace('index.html#perfil'); }); };
  if (FIN.ancora === 'menu') { var _e = aoEntrar; aoEntrar = function () { _e(); setTimeout(FIN.menu, 600); }; }
})();
