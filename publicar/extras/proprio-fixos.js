/* ORST Finanças (endereço próprio) — "Fixos do mês" (era "Lançar o mês"): só os fixos.
 * Receber, pagar e parcelas ficam nas telas próprias.
 * Os fixos que a pessoa já lançou para o ano todo são reconhecidos nos próprios lançamentos: só leitura, nada é criado. */
var FIXOS = { pintando: false, ano: 0, aberto: {} };
FIXOS.MES = /\b(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/g;
FIXOS.chave = function (l) { var n = fxNorm(l.desc), k = n.replace(FIXOS.MES, ' ').replace(/\b\d+\b/g, ' ').replace(/\s+/g, ' ').trim(); return l.tipo + '|' + (k || n); };
// "3/10", "4/10": mesmo total e número mudando é compra parcelada, não fixo
FIXOS.parcelado = function (L) { var t = {}, n = {}; L.forEach(function (l) { var m = String(l.desc || '').match(/\b(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})\b/); if (m && +m[1] <= +m[2]) { t[m[2]] = 1; n[m[1]] = 1; } }); return Object.keys(t).length === 1 && Object.keys(n).length > 1; };
FIXOS.doAno = function (ano) {
  var g = {}; lancamentos.forEach(function (l) { if (LANC.iso(l).slice(0, 4) !== String(ano) || l.transf || l.fatura || /^parc:/.test(l.origem || '')) return; var k = FIXOS.chave(l); (g[k] = g[k] || []).push(l); });
  return Object.keys(g).map(function (k) {
    var L = g[k].sort(function (a, b) { return LANC.iso(a) < LANC.iso(b) ? -1 : 1; }), m = {}, fut = {}; L.forEach(function (l) { var i = LANC.iso(l); m[+i.slice(5, 7)] = 1; if (i > hojeStr) fut[i.slice(0, 7)] = 1; });
    return { k: k, L: L, m: Object.keys(m).map(Number), fut: Object.keys(fut).length, tipo: L[0].tipo, desc: L[0].desc, cat: L[0].cat || '' };
  }).filter(function (x) { return (x.fut >= 3 || x.m.length >= 6) && x.L.length <= x.m.length * 1.2 && !FIXOS.parcelado(x.L); })
    .sort(function (a, b) { return a.tipo !== b.tipo ? (a.tipo === 'Entrada' ? -1 : 1) : fxNorm(a.desc) < fxNorm(b.desc) ? -1 : 1; });
};
// "LUZ 01/2027" e "Salário Janeiro" aparecem sem o mês, porque a linha vale para o ano
FIXOS.nome = function (d) { d = String(d || ''); var n = d.replace(/[\s\-–]*\b(0?[1-9]|1[0-2])\/(20)?\d\d\s*$/, '').replace(/[\s\-–]+(janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)(\s*(de|\/)?\s*20\d\d)?\s*$/i, '').trim(); return n || d; };
FIXOS.anos = function () { var r = {}; lancamentos.forEach(function (l) { var a = +LANC.iso(l).slice(0, 4); if (a) r[a] = 1; }); return Object.keys(r).map(Number).filter(function (a) { return FIXOS.doAno(a).length; }); };
// O ano que vem, se já estiver lançado; senão, o escolhido no topo
FIXOS.anoPadrao = function (A) { var s = fxMesSel().a, f = A.filter(function (a) { return a > s; })[0]; return f && FIXOS.doAno(f).some(function (x) { return x.fut >= 3; }) && (fxMesSel().m === 11 || A.indexOf(s) < 0) ? f : A.indexOf(s) >= 0 ? s : A[A.length - 1]; };

