/* ORST Finanças (endereço próprio) — avaliação do mês, previsão, lançamento rápido e importação de extrato.
 * Só lê e calcula. Grava apenas quando a pessoa confirma um lançamento. Vale a partir de LIGA.CORTE. */

// ---------- Palpite: como este gasto foi lançado da última vez ----------
FIN.palpite = function (desc, tipo) {
  var n = fxNorm(desc); if (n.length < 3) return null;
  var L = lancamentos.filter(function (l) { return !l.fatura && !l.transf && (!tipo || l.tipo === tipo); }).sort(function (a, b) { return String(a.data) < String(b.data) ? 1 : -1; });
  var w = n.split(' ').filter(function (x) { return x.length >= 4 && !/^(compra|debito|credito|pagamento|enviad[ao]|recebid[ao]|transferencia|cartao)$/.test(x) && !/^\d+$/.test(x); });
  return L.find(function (l) { return fxNorm(l.desc) === n; }) || (w.length ? L.find(function (l) { return (' ' + fxNorm(l.desc) + ' ').indexOf(' ' + w[0] + ' ') >= 0; }) : null) || null;
};

// ---------- Avaliação do mês ----------
var AVALIA = {};
AVALIA.usados = function (ano, mes) { var R = anResLista().lista; return LIGA.doMes(ano, mes).filter(function (l) { return !ehTransf(l) && R.indexOf(anCat(l)) < 0; }); };
AVALIA.mes = function (ano, mes) {
  var L = AVALIA.usados(ano, mes), t = LANC.soma(L), g = LIGA.mov(LIGA.doMes(ano, mes).filter(LIGA.ehGuardado)), cat = anPorCat(L, 'Saida');
  // Média dos 3 meses anteriores que tiveram lançamentos. Categoria de investimento não entra na comparação
  var fora = LIGA.cats().concat(LIGA.CATF), ant = [], d = new Date(ano, mes, 1, 12);
  for (var i = 1; i <= 6 && ant.length < 3; i++) { var x = new Date(d.getFullYear(), d.getMonth() - i, 1, 12), A = AVALIA.usados(x.getFullYear(), x.getMonth()); if (A.length) ant.push(anPorCat(A, 'Saida')); }
  var acima = ant.length < 2 ? [] : Object.keys(cat).filter(function (k) { return fora.indexOf(k) < 0; }).map(function (k) { var m = ant.reduce(function (s, a) { return s + (a[k] || 0); }, 0) / ant.length; return { cat: k, v: cat[k], med: m, dif: cat[k] - m }; })
    .filter(function (x) { return x.med > 0 && x.dif >= 30 && x.dif / x.med >= 0.2; }).sort(function (a, b) { return b.dif - a.dif; });
  return { e: t.e, s: t.s, saldo: t.e - t.s, g: g, cat: cat, acima: acima, nAnt: ant.length, n: L.length, andando: hoje.getFullYear() === ano && hoje.getMonth() === mes };
};
AVALIA.nota = function (A) {
  var pct = A.e > 0 ? Math.round(A.saldo / A.e * 100) : null;
  if (pct === null) return { t: 'Sem entradas', c: 'ba', f: 'Ainda não há entradas neste mês, então não dá para saber quanto sobra.' };
  var p = 'Sobram ' + pct + '% do que entrou' + (A.g.liq > 0 ? ', contando o que você guardou' : '') + '.';
  if (pct >= 20) return { t: 'Ótimo', c: 'bg', f: p };
  if (pct >= 10) return { t: 'Bom', c: 'bg', f: p + ' A partir de 20% a nota vira Ótimo.' };
  if (pct >= 0) return { t: 'Atenção', c: 'ba', f: p + ' Quase tudo o que entrou já saiu.' };
  return { t: 'Alerta', c: 'br', f: 'Saiu ' + fmtCent(-A.saldo) + ' a mais do que entrou.' };
};
AVALIA.sugestoes = function (A, ano, mes) {
  var S = [], hojeDia = hoje.getDate();
  A.acima.slice(0, 2).forEach(function (x) { S.push('<b>' + esc(x.cat) + '</b>: voltar à sua média libera ' + fmtCent(x.dif) + ' por mês.'); });
  (window._orcItens || []).forEach(function (o) { if (o.g > o.lim) S.push('<b>' + esc(o.cat) + '</b>: passou ' + fmtCent(o.g - o.lim) + ' do limite que você definiu.'); });
  if (A.andando) LIGA.faturasAbertas().forEach(function (F) { if (F.falta > 0 && F.ate < hojeStr) S.push('Fatura do <b>' + esc(F.nome) + '</b> fechada: separe ' + fmtCent(F.falta) + '.'); });
  LIGA.catsSoltas().forEach(function (s) { S.push('<b>' + esc(s.cat) + '</b> parece dinheiro guardado e ainda conta como gasto. <button type="button" class="link" onclick="goFPid(\'f-invest\')">Ligar em Investimentos</button>'); });
  if (A.e > 0 && A.g.liq <= 0 && A.saldo > 0) S.push('Você ainda não guardou nada ' + (A.andando ? 'este mês' : 'neste mês') + '. Guardar 10% do que entrou seria ' + fmtCent(Math.min(A.e * 0.1, A.saldo)) + '.');
  if (A.g.liq < 0) S.push('Você tirou mais do que guardou: ' + fmtCent(-A.g.liq) + '.');
  return S.slice(0, 5);
};
AVALIA.pintar = function () {
  var el = $('fin-avalia'); if (!el) return;
  var mes = +$('month-sel').value, ano = +$('year-sel').value, k = ano + '-' + String(mes + 1).padStart(2, '0');
  if (k < LIGA.CORTE.slice(0, 7) || k > hojeStr.slice(0, 7)) { el.innerHTML = ''; return; }
  var A = AVALIA.mes(ano, mes); if (!A.n && !A.g.guardou && !A.g.tirou) { el.innerHTML = ''; return; }
  var n = AVALIA.nota(A), S = AVALIA.sugestoes(A, ano, mes), tot = LIGA.totalInv(), lig = investimentos.filter(function (i) { return i.cat; });
  el.innerHTML = '<div class="panel"><div class="ph"><div class="pt">Avaliação de ' + MESES[mes] + '</div><span class="badge nota ' + n.c + '">' + n.t + '</span></div><p class="av-f">' + n.f + (A.andando ? ' <small>O mês ainda está em andamento.</small>' : '') + '</p><div class="av-g"><div><h4>Acima da sua média</h4>' +
    (A.acima.length ? A.acima.slice(0, 4).map(function (x, i) { return '<button type="button" class="fin-v" data-avcat="' + LIGA.attr(x.cat) + '"><span>' + esc(x.cat) + '<small>Média de ' + fmtCent(x.med) + '</small></span><b>' + fmtCent(x.v) + '<small class="tv-n">+ ' + fmtCent(x.dif) + '</small></b></button>'; }).join('') : '<p class="liga-txt">' + (A.nAnt < 2 ? 'Preciso de pelo menos 2 meses com lançamentos para comparar.' : 'Nenhuma categoria passou da média dos últimos meses.') + '</p>') +
    '</div><div><h4>Sugestões</h4>' + (S.length ? '<ul class="av-l"><li>' + S.join('</li><li>') + '</li></ul>' : '<p class="liga-txt">Nada para ajustar agora.</p>') +
    '</div><div><h4>Investimentos</h4><div class="av-i"><span>Guardou no mês<b>' + fmtCent(A.g.guardou) + '</b></span><span>Tirou no mês<b>' + fmtCent(A.g.tirou) + '</b></span><span>Total investido<b>' + fmtCent(tot) + '</b></span></div>' +
    '<p class="liga-txt">' + (lig.length ? 'Ligado aos lançamentos: ' + lig.map(function (i) { return esc(i.nome); }).join(', ') + '.' : 'Nenhum investimento ligado aos lançamentos.') + ' <button type="button" class="link" onclick="goFPid(\'f-invest\')">Ver investimentos</button></p></div></div></div>';
};

