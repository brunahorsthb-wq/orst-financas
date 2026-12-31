/* ORST Finanças (endereço próprio) — Lançamentos por forma de pagamento e total da fatura do cartão.
 * Substitui a renderLanc() do financas.html. O dia de fechamento fica em users/{uid}/cartoes {nome, chave, fecha}. */
var cartoes = [];
var LANC = { abertos: {}, grupos: [], sel: '', modo: FIN.ler('orst_fin_lanc_modo') || 'forma' };
LANC.MODOS = { forma: 'Forma', cat: 'Categoria', sit: 'Situação', valor: 'Valor', data: 'Data' };
if (!LANC.MODOS[LANC.modo]) LANC.modo = 'forma';
LANC.chave = function (s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(); };
LANC.NOMES = { credito: 'Crédito', debito: 'Débito', transferencia: 'Transferência', '': 'Sem forma' };
LANC.nomeForma = function (f) { var k = LANC.chave(f); return LANC.NOMES[k] || String(f).trim(); };
LANC.iso = function (l) { return String(l.data || '').slice(0, 10); };
LANC.dia = function (iso, ano) { return iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + (ano ? '/' + iso.slice(0, 4) : '') : 'sem data'; };
LANC.fecha = function (banco) { var c = cartoes.find(function (x) { return x.chave === banco; }); return c ? +c.fecha || 0 : 0; };

// Fatura do mês escolhido: do dia seguinte ao fechamento anterior até o fechamento deste mês
LANC.dataFecha = function (ano, mes, dia) {
  var d = new Date(ano, mes, 1, 12), ult = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(dia, ult)); return d;
};
LANC.isoDe = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
LANC.periodo = function (ano, mes, dia) {
  var ini = LANC.dataFecha(ano, mes - 1, dia); ini.setDate(ini.getDate() + 1);
  return { de: LANC.isoDe(ini), ate: LANC.isoDe(LANC.dataFecha(ano, mes, dia)) };
};
LANC.soma = function (L) {
  var r = { e: 0, s: 0, ne: 0, ns: 0 };
  L.forEach(function (l) { if (l.tipo === 'Entrada') { r.e += vNum(l.valor); r.ne++; } else { r.s += vNum(l.valor); r.ns++; } });
  return r;
};
LANC.qtd = function (n) { return n + (n === 1 ? ' lançamento' : ' lançamentos'); };