var _fixosItens = fxItensDoMes; fxItensDoMes = function () {
  var it = _fixosItens(); if (!FIXOS.pintando) return it;
  LIGA.fatFora = []; return it.filter(function (x) { return x.rot === 'Fixo'; });
};
var _fixosRender = renderFixos; renderFixos = function () {
  if (!_fxCarregado) { fxCarregar().then(renderFixos); return; }
  var r; FIXOS.pintando = true; try { r = _fixosRender.apply(this, arguments); } finally { FIXOS.pintando = false; }
  FIXOS.pintar(); return r;
};
FIXOS.pintar = function () {
  var M = fxMesSel(); $('fx-tit').textContent = 'Fixos para lançar em ' + MESES[M.m] + ' de ' + M.a;
  $('fx-p1').style.display = _fxItens.length ? '' : 'none'; FIXOS.lancados();
};
// O aviso do painel conta só o que esta tela mostra
var _fixosBanner = fxBanner; fxBanner = function () {
  FIXOS.pintando = true; try { _fixosBanner.apply(this, arguments); } finally { FIXOS.pintando = false; }
  var s = $('fx-banner') && $('fx-banner').querySelector('span'), n = s && s.querySelector('b'); if (n) s.innerHTML = '<b>' + n.textContent + '</b> ' + (n.textContent === '1' ? 'fixo' : 'fixos') + ' de ' + MESES[fxMesSel().m] + ' para lançar';
};
FIXOS.lancados = function () {
  var A = FIXOS.anos(), ano = A.indexOf(FIXOS.ano) >= 0 ? FIXOS.ano : FIXOS.anoPadrao(A), el = $('fx-ano-l'), s = $('fx-ano');
  s.style.display = A.length > 1 ? '' : 'none'; s.innerHTML = A.map(function (a) { return '<option' + (a === ano ? ' selected' : '') + '>' + a + '</option>'; }).join('');
  if (!A.length) { $('fx-ano-t').textContent = 'Fixos já lançados'; el.innerHTML = '<p class="liga-txt">Nenhum lançamento que se repete no ano.</p>'; return; }
  var L = FIXOS.doAno(ano), hj = +hojeStr.slice(0, 4), so = function (t) { return L.filter(function (x) { return x.tipo === t; }).reduce(function (q, x) { return q + x.L.reduce(function (z, l) { return z + vNum(l.valor); }, 0); }, 0); };
  $('fx-ano-t').textContent = 'Fixos já lançados em ' + ano + ' (' + L.length + ')';
  el.innerHTML = '<p class="liga-txt">Entradas no ano: <b>' + fmtCent(so('Entrada')) + '</b>. Saídas no ano: <b>' + fmtCent(so('Saida')) + '</b>. Clique numa linha para ver mês a mês.</p>' + L.map(function (x) {
    var v = x.L.map(function (l) { return vNum(l.valor); }), mn = Math.min.apply(null, v), mx = Math.max.apply(null, v), falta = []; for (var i = ano === hj ? x.m[0] : 1; i <= 12; i++) if (x.m.indexOf(i) < 0) falta.push(MESES[i - 1].slice(0, 3));
    return '<details class="fx-a" data-fk="' + LIGA.attr(ano + x.k) + '"' + (FIXOS.aberto[ano + x.k] ? ' open' : '') + '><summary><span class="fx-n"><b>' + esc(FIXOS.nome(x.desc)) + '</b><small>' + (x.tipo === 'Entrada' ? 'Entrada' : 'Saída') + (x.cat ? ' · ' + esc(x.cat) : '') + ' · ' + (x.m.length === 12 ? 'todos os meses' : x.m.length + ' meses') + (falta.length ? '. Sem lançamento em: ' + falta.join(', ') : '') + '</small></span><span class="fx-v">' + (mx - mn > 0.009 ? fmtCent(mn) + ' a ' + fmtCent(mx) : fmtCent(mx)) + '</span></summary><table class="tab"><thead><tr><th>Data</th><th>Situação</th><th class="n">Valor</th><th><span class="so">Opções</span></th></tr></thead><tbody>' +
      x.L.map(function (l) { return '<tr><td>' + LANC.dia(LANC.iso(l)) + '</td><td>' + (l.status === 'Pago' ? 'Pago' : esc(l.status || 'Pendente')) + '</td><td class="n">' + fmtCent(vNum(l.valor)) + '</td><td class="n"><button type="button" class="btn btn-sm" data-fe="' + LIGA.attr(l.id) + '">Editar</button></td></tr>'; }).join('') + '</tbody></table></details>';
  }).join('');
};
// O que já está lançado para a frente não vira sugestão: seria lançado duas vezes
var _fixosSug = fxSugestoes; fxSugestoes = function () {
  _fixosSug(); var el = $('fx-sug'), S = window._fxSug || []; if (!el || !S.length) return;
  var tem = {}; [+hojeStr.slice(0, 4), +hojeStr.slice(0, 4) + 1].forEach(function (a) { FIXOS.doAno(a).forEach(function (x) { if (x.fut >= 3) tem[x.k] = 1; }); });
  var li = el.querySelectorAll('.txi'), n = 0; S.forEach(function (x, i) { if (tem[FIXOS.chave(x.l)]) li[i].style.display = 'none'; else n++; }); if (!n) el.innerHTML = '';
};
FIXOS.montar = function () {
  var p = $('fx-lista').closest('.panel'), q = $('fx-meus').closest('.panel'); p.id = 'fx-p1'; q.id = 'fx-p2'; p.querySelector('p').textContent = 'Confira o valor e a categoria e clique em Lançar. O que parece já lançado vem desmarcado.'; q.querySelector('p').textContent = 'Cadastre aqui o que ainda não lançou para o ano todo. Todo mês aparece nesta tela para você confirmar.';
  q.insertAdjacentHTML('beforebegin', '<div class="panel" id="fx-p3"><div class="ph"><div class="pt" id="fx-ano-t"></div><select class="fsel" id="fx-ano" aria-label="Ano"></select></div><div id="fx-ano-l"></div></div>');
  $('fx-ano').onchange = function () { FIXOS.ano = +this.value; FIXOS.lancados(); };
  $('fx-ano-l').addEventListener('click', function (e) { var b = e.target.closest('[data-fe]'); if (b) abrirEditLanc(b.dataset.fe); });
  $('fx-ano-l').addEventListener('toggle', function (e) { FIXOS.aberto[e.target.dataset.fk] = e.target.open; }, true);
};
FIXOS.montar();
// Editou ou excluiu um lançamento com esta tela aberta: refaz a lista
var _fixosDash = loadFDash; loadFDash = function () { var r = _fixosDash.apply(this, arguments); if ($('page-f-fixos').classList.contains('active') && _fxCarregado) FIXOS.pintar(); return r; };
var _fixosLanc = renderLanc; renderLanc = function () { var r = _fixosLanc.apply(this, arguments); if ($('page-f-fixos').classList.contains('active') && _fxCarregado) FIXOS.pintar(); return r; };