// ---------- Quanto ainda posso gastar ----------
AVALIA.vence = function (F) {   // data de vencimento da fatura: o primeiro "dia de vencer" depois do fechamento
  if (!F.c || !F.c.vence) return '';
  var a = F.ate.split('-').map(Number), m = a[1] - 1, dia = function (mm) { return Math.min(F.c.vence, new Date(a[0], mm + 1, 0).getDate()); };
  if (dia(m) <= a[2]) m++; return LANC.isoDe(new Date(a[0], m, dia(m), 12));
};
AVALIA.previsao = function () {
  var fim = LANC.isoDe(new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0, 12)), P = { contas: LIGA.emContas(), rec: 0, pagar: 0, fat: 0, prox: 0 };
  var it = fxItensDoMes(), visto = {};
  it.forEach(function (x) {
    visto[x.o] = 1; if (x.ja || x.par || x.pagoAntes) return;
    if (x.tipo === 'Entrada') P.rec += x.valor; else if (LANC.chave(x.forma) !== 'credito') P.pagar += x.valor;
  });
  apagar.forEach(function (a) { var d = FIN.iso(a.venc); if (a.status !== 'Pago' && d && d <= fim && !visto['apagar:' + a.id] && !LIGA.deOrigem('apagar:' + a.id) && !(LIGA.RXF.test(a.desc || '') && LIGA.cartaoDe(a.desc))) P.pagar += vNum(a.valor); });
  // Lançados como pendentes, à mão, também vão sair ou entrar
  LIGA.doMes(hoje.getFullYear(), hoje.getMonth()).forEach(function (l) { if (l.status === 'Pendente' && !LIGA.credito(l) && !l.origem) { if (l.tipo === 'Entrada') P.rec += vNum(l.valor); else P.pagar += vNum(l.valor); } });
  LIGA.faturasAbertas().forEach(function (F) { var v = AVALIA.vence(F); if (v ? v <= fim : F.ate < hojeStr) P.fat += F.falta; else P.prox += F.falta; });
  P.livre = P.contas + P.rec - P.pagar - P.fat; P.dias = new Date(hoje.getFullYear(), hoje.getMonth() + 1, 0).getDate() - hoje.getDate() + 1;
  return P;
};
AVALIA.pintarPrev = function () {
  var el = $('fin-prev'); if (!el) return;
  if (+$('month-sel').value !== hoje.getMonth() || +$('year-sel').value !== hoje.getFullYear() || hojeStr < LIGA.CORTE) { el.innerHTML = ''; return; }
  if (!_fxCarregado) { fxCarregar().then(AVALIA.pintarPrev); return; }
  if (!contas.length) { el.innerHTML = '<div class="panel liga-av"><div><b>Quanto ainda posso gastar?</b> Cadastre suas contas com o saldo de hoje para eu calcular.</div><button type="button" class="btn btn-sm" onclick="goFPid(\'f-contas\')">Ir para Contas</button></div>'; return; }
  var P = AVALIA.previsao(), falta = P.livre < 0, velhas = contas.filter(function (c) { return !c.dataBase; });
  var li = function (n, v, s) { return '<span>' + n + '<b>' + s + fmtCent(Math.abs(v)) + '</b></span>'; };
  el.innerHTML = '<div class="panel prev"><div class="prev-t"><small>' + (falta ? 'Vai faltar até o fim do mês' : 'Ainda posso gastar até o fim do mês') + '</small><strong class="' + (falta ? 'tv-n' : '') + '">' + fmtCent(Math.abs(P.livre)) + '</strong><small>' + (falta ? 'Se nada mudar no que está previsto' : P.dias > 1 ? 'Cerca de ' + fmtCent(P.livre / P.dias) + ' por dia' : 'Hoje é o último dia do mês') + '</small></div><div class="av-i">' +
    li('Tenho nas contas', P.contas, P.contas < 0 ? '− ' : '') + li('A receber', P.rec, '+ ') + li('Contas a pagar', P.pagar, '− ') + li('Faturas a pagar', P.fat, '− ') + '</div><p class="liga-txt">' + (P.prox ? 'Já há ' + fmtCent(P.prox) + ' em faturas que vencem depois. ' : '') +
    (velhas.length ? 'O saldo de ' + velhas.map(function (c) { return esc(c.nome); }).join(', ') + ' é digitado à mão. <button type="button" class="link" onclick="goFPid(\'f-contas\')">Ligar o saldo automático</button>' : '') + '</p></div>';
};
var _avLD = loadFDash; loadFDash = function () {
  var r = _avLD.apply(this, arguments); if (!dataLoaded) return r;
  var mes = +$('month-sel').value, ano = +$('year-sel').value, s = $('fd-sal').parentNode.querySelector('.mc-s'), g = LIGA.mov(LIGA.doMes(ano, mes).filter(LIGA.ehGuardado));
  if (s) s.textContent = 'Entradas menos saídas' + (g.liq > 0 ? '. Guardado: ' + fmtCent(g.liq) : g.liq < 0 ? '. Tirado: ' + fmtCent(-g.liq) : '');
  AVALIA.pintar(); AVALIA.pintarPrev(); return r;
};
var _avOrc = renderOrc; renderOrc = function () { var r = _avOrc.apply(this, arguments); if (_orcCarregado) AVALIA.pintar(); return r; };
AVALIA.abrirCat = function (cat) {
  limparFiltrosLanc(); LANC.modo = 'cat'; FIN.gravar('orst_fin_lanc_modo', 'cat');
  AVALIA.usados(+$('year-sel').value, +$('month-sel').value).forEach(function (l) { LANC.abertos['cat:c' + anCat(l)] = anCat(l) === cat; });
  LANC.abertos['cat:c' + cat] = true; goFPid('f-lanc');
  var i = LANC.grupos.findIndex(function (g) { return g.k === 'cat:c' + cat; }), b = document.querySelector('[data-grupo="' + i + '"]'); if (b) { b.scrollIntoView({ block: 'center' }); b.focus({ preventScroll: true }); }
};
document.addEventListener('click', function (e) { var b = e.target.closest('[data-avcat]'); if (b) AVALIA.abrirCat(b.dataset.avcat); });