// Preenche os filtros com o que existe nos lançamentos, mantendo a escolha
LANC.opcoes = function (id, todos, nomes) {
  var el = $(id), v = el.value, ks = Object.keys(nomes).sort(function (a, b) { return a === '' ? 1 : b === '' ? -1 : nomes[a].localeCompare(nomes[b], 'pt-BR'); });
  var novo = '<option value="">' + todos + '</option>' + ks.map(function (k) { return '<option value="=' + esc(k).replace(/"/g, '&quot;') + '">' + esc(nomes[k]) + '</option>'; }).join('');
  if (el._html !== novo) { el.innerHTML = novo; el._html = novo; el.value = v; if (el.selectedIndex < 0) el.value = ''; }
  el.classList.toggle('lanc-on', !!el.value);
};

renderLanc = function () {
  var list = $('lanc-list'); if (!list) return;
  var formas = {}, bcos = {};
  lancamentos.forEach(function (l) {
    var f = LANC.chave(l.forma), b = LANC.chave(l.inst);
    if (!(f in formas)) formas[f] = LANC.nomeForma(l.forma);
    if (!(b in bcos)) bcos[b] = b ? String(l.inst).trim() : 'Sem banco';
  });
  LANC.opcoes('fl-forma', 'Todas as formas', formas); LANC.opcoes('fl-banco', 'Todos os bancos', bcos);
  var vF = $('fl-forma').value, vB = $('fl-banco').value, tipo = $('fl-tipo').value, cat = $('fl-cat').value, st = $('fl-st').value;
  var busca = ($('fl-busca').value || '').trim().toLowerCase(), bNum = busca ? parseFloat(busca.replace(/\./g, '').replace(',', '.')) : NaN;
  var mes = +$('month-sel').value, ano = +$('year-sel').value, noMes = ano + '-' + String(mes + 1).padStart(2, '0');
  var cartao = vF === '=credito' && vB.length > 1 && !busca ? vB.slice(1) : '';   // tela da fatura de um cartão
  var porForma = LANC.modo === 'forma', per = {}, depois = {};
  var base = lancamentos.filter(function (l) {
    if (vF && LANC.chave(l.forma) !== vF.slice(1)) return false;
    if (vB && LANC.chave(l.inst) !== vB.slice(1)) return false;
    if (tipo && l.tipo !== tipo) return false;
    if (cat && l.cat !== cat) return false;
    if (st && l.status !== st) return false;
    if (busca) {
      var txt = ((l.desc || '') + ' ' + (l.cat || '') + ' ' + (l.inst || '') + ' ' + (l.forma || '')).toLowerCase();
      return txt.indexOf(busca) >= 0 || (isFinite(bNum) && Math.abs(vNum(l.valor) - bNum) < 0.01);
    }
    return true;
  });
  // A busca olha todos os meses. Cartão com dia de fechamento segue a fatura; o resto, o mês escolhido
  var filt = busca ? base : base.filter(function (l) {
    var d = LANC.iso(l), b = LANC.chave(l.inst), doMes = d.slice(0, 7) === noMes;
    if (!(cartao || porForma) || !b || LANC.chave(l.forma) !== 'credito') return doMes;
    if (!(b in per)) { var f = LANC.fecha(b); per[b] = f ? LANC.periodo(ano, mes, f) : null; }
    if (!per[b]) return doMes;
    if (doMes && d > per[b].ate) (depois[b] = depois[b] || []).push(l);
    return d >= per[b].de && d <= per[b].ate;
  });
  filt.sort(function (a, b) { return LANC.iso(b).localeCompare(LANC.iso(a)); });

  $('lanc-modo').style.display = cartao ? 'none' : '';
  document.querySelectorAll('#lanc-modo [data-modo]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.modo === LANC.modo)); });
  LANC.resumo(busca ? base : base.filter(function (l) { return LANC.iso(l).slice(0, 7) === noMes; }), busca ? 'Todos os meses da busca' : MESES[mes] + ' de ' + ano);
  $('lanc-cnt').textContent = LANC.qtd(filt.length) + (cartao ? '' : '. Clique numa linha para ver as opções.');

  var nada = '<div class="lanc-g"><div class="lanc-vazio">Nenhum lançamento.</div></div>';
  LANC.grupos = [];
  if (cartao) {
    list.innerHTML = LANC.faixa(cartao, bcos[cartao], LANC.soma(filt), per[cartao], tipo || cat || st, ano, mes) + LANC.avisoDepois(depois[cartao], mes) + LANC.avisoSemBanco(noMes) +
      (filt.length ? '<div class="lanc-g">' + LANC.tabela(filt, 'cat') + '</div>' : nada);
    return;
  }
  var G = {}, m = busca ? 'Todos os meses' : MESES[mes];
  var grupo = function (l) {
    var f = LANC.chave(l.forma), b = LANC.chave(l.inst), c = anCat(l), g;
    if (porForma) g = { k: f + '|' + b, f: f, b: b, nome: LANC.nomeForma(l.forma) + (b ? ' · ' + bcos[b] : f === 'dinheiro' ? '' : ' · Sem banco'), ic: { credito: 'cartao', pix: 'troca', transferencia: 'troca', dinheiro: 'nota' }[f] || 'banco' };
    else if (LANC.modo === 'cat') g = { k: 'c' + c, nome: c, ic: 'etiqueta' };
    else if (LANC.modo === 'sit') g = l.status === 'Pago' ? { k: 'pago', nome: 'Pago', ic: 'certo', o: 2 } : { k: 'nao', nome: 'Não pago', ic: 'agenda', o: 1 };
    else if (LANC.modo === 'valor') g = l.tipo === 'Entrada' ? { k: 'ent', nome: 'Entradas', ic: 'sobe', o: 2, sub: 'Do maior para o menor' } : { k: 'sai', nome: 'Saídas', ic: 'desce', o: 1, sub: 'Do maior para o menor' };
    else g = { k: 'todos', nome: 'Todos os lançamentos', ic: 'lista', sub: 'Do mais novo para o mais antigo' };
    g.k = LANC.modo + ':' + g.k; if (!G[g.k]) { g.L = []; G[g.k] = g; } return G[g.k];
  };
  filt.forEach(function (l) { grupo(l).L.push(l); });
  if (porForma) Object.keys(depois).forEach(function (b) { grupo(depois[b][0]).depois = depois[b]; });
  if (LANC.modo === 'valor') Object.keys(G).forEach(function (k) { G[k].L.sort(function (a, b) { return vNum(b.valor) - vNum(a.valor); }); });
  LANC.grupos = Object.keys(G).map(function (k) { var g = G[k]; g.t = LANC.soma(g.L); return g; })
    .sort(function (a, b) { return (a.o || 0) - (b.o || 0) || (b.f === 'credito') - (a.f === 'credito') || b.t.s - a.t.s || b.t.e - a.t.e; });
  if (!LANC.grupos.length) { list.innerHTML = nada; return; }
  list.innerHTML = LANC.grupos.map(function (g, i) {
    var ab = busca ? true : g.k in LANC.abertos ? LANC.abertos[g.k] : i < 2, p = g.f === 'credito' && per[g.b];
    var fora = g.L.filter(LIGA.fora), vf = fora.reduce(function (s, l) { return s + (l.tipo === 'Saida' ? vNum(l.valor) : 0); }, 0);
    return '<div class="lanc-g"><button type="button" class="lanc-gh" data-grupo="' + i + '" aria-expanded="' + ab + '"><span class="lanc-ic">' + FIN.ic(g.ic) + '</span><span class="lanc-gn"><b>' + esc(g.nome) + ' (' + g.L.length + ')</b><small>' +
      (p ? 'Fatura de ' + LANC.dia(p.de) + ' a ' + LANC.dia(p.ate) : g.sub || m) + (g.t.ne && g.t.ns ? ' · entrou ' + fmtCent(g.t.e) : '') + (vf ? ' · ' + fmtCent(vf) + ' não é gasto' : '') + '</small></span>' +
      '<strong class="' + (g.t.ns || !g.t.ne ? '' : 'lanc-e') + '">' + (g.t.ns || !g.t.ne ? fmtCent(g.t.s) : '+ ' + fmtCent(g.t.e)) + '</strong><span class="lanc-seta" aria-hidden="true">' + FIN.ic('baixo') + '</span></button>' +
      (ab ? LANC.avisoDepois(g.depois, mes) + LANC.tabela(g.L, porForma ? 'cat' : 'forma', !!busca) : '') + '</div>';
  }).join('');
};
// Totais iguais aos do Dashboard: sem o que foi guardado, sem pagamento de fatura e sem o que a Bruna escolheu tirar
LANC.resumo = function (L, quando) {
  var R = anResLista().lista, u = L.filter(function (l) { return !ehTransf(l) && R.indexOf(anCat(l)) < 0; }), t = LANC.soma(u), g = LIGA.mov(L.filter(LIGA.ehGuardado)), s = t.e - t.s;
  var np = LANC.soma(u.filter(function (l) { return l.status === 'Pendente'; })).s;
  $('lanc-res').innerHTML = '<span><small>Entradas</small><b class="lanc-e">' + fmtCent(t.e) + '</b></span><span><small>Saídas</small><b>' + fmtCent(t.s) + '</b></span>' + (g.guardou || g.tirou ? '<span><small>Guardado</small><b>' + (g.liq < 0 ? '− ' : '') + fmtCent(Math.abs(g.liq)) + '</b></span>' : '') +
    '<span><small>Ainda não pago</small><b>' + fmtCent(np) + '</b></span><span class="tot"><small>Saldo · ' + esc(quando) + '</small><b>' + (s < 0 && !FIN.oculto ? '− ' : '') + fmtCent(Math.abs(s)) + '</b></span>';
};
LANC.tabela = function (L, col, comAno) {
  return '<table class="tab lanc-t"><thead><tr><th>Data</th><th>Descrição</th><th class="esc">' + (col === 'cat' ? 'Categoria' : 'Forma') + '</th><th class="esc">Situação</th><th class="n">Valor</th></tr></thead><tbody>' + L.map(function (l) {
    var pos = l.tipo === 'Entrada', id = LIGA.attr(l.id), ab = LANC.sel === l.id, onde = [LANC.nomeForma(l.forma), l.inst].filter(Boolean).join(' · ');
    var st = '<span class="badge ' + (l.status === 'Pago' ? 'bg' : l.status === 'Pendente' ? 'ba' : 'br') + '">' + esc(l.status || 'Sem situação') + '</span>' + (LIGA.ehFatura(l) ? ' <span class="badge bb">Fatura</span>' : LIGA.ehInterna(l) ? ' <span class="badge bb">Entre bancos</span>' : LIGA.ehGuardado(l) ? ' <span class="badge bb">' + (pos ? 'Tirou' : 'Guardado') + '</span>' : '');
    return '<tr data-linha="' + id + '" tabindex="0" aria-expanded="' + ab + '" class="' + (ab ? 'on' : '') + '"><td>' + LANC.dia(LANC.iso(l), comAno) + '</td><td><b>' + esc(l.desc || 'Sem descrição') + '</b></td><td class="esc">' + esc(col === 'cat' ? anCat(l) : onde) + '</td><td class="esc">' + st + '</td><td class="n' + (pos ? ' lanc-e' : '') + '">' + (pos ? '+ ' : '') + fmtCent(l.valor) + '</td></tr>' +
      (ab ? '<tr class="det on"><td colspan="5"><div><span><small>Categoria</small>' + esc(anCat(l)) + '</span><span><small>Forma</small>' + esc(onde) + '</span><span>' + st + '</span><p>' + (l.status === 'Pendente' ? '<button type="button" class="btn btn-p btn-sm" data-id="' + id + '" data-action="pago">Marcar como pago</button>' : '') +
        '<button type="button" class="btn btn-sm" data-id="' + id + '" data-action="edit">Editar</button><button type="button" class="btn btn-sm" data-id="' + id + '" data-action="del">Excluir</button></p></div></td></tr>' : '');
  }).join('') + '</tbody></table>';
};
LANC.faixa = function (chave, nome, t, p, outros, ano, mes) {
  var f = LANC.fecha(chave), tot = t.s - t.e, F = LIGA.fatura(chave, ano, mes), novo = F.ate >= LIGA.CORTE && F.n && !outros;
  return '<div class="lanc-fat"><div class="lanc-ft">' + (outros ? 'Total filtrado do ' : p ? 'Total da fatura do ' : 'Total do mês no ') + esc(nome) + '<div class="n">' + (tot < 0 && !FIN.oculto ? '− ' : '') + fmtCent(Math.abs(tot)) + '</div></div>' +
    '<div class="lanc-fi">Compras (' + t.ns + ')<b>' + fmtCent(t.s) + '</b></div><div class="lanc-fi">Estornos (' + t.ne + ')<b>' + (t.ne ? '− ' : '') + fmtCent(t.e) + '</b></div>' +
    (p ? '<div class="lanc-fi">Período<b>' + LANC.dia(p.de) + ' a ' + LANC.dia(p.ate) + '</b></div>' : '') +
    (novo ? F.pago ? '<div class="lanc-fi">Situação<b>Paga</b></div>' : '<button type="button" class="btn btn-ouro" data-fat="' + ano + '|' + mes + '">' + (F.pagou ? 'Pagar o que falta' : 'Pagar fatura') + '</button>' : '') +
    '<button type="button" class="lanc-fd" data-fecha="1">' + (f ? 'Fecha dia ' + f + ' · mudar' : 'Informar o dia que a fatura fecha') + '</button></div>';
};
LANC.avisoDepois = function (L, mes) {
  if (!L || !L.length) return '';
  var t = LANC.soma(L);
  return '<div class="lanc-av">' + LANC.qtd(L.length) + ' de ' + MESES[mes] + ' depois do fechamento (' + fmtCent(Math.abs(t.s - t.e)) + '). ' + (L.length === 1 ? 'Está' : 'Estão') + ' na fatura de ' + MESES[(mes + 1) % 12] + '.</div>';
};
// Crédito sem banco não entra em fatura nenhuma (é o caso das parcelas lançadas por "Lançar o mês")
LANC.avisoSemBanco = function (noMes) {
  var L = lancamentos.filter(function (l) { return LANC.chave(l.forma) === 'credito' && !LANC.chave(l.inst) && LANC.iso(l).slice(0, 7) === noMes; });
  if (!L.length) return '';
  var t = LANC.soma(L);
  return '<div class="lanc-av">' + LANC.qtd(L.length) + ' no crédito sem banco neste mês (' + fmtCent(Math.abs(t.s - t.e)) + '), fora deste total. <button type="button" data-sembanco="1">Ver e corrigir</button></div>';
};

LANC.pedirDia = function () {
  var chave = $('fl-banco').value.slice(1), nome = $('fl-banco').selectedOptions[0].textContent, c = cartoes.find(function (x) { return x.chave === chave; });
  var ov = $('m-fecha'); if (!ov) { ov = document.createElement('div'); ov.id = 'm-fecha'; ov.className = 'modal-ov'; ov.onclick = function (e) { if (e.target === ov) ov.classList.remove('open'); }; document.body.appendChild(ov); }
  ov.innerHTML = '<form class="modal" role="dialog" aria-label="Fechamento do cartão"><div style="font-size:16px;font-weight:600;margin-bottom:10px">Fechamento do ' + esc(nome) + '</div>' +
    '<div class="fg2"><label class="fl2" for="fecha-dia">Último dia de compra que entra na fatura</label><input type="number" inputmode="numeric" min="1" max="31" class="fi2" id="fecha-dia" value="' + (c && +c.fecha || '') + '" placeholder="Ex.: 20"></div>' +
    '<div class="fg2"><label class="fl2" for="vence-dia">Dia em que a fatura vence</label><input type="number" inputmode="numeric" min="1" max="31" class="fi2" id="vence-dia" value="' + (c && +c.vence || '') + '" placeholder="Ex.: 27"></div>' +
    '<p style="font-size:13px;color:var(--ink3);line-height:1.5;margin:0 0 8px">As compras do dia seguinte em diante vão para a próxima fatura. Deixe vazio para somar o mês normal, do dia 1 ao último dia.</p>' +
    '<div id="fecha-err" role="alert" style="color:var(--red);font-size:13px;min-height:18px"></div><div style="display:flex;justify-content:flex-end;gap:8px"><button type="button" class="btn" data-cancelar>Cancelar</button><button class="btn btn-p">Salvar</button></div></form>';
  ov.classList.add('open'); $('fecha-dia').focus();
  ov.querySelector('[data-cancelar]').onclick = function () { ov.classList.remove('open'); };
  ov.querySelector('form').noValidate = true;
  ov.querySelector('form').onsubmit = function (e) {
    e.preventDefault();
    var campo = $('fecha-dia'), n = campo.value === '' ? 0 : +campo.value, bt = this.querySelector('.btn-p');
    if (campo.validity.badInput || n % 1 || n < 0 || n > 31 || (n === 0 && campo.value !== '')) { $('fecha-err').textContent = 'Digite um dia de 1 a 31, ou deixe vazio.'; return; }
    var cv = $('vence-dia'), nv = cv.value === '' ? 0 : +cv.value;
    if (cv.validity.badInput || nv % 1 || nv < 0 || nv > 31) { $('fecha-err').textContent = 'O vencimento é um dia de 1 a 31, ou vazio.'; return; }
    bt.disabled = true;
    var o = { nome: nome, chave: chave, fecha: n, vence: nv };
    (c ? DB.update('cartoes', c.id, o) : DB.save('cartoes', o)).then(function (r) {
      bt.disabled = false;
      if (!r) { $('fecha-err').textContent = 'Não consegui salvar. Verifique a conexão.'; return; }
      if (c) Object.assign(c, o); else { o.id = r; cartoes.push(o); }
      ov.classList.remove('open'); toast(n ? 'Fechamento salvo: dia ' + n : 'Voltou para o mês normal'); renderLanc();
    });
  };
};

LANC.abrirLinha = function (tr) { var id = tr.dataset.linha; LANC.sel = LANC.sel === id ? '' : id; renderLanc(); var n = [].find.call(document.querySelectorAll('[data-linha]'), function (x) { return x.dataset.linha === id; }); if (n) n.focus({ preventScroll: true }); };
$('lanc-list').addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-linha]')) { e.preventDefault(); LANC.abrirLinha(e.target); } });
$('lanc-list').addEventListener('click', function (e) {
  var b = e.target.closest('button'), tr = e.target.closest('[data-linha]'); if (!b) { if (tr) LANC.abrirLinha(tr); return; }
  if (b.dataset.grupo) {
    var g = LANC.grupos[+b.dataset.grupo]; if (!g) return; LANC.abertos[g.k] = b.getAttribute('aria-expanded') !== 'true';
    renderLanc(); var n = document.querySelector('[data-grupo="' + b.dataset.grupo + '"]'); if (n) n.focus();
  } else if (b.dataset.fecha) LANC.pedirDia();
  else if (b.dataset.fat) { var q = b.dataset.fat.split('|'); LIGA.pagarFatura($('fl-banco').value.slice(1), +q[0], +q[1]); }
  else if (b.dataset.sembanco) { $('fl-forma').value = '=credito'; $('fl-banco').value = '='; renderLanc(); }
  else if (b.dataset.action === 'del') delLanc(b.dataset.id);
  else if (b.dataset.action === 'edit') abrirEditLanc(b.dataset.id);
  else if (b.dataset.action === 'pago') marcarPagoLanc(b.dataset.id);
});
$('lanc-modo').addEventListener('click', function (e) {
  var b = e.target.closest('[data-modo]'); if (!b) return;
  LANC.modo = b.dataset.modo; FIN.gravar('orst_fin_lanc_modo', LANC.modo); renderLanc();
});
['fl-forma', 'fl-banco', 'fl-tipo', 'fl-cat', 'fl-st'].forEach(function (id) { $(id).addEventListener('change', function () { renderLanc(); }); });
var _lancLimpar = limparFiltrosLanc; limparFiltrosLanc = function () { $('fl-forma').value = ''; $('fl-banco').value = ''; return _lancLimpar.apply(this, arguments); };
var _lancLoad = loadAllData; loadAllData = function () {
  if (!G.user) return Promise.resolve();
  return Promise.all([DB.getAll('cartoes'), _lancLoad.apply(this, arguments)]).then(function (r) { cartoes = r[0]; });
};