// Visão anual: o que foi guardado em investimentos ligados
var _avAn = renderAnual; renderAnual = function () {
  var r = _avAn.apply(this, arguments), el = $('an-res'), ano = +$('year-sel').value; if (!el || !dataLoaded) return r;
  var L = anDoAnoTudo(ano).filter(LIGA.ehGuardado), m = LIGA.mov(L);
  if (L.length) el.insertAdjacentHTML('afterbegin', '<div class="an-li"><div class="n"><b>Guardado em investimentos</b><span class="p">desde dezembro de 2026</span></div><div class="v">' + fmtCent(m.guardou) + '</div></div>' + (m.tirou ? '<div class="an-li"><div class="n"><b>Tirado dos investimentos</b></div><div class="v">' + fmtCent(m.tirou) + '</div></div>' : ''));
  return r;
};

// ---------- Lançamento rápido ----------
AVALIA.tocou = {};
AVALIA.usarPalpite = function (l, tudo) {
  if (!l) return; var S = { 'nl-tipo': l.tipo, 'nl-cat': l.cat, 'nl-forma': l.forma, 'nl-inst': l.inst };
  if (!AVALIA.tocou['nl-tipo'] && l.tipo && l.tipo !== $('nl-tipo').value) { $('nl-tipo').value = l.tipo; AVALIA.catsLanc($('nl-cat').value); }
  Object.keys(S).forEach(function (id) { var s = $(id); if (AVALIA.tocou[id] || !S[id]) return; if (![].some.call(s.options, function (o) { return o.value === S[id]; })) s.add(new Option(S[id], S[id])); s.value = S[id]; });
  if (tudo) $('nl-desc').value = l.desc;
  AVALIA.notaLanc();
};
AVALIA.notaLanc = function () {
  var el = $('nl-nota'); if (!el) return; var d = getDateVal('nl-data') || hojeStr, t = '', c = $('nl-cat').value, iv = investimentos.find(function (i) { return i.cat && i.cat === c; });
  if (d >= LIGA.CORTE) {
    if (iv) t = $('nl-tipo').value === 'Saida' ? 'Vai somar em “' + iv.nome + '” e aparecer como guardado.' : 'Vai descontar de “' + iv.nome + '”.';
    else if (LANC.chave($('nl-forma').value) === 'credito' && $('nl-tipo').value === 'Saida') t = 'Entra na fatura do cartão. O saldo da conta só baixa quando a fatura for paga.';
  }
  el.textContent = t;
};
AVALIA.prepararLanc = function () {
  AVALIA.tocou = {}; var g = {}, lim = LANC.isoDe(new Date(hoje.getFullYear(), hoje.getMonth() - 3, 1, 12));
  lancamentos.forEach(function (l) { if (String(l.data) < lim || l.origem || l.fatura || l.transf) return; var k = fxNorm(l.desc); if (!k) return; if (!g[k]) g[k] = { n: 0, l: l }; g[k].n++; if (String(l.data) > String(g[k].l.data)) g[k].l = l; });
  AVALIA.freq = Object.keys(g).map(function (k) { return g[k]; }).filter(function (x) { return x.n > 1; }).sort(function (a, b) { return b.n - a.n; });
  $('nl-freq').innerHTML = AVALIA.freq.slice(0, 5).map(function (x, i) { return '<button type="button" class="chip" data-freq="' + i + '">' + esc(x.l.desc) + '</button>'; }).join('');
  $('nl-dl').innerHTML = AVALIA.freq.slice(0, 60).map(function (x) { return '<option value="' + LIGA.attr(x.l.desc) + '">'; }).join('');
  AVALIA.catsLanc(''); $('nl-forma').value = 'Dinheiro'; AVALIA.instDinheiro(); AVALIA.notaLanc(); setTimeout(function () { $('nl-desc').focus(); }, 50);
};
// Só as categorias do tipo escolhido, sem deixar uma marcada por engano
AVALIA.catsLanc = function (v) { $('nl-cat').innerHTML = LIGA.opCat('', $('nl-tipo').value).map(function (o) { return '<option value="' + LIGA.attr(o[0]) + '">' + esc(o[1]) + '</option>'; }).join(''); $('nl-cat').value = v || ''; if ($('nl-cat').selectedIndex < 0) $('nl-cat').value = ''; };
AVALIA.instDinheiro = function () { if ($('nl-forma').value === 'Dinheiro' && !AVALIA.tocou['nl-inst'] && [].some.call($('nl-inst').options, function (o) { return o.value === 'Dinheiro'; })) $('nl-inst').value = 'Dinheiro'; };
var _avAdd = addLanc; addLanc = function () { if (($('nl-desc').value || '').trim() && parseFloat($('nl-valor').value) > 0 && !$('nl-cat').value) { $('nl-err').textContent = 'Escolha a categoria.'; $('nl-cat').focus(); return; } return _avAdd.apply(this, arguments); };
(function () {
  var m = $('m-lanc').querySelector('.modal'), d = $('nl-desc').closest('.fg2');
  m.insertBefore(d, m.querySelector('.fgrid')); d.insertAdjacentHTML('beforeend', '<datalist id="nl-dl"></datalist><div id="nl-freq" class="chips" role="group" aria-label="Mais usados"></div>');
  m.querySelector('.mh').insertAdjacentHTML('afterend', '<p class="liga-txt">Bom para dinheiro e gastos avulsos. O resto pode vir do banco: <button type="button" class="link" onclick="LIGA.importar()">Importar extrato</button><br>Mudou de um banco seu para outro? <button type="button" class="link" onclick="closeM(\'m-lanc\');goFPid(\'f-transf\')">Entre meus bancos</button></p>');
  $('nl-desc').setAttribute('list', 'nl-dl'); $('nl-desc').setAttribute('autocomplete', 'off');
  $('nl-err').insertAdjacentHTML('beforebegin', '<div id="nl-nota" class="liga-txt" role="status"></div>');
  $('nl-desc').addEventListener('change', function () { AVALIA.usarPalpite(FIN.palpite(this.value)); });
  ['nl-tipo', 'nl-cat', 'nl-forma', 'nl-inst'].forEach(function (id) { $(id).addEventListener('change', function () { AVALIA.tocou[id] = 1; if (id === 'nl-tipo') AVALIA.catsLanc($('nl-cat').value); if (id === 'nl-forma') AVALIA.instDinheiro(); AVALIA.notaLanc(); }); });
  $('nl-freq').addEventListener('click', function (e) { var b = e.target.closest('[data-freq]'); if (b) { AVALIA.usarPalpite(AVALIA.freq[+b.dataset.freq].l, true); $('nl-valor').focus(); } });
  var _o = openM; openM = function (id) { var r = _o.apply(this, arguments); if (id === 'm-lanc') AVALIA.prepararLanc(); return r; };
})();

// ---------- Importar extrato (OFX ou CSV) ----------
LIGA.num = function (t) {
  t = String(t == null ? '' : t).replace(/[^\d,.\-()]/g, ''); if (!/\d/.test(t)) return NaN;
  var neg = /^-|-$|^\(/.test(t); t = t.replace(/[()\-]/g, ''); var v = t.lastIndexOf(','), p = t.lastIndexOf('.');
  if (v > p) t = t.replace(/\./g, '').replace(',', '.'); else t = t.replace(/,/g, '');
  return (neg ? -1 : 1) * parseFloat(t);
};
LIGA.dataDe = function (t) {
  t = String(t || '').trim(); var m, a, b, c;
  if ((m = t.match(/^(\d{4})-?(\d{2})-?(\d{2})/))) { a = m[1]; b = m[2]; c = m[3]; } else if ((m = t.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4}|\d{2})\b/))) { a = m[3].length === 2 ? '20' + m[3] : m[3]; b = m[2].padStart(2, '0'); c = m[1].padStart(2, '0'); } else return '';
  var d = new Date(+a, +b - 1, +c, 12); return d.getMonth() === +b - 1 && d.getDate() === +c ? a + '-' + b + '-' + c : '';
};
LIGA.csv = function (txt, sep) {
  var L = [], l = [], c = '', q = false;
  for (var i = 0; i < txt.length; i++) {
    var x = txt[i];
    if (q) { if (x === '"') { if (txt[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; }
    else if (x === '"') q = true; else if (x === sep) { l.push(c.trim()); c = ''; } else if (x === '\n') { l.push(c.trim()); L.push(l); l = []; c = ''; } else if (x !== '\r') c += x;
  }
  if (c || l.length) { l.push(c.trim()); L.push(l); } return L;
};
// mapa (opcional): colunas escolhidas pela pessoa quando o arquivo é de um banco que o app não conhece
LIGA.lerExtrato = function (txt, mapa) {
  var r = [];
  if (/<STMTTRN>/i.test(txt)) {
    var pega = function (b, t) { var m = b.match(new RegExp('<' + t + '>([^<\\r\\n]*)', 'i')); return m ? m[1].trim().replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&') : ''; };
    txt.split(/<STMTTRN>/i).slice(1).forEach(function (b) { b = b.split(/<\/STMTTRN>/i)[0]; r.push({ data: LIGA.dataDe(pega(b, 'DTPOSTED')), v: LIGA.num(pega(b, 'TRNAMT')), desc: pega(b, 'MEMO') || pega(b, 'NAME'), id: pega(b, 'FITID') }); });
    return { cartao: /<CREDITCARDMSGSRSV1>/i.test(txt) ? true : /<BANKMSGSRSV1>/i.test(txt) ? false : null, L: r.filter(function (x) { return x.data && x.v; }) };
  }
  txt = txt.replace(/^\uFEFF/, '');
  var ini = txt.slice(0, 3000), sep = [';', '\t', ','].sort(function (a, b) { return ini.split(b).length - ini.split(a).length; })[0], T = LIGA.csv(txt, sep).filter(function (l) { return l.some(Boolean); }), col = mapa || null, h = mapa ? mapa.h : -1;
  for (var i = 0; i < Math.min(T.length, 40) && !col; i++) {
    var n = T[i].map(function (x) { return fxNorm(x.replace(/_/g, ' ')); }), ac = function (re) { return n.findIndex(function (x) { return re.test(x); }); };
    var d = ac(/^(data|date|release date)\b/), v = ac(/^(valor|amount|quantia|transaction net amount)\b/), en = ac(/^(entradas?|creditos?)\b/), sa = ac(/^(saidas?|debitos?)\b/);
    if (d >= 0 && (v >= 0 || (en >= 0 && sa >= 0))) { h = i; col = { d: d, v: v, en: en, sa: sa, t: [ac(/^(descri|title|memo|lancamento|estabelecimento|transaction type)/), ac(/^(histor|origem|destino)/)].filter(function (x) { return x >= 0; }), id: ac(/^(identificador|id|reference id|codigo)\b/), ing: v >= 0 && n[v] === 'amount' && n[d] === 'date' }; }
  }
  if (!col) return { L: [], T: T };
  T.slice(h + 1).forEach(function (l) {
    var x = col.v >= 0 ? LIGA.num(l[col.v]) : Math.abs(LIGA.num(l[col.en]) || 0) - Math.abs(LIGA.num(l[col.sa]) || 0), t = col.t.map(function (k) { return l[k]; }).filter(Boolean).join(' · '), d = LIGA.dataDe(l[col.d]);
    if (d && x) r.push({ data: d, v: col.ing || col.inv ? -x : x, desc: t || 'Sem descrição', id: col.id >= 0 ? l[col.id] : '' });
  });
  return { cartao: col.ing ? true : null, L: r, T: T };
};
LIGA.conferir = function (L, inst, cartao) {
  var usados = {}, rep = {}, casados = {}, k = LANC.chave(inst) + (cartao ? '|c' : '|d');
  return L.map(function (x) {
    var o = { data: x.data, tipo: x.v < 0 ? 'Saida' : 'Entrada', valor: LIGA.cent(Math.abs(x.v)), desc: x.desc.slice(0, 120) }, b = x.data + '|' + x.v + '|' + fxNorm(x.desc);
    rep[b] = (rep[b] || 0) + 1; o.ext = k + '|' + (x.id || b + '|' + rep[b]);
    var t = Date.parse(o.data + 'T12:00'), igual = lancamentos.find(function (l) { return l.extId === o.ext; }) || lancamentos.find(function (l) {
      return !usados[l.id] && !l.extId && l.tipo === o.tipo && Math.abs(vNum(l.valor) - o.valor) < 0.01 && Math.abs(Date.parse(LANC.iso(l) + 'T12:00') - t) <= 3 * 864e5 && (!l.inst || LANC.chave(l.inst) === LANC.chave(inst)) && LIGA.credito(l) === cartao;
    });
    if (igual) usados[igual.id] = 1; o.ja = igual || null; o.antes = o.data < LIGA.CORTE;
    o.pgto = cartao ? o.tipo === 'Entrada' && /pagamento/i.test(o.desc) : o.tipo === 'Saida' && /fatura|pag\w* (de |do )?cart/i.test(o.desc);
    var p = FIN.palpite(o.desc, o.tipo); o.cat = !cartao && o.pgto ? LIGA.CATF : p ? p.cat : '';
    if (!cartao && !o.pgto && TRANSF.pareceMinha(o, inst)) o.cat = TRANSF.OP; o.forma = cartao ? 'Credito' : /pix/i.test(o.desc) ? 'Pix' : /boleto/i.test(o.desc) ? 'Boleto' : 'Debito'; o.liga = o.ja || o.antes || o.pgto ? null : LIGA.casar(o, casados); if (o.liga && !o.cat) o.cat = (o.liga.p || o.liga.a).cat || ''; o.ok = !o.ja && !o.antes && !(cartao && o.pgto);
    return o;
  }).sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
};
LIGA.importar = function () { LIGA.fechar(); closeM('m-lanc'); goFPid('f-importar'); };
LIGA.abrirArquivo = function (f, inst, cartao) {
  if (!f) return Promise.resolve(); if (f.size > 5e6) { aviso('Arquivo grande demais. Baixe um período menor.'); return Promise.resolve(); }
  if (/\.(pdf|xlsx?|zip)$/i.test(f.name)) { aviso('Este arquivo não serve. No app do banco, escolha exportar em CSV ou OFX.'); return Promise.resolve(); }
  return f.arrayBuffer().then(function (b) {
    var t = new TextDecoder('utf-8').decode(b); if (t.indexOf('\uFFFD') >= 0) t = new TextDecoder('windows-1252').decode(b);
    var E = LIGA.lerExtrato(t); if (!E.L.length) { LIGA.colunas(t, E.T || [], inst, cartao); return; }
    LIGA.passar(E, inst, cartao);
  }).catch(function (e) { console.error(e); aviso('Não consegui ler o arquivo.'); });
};
LIGA.passar = async function (E, inst, cartao) {
  if (E.cartao !== null && E.cartao !== undefined && E.cartao !== cartao && await confirmar('Este arquivo parece ser de ' + (E.cartao ? 'cartão de crédito' : 'conta') + ', e você escolheu ' + (cartao ? 'cartão' : 'conta') + '.', 'Ler como ' + (E.cartao ? 'cartão' : 'conta'))) cartao = E.cartao;
  LIGA.revisar(LIGA.conferir(E.L, inst, cartao), inst, cartao);
};
// Banco com colunas que o app não conhece: a pessoa mostra qual é qual, e o app lembra para a próxima vez
LIGA.colunas = function (txt, T, inst, cartao) {
  var h = T.findIndex(function (l) { return l.filter(Boolean).length >= 3; }); if (h < 0) { aviso('Não encontrei lançamentos neste arquivo.\n\nNo app do banco, escolha exportar em CSV ou OFX.'); return; }
  var ch = 'orst_fin_col_' + LANC.chave(inst) + (cartao ? '|c' : '|d'), g = null; try { g = JSON.parse(FIN.ler(ch)); } catch (e) {}
  if (g && g.cab === T[h].join('|')) { var P = LIGA.lerExtrato(txt, g); if (P.L.length) { LIGA.passar(P, inst, cartao); return; } }
  var ops = [['', '(escolher)']].concat(T[h].map(function (n, i) { return [String(i), (n || 'Coluna ' + (i + 1)) + (T[h + 1] && T[h + 1][i] ? ' (ex.: ' + T[h + 1][i].slice(0, 24) + ')' : '')]; }));
  LIGA.form({ titulo: 'Mostre as colunas', texto: 'Ainda não conheço o arquivo deste banco. Diga qual coluna é qual, só desta vez.', botao: 'Conferir', campos: [{ id: 'd', rot: 'Data', ops: ops, larga: true }, { id: 'v', rot: 'Valor', ops: ops, larga: true }, { id: 't', rot: 'Descrição', ops: ops, larga: true }, { id: 's', rot: 'Nos gastos, o valor aparece', ops: [['', 'Com sinal de menos'], ['1', 'Sem sinal']], larga: true }] }, function (r) {
    if (!r.d || !r.v || !r.t) return 'Escolha as três colunas.'; var m = { h: h, d: +r.d, v: +r.v, t: [+r.t], id: -1, inv: !!r.s, cab: T[h].join('|') }, E = LIGA.lerExtrato(txt, m);
    if (!E.L.length) return 'Não consegui ler datas e valores nessas colunas. Confira a escolha.'; FIN.gravar(ch, JSON.stringify(m)); setTimeout(function () { LIGA.passar(E, inst, cartao); }, 0);
  });
};
// Tela Importar: um quadro por conta e por cartão, com até quando já foi importado
LIGA.COMO = { nubank: 'No app do Nu, abra a conta ou a fatura e exporte em CSV ou OFX.', picpay: 'Exporte o extrato em CSV ou OFX.', 'mercado pago': 'Exporte o extrato em CSV ou OFX.' };
LIGA.renderImportar = function () {
  var el = $('imp-lista'); if (!el) return; var v = {}, L = [];
  var add = function (n, c) { n = String(n || '').trim(); var k = LANC.chave(n) + (c ? '|c' : '|d'); if (!n || /^(pix|dinheiro)$/i.test(n) || v[k]) return; v[k] = 1; L.push({ n: n, c: c, k: k }); };
  contas.forEach(function (c) { if (c.tipo !== 'Investimento' && !/dinheiro/i.test(c.tipo || '')) add(c.inst || c.nome, false); }); LIGA.cartoes().forEach(function (c) { add(c.nome, true); });
  ['Nubank', 'PicPay', 'Mercado Pago'].forEach(function (n) { add(n, false); }); add('Nubank', true);
  L.forEach(function (x) { x.L = lancamentos.filter(function (l) { return String(l.extId || '').indexOf(x.k + '|') === 0; }); x.ate = x.L.reduce(function (m, l) { return LANC.iso(l) > m ? LANC.iso(l) : m; }, ''); });
  LIGA._imp = L; el.innerHTML = L.map(function (x, i) {
    return '<label class="imp-q" data-imq="' + i + '"><span class="lanc-ic">' + FIN.ic(x.c ? 'cartao' : 'banco') + '</span><span class="lanc-gn"><b>' + esc(x.n) + '</b><small>' + (x.c ? 'Fatura do cartão' : 'Conta') + '</small><small>' + (x.ate ? 'Importado até ' + LANC.dia(x.ate, true) + ' (' + LANC.qtd(x.L.length) + ')' : 'Nada importado ainda') + '</small></span><span class="btn btn-sm">Escolher arquivo</span><input type="file" class="so" accept=".csv,.ofx,.txt" data-imf="' + i + '" aria-label="Arquivo de ' + LIGA.attr(x.n) + (x.c ? ', cartão' : ', conta') + '"></label>';
  }).join('');
};
LIGA.outroBanco = function () {
  LIGA.form({ titulo: 'Importar de outro banco', botao: 'Conferir', campos: [{ id: 'i', rot: 'Banco', ops: LIGA.opInst(), valor: '' }, { id: 't', rot: 'O arquivo é de', ops: [['', 'Conta'], ['1', 'Cartão de crédito']] }, { id: 'a', rot: 'Arquivo CSV ou OFX', larga: true }], texto: 'O banco não está na lista? Cadastre em <button type="button" class="link" onclick="LIGA.fechar();goFPid(\'f-cats\')">Categorias e bancos</button>.' },
    function (r) { var f = $('lg-a').files[0]; if (!r.i) return 'Escolha o banco.'; if (!f) return 'Escolha o arquivo.'; setTimeout(function () { LIGA.abrirArquivo(f, r.i, !!r.t); }, 0); });
  var a = $('lg-a'); a.type = 'file'; a.accept = '.csv,.ofx,.txt';
};
document.addEventListener('change', function (e) { var i = e.target.dataset && e.target.dataset.imf; if (i == null) return; var x = LIGA._imp[+i], f = e.target.files[0]; e.target.value = ''; LIGA.abrirArquivo(f, x.n, x.c); });
['dragover', 'dragleave', 'drop'].forEach(function (n) { document.addEventListener(n, function (e) {
  var q = e.target.closest && e.target.closest('[data-imq]'); if (!q) { if (n === 'dragover' && $('page-f-importar') && $('page-f-importar').classList.contains('active')) e.preventDefault(); return; }
  e.preventDefault(); q.classList.toggle('sobre', n === 'dragover'); if (n === 'drop') { var x = LIGA._imp[+q.dataset.imq]; LIGA.abrirArquivo(e.dataTransfer.files[0], x.n, x.c); }
}); });
// O item do extrato é uma parcela ou uma conta a pagar já cadastrada? Liga em vez de duplicar
LIGA.casar = function (o, usados) {
  var w = fxNorm(o.desc).split(' ').filter(function (x) { return x.length >= 4; }), bate = function (t) { t = fxNorm(t); return w.some(function (x) { return t.indexOf(x) >= 0; }); }, n = o.desc.match(/\b(\d{1,2})\s*(?:\/|de)\s*(\d{1,2})\b/), r = null;
  if (o.tipo === 'Saida') {
    parceladas.forEach(function (p) { (p.parcelas || []).forEach(function (a, i) { var k = 'parc:' + p.id + ':' + i; if (r || a.status === 'Pago' || usados[k] || LIGA.deOrigem(k) || Math.abs(vNum(a.valor) - o.valor) > 0.05 || Math.abs(Date.parse(a.data) - Date.parse(o.data)) > 35 * 864e5) return; if (n ? +n[1] === i + 1 && +n[2] === p.parcelas.length : bate(p.nome) && a.data.slice(0, 7) === o.data.slice(0, 7)) r = { o: k, n: p.nome + ' (' + (i + 1) + '/' + p.parcelas.length + ')', p: p, i: i }; }); });
  }
  if (!r) (o.tipo === 'Saida' ? apagar : receber).forEach(function (a) { var k = (o.tipo === 'Saida' ? 'apagar:' : 'receber:') + a.id, d = FIN.iso(a.venc); if (r || a.status === 'Pago' || a.status === 'Recebido' || usados[k] || LIGA.deOrigem(k) || !d || Math.abs(vNum(a.valor) - o.valor) > 0.05 || Math.abs(Date.parse(d) - Date.parse(o.data)) > 10 * 864e5 || !bate(a.desc)) return; r = { o: k, n: a.desc, a: a }; });
  if (r) usados[r.o] = 1; return r;
};
LIGA.baixar = function (c) {
  if (c.p) return LIGA.parcStatus(c.p, c.i, 'Pago'); var s = /^apagar/.test(c.o) ? 'Pago' : 'Recebido';
  return DB.update(c.o.split(':')[0], c.a.id, { status: s }).then(function (ok) { if (ok) c.a.status = s; });
};
LIGA.revisar = function (L, inst, cartao) {
  var ov = $('m-liga') || LIGA.janela(), novos = L.filter(function (x) { return !x.ja && !x.antes; }), ja = L.filter(function (x) { return x.ja && !x.antes; }).length, antes = L.filter(function (x) { return x.antes; }).length;
  ov.innerHTML = '<form class="modal largo" role="dialog" aria-label="Conferir extrato"><div class="mh"><div class="mt">Conferir extrato: ' + esc(inst) + '</div><button type="button" class="mx" data-x aria-label="Fechar">×</button></div><p class="liga-txt"><b>' + novos.filter(function (x) { return x.ok; }).length + '</b> para lançar. ' + (ja ? ja + ' já ' + (ja === 1 ? 'estava lançado' : 'estavam lançados') + '. ' : '') + (antes ? antes + ' de antes de dezembro, que não ' + (antes === 1 ? 'entra' : 'entram') + '.' : '') + '</p>' +
    (novos.length ? '<div class="tab-rol imp"><table class="tab"><thead><tr><th><span class="so">Lançar</span></th><th>Data</th><th>Descrição</th><th>Categoria</th><th class="n">Valor</th></tr></thead><tbody>' + novos.map(function (x, i) {
      return '<tr><td><input type="checkbox" data-im="' + i + '" aria-label="Lançar ' + LIGA.attr(x.desc) + '"' + (x.ok ? ' checked' : '') + '></td><td>' + LANC.dia(x.data) + '</td><td>' + esc(x.desc) + (x.liga ? '<small>Dá baixa em: ' + esc(x.liga.n) + '</small>' : '') + (cartao && x.pgto ? '<small>Pagamento da fatura: não precisa lançar</small>' : '') + '</td><td><select class="fsel" data-imc="' + i + '" aria-label="Categoria">' + (cartao ? [] : [[TRANSF.OP, 'Entre meus bancos']]).concat(LIGA.opCat(x.cat === TRANSF.OP ? '' : x.cat, x.tipo)).map(function (o) { return '<option value="' + LIGA.attr(o[0]) + '"' + (o[0] === (x.cat || '') ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></td><td class="n ' + (x.tipo === 'Entrada' ? 'lanc-e' : '') + '">' + (x.tipo === 'Entrada' ? '+ ' : '') + fmtCent(x.valor) + '</td></tr>';
    }).join('') + '</tbody></table></div>' : '<div class="lanc-vazio">Tudo deste arquivo já está lançado.</div>') + '<div id="lg-err" role="alert" class="liga-err"></div><div class="mf"><button type="button" class="btn" data-x>Cancelar</button>' + (novos.length ? '<button class="btn btn-p" id="im-ok"></button>' : '') + '</div></form>';
  ov.classList.add('open'); [].forEach.call(ov.querySelectorAll('[data-x]'), function (b) { b.onclick = LIGA.fechar; });
  var b = $('im-ok'), sel = function () { return [].filter.call(ov.querySelectorAll('[data-im]'), function (c) { return c.checked; }).map(function (c) { return +c.dataset.im; }); };
  var conta = function () { if (!b) return; var n = sel().length; b.textContent = 'Lançar ' + n + (n === 1 ? ' item' : ' itens'); b.disabled = !n; };
  ov.querySelector('form').onchange = conta; conta();
  ov.querySelector('form').onsubmit = async function (e) {
    e.preventDefault(); if (!b || b.disabled) return; var I = sel(), sem = I.filter(function (i) { return !ov.querySelector('[data-imc="' + i + '"]').value; });
    if (sem.length) { $('lg-err').textContent = 'Escolha a categoria de ' + (sem.length === 1 ? '1 item' : sem.length + ' itens') + ', ou desmarque.'; ov.querySelector('[data-imc="' + sem[0] + '"]').focus(); return; }
    b.disabled = true; var ok = 0;
    for (var k = 0; k < I.length; k++) {
      b.textContent = 'Lançando ' + (k + 1) + ' de ' + I.length; var x = novos[I[k]], cat = ov.querySelector('[data-imc="' + I[k] + '"]').value;
      var l = { data: x.data, tipo: x.tipo, cat: cat, valor: x.valor, desc: x.desc, forma: x.forma, inst: inst, status: 'Pago', extId: x.ext }, c = cat === LIGA.CATF && x.tipo === 'Saida' ? LIGA.cartaoDe(x.desc, inst) : null;
      if (cat === TRANSF.OP) TRANSF.marcar(l, inst); else if (x.liga) l.origem = x.liga.o;
      if (c) Object.assign(l, LIGA.marcaFatura(LIGA.faturaPara(c.chave, x.data)));
      if (!await LIGA.lancar(l)) break; ok++; if (x.liga && !l.transf) await LIGA.baixar(x.liga);
    }
    LIGA.tudo(); LIGA.renderImportar(); LIGA.fechar(); TRANSF.render(); if (ok < I.length) aviso(ok + ' de ' + I.length + ' foram lançados. Verifique a conexão e importe de novo: o que já entrou não repete.'); else toast(ok + (ok === 1 ? ' lançamento feito' : ' lançamentos feitos'));
  };
};
