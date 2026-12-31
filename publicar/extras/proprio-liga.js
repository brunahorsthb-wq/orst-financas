/* ORST Finanças (endereço próprio) — LIGAÇÕES entre as telas.
 * O lançamento é o centro: conta, fatura, investimento, meta e patrimônio são calculados a partir dele.
 * Tudo aqui vale só para lançamentos a partir de LIGA.CORTE. Meses anteriores não mudam (decisão da Bruna, 31/12/2026).
 * Campos novos (só acrescentados): lancamentos {fatura, fatDe, fatAte, naoFatura, extId} · parceladas {inst} ·
 * investimentos {cat, base, desde} · cartoes {vence} · users {finPat}. */
var receber = window.receber || [];
var LIGA = { CORTE: '2026-12-01', CATF: 'Pagamento de fatura' };
LIGA.vale = function (l) { return String(l.data || '') >= LIGA.CORTE; };
LIGA.credito = function (l) { return LANC.chave(l.forma) === 'credito'; };
LIGA.cent = function (v) { return Math.round(v * 100) / 100; };
LIGA.attr = function (s) { return esc(s).replace(/"/g, '&quot;'); };
LIGA.cats = function () { return investimentos.map(function (i) { return i.cat; }).filter(Boolean); };

// ---------- O que não é gasto nem renda ----------
LIGA.ehFatura = function (l) { return LIGA.vale(l) && l.tipo === 'Saida' && (!!l.fatura || anCat(l) === LIGA.CATF); };
LIGA.ehGuardado = function (l) { return LIGA.vale(l) && !l.transf && !LIGA.ehFatura(l) && LIGA.cats().indexOf(anCat(l)) >= 0; };
// Dinheiro que só mudou de lugar entre os próprios bancos. A segunda parte pega as feitas pela tela antiga, já em dezembro
LIGA.ehInterna = function (l) { return LIGA.vale(l) && (!!l.transf || (l.cat === 'Transferencia' && l.forma === 'Transferencia' && /^Transferencia (para|de) /.test(l.desc || ''))); };
LIGA.fora = function (l) { return LIGA.ehFatura(l) || LIGA.ehGuardado(l) || LIGA.ehInterna(l); };
// Todos os totais do app já passam por ehTransf(): basta ela conhecer as duas situações
var _ligaTransf = ehTransf; ehTransf = function (l) { return _ligaTransf(l) || LIGA.fora(l); };
LIGA.mov = function (L) {
  var r = { guardou: 0, tirou: 0 };
  L.forEach(function (l) { if (l.tipo === 'Saida') r.guardou += vNum(l.valor); else if (l.tipo === 'Entrada') r.tirou += vNum(l.valor); });
  r.liq = r.guardou - r.tirou; return r;
};
LIGA.doMes = function (ano, mes) { var k = ano + '-' + String(mes + 1).padStart(2, '0'); return lancamentos.filter(function (l) { return String(l.data || '').slice(0, 7) === k; }); };

// O orçamento continua enxergando as categorias de investimento (pode haver limite nelas)
var _ligaOrc = renderOrc; renderOrc = function (doMes, mes, ano) { return _ligaOrc(doMes.concat(LIGA.doMes(ano, mes).filter(LIGA.ehGuardado)), mes, ano); };

// Conferência: mostra o que ficou fora e por quê
var _ligaConf = anConferencia; anConferencia = function (ano, mes, elId) {
  var guarda = ehTransf; ehTransf = _ligaTransf;
  try { _ligaConf(ano, mes, elId); } finally { ehTransf = guarda; }
  var el = $(elId || 'an-conf'); if (!el) return;
  var T = anDoAnoTudo(ano).filter(function (l) { return mes == null || new Date(l.data + 'T12:00').getMonth() === mes; });
  var R = anResLista().lista, fora = T.filter(function (l) { return !_ligaTransf(l) && R.indexOf(anCat(l)) < 0 && LIGA.fora(l); });
  if (!fora.length) return;
  var usados = T.filter(function (l) { return !ehTransf(l) && R.indexOf(anCat(l)) < 0; }), pre = elId ? 'm' : '';
  var soma = function (L, t) { return L.reduce(function (s, l) { return s + (l.tipo === t ? vNum(l.valor) : 0); }, 0); };
  var linha = function (k, tit, L, ex) {
    if (!L.length) return ''; _anConfL[pre + k] = L; var e = soma(L, 'Entrada'), s = soma(L, 'Saida');
    return '<div class="an-li an-ck" onclick="anConfAbrir(\'' + pre + k + '\',\'' + tit + '\')"><div style="min-width:0;flex:1"><div class="n"><b>' + tit + '</b><span class="p">' + LANC.qtd(L.length) + '</span></div><div style="font-size:12px;color:var(--ink3)">' + ex + '</div></div><div class="v">' +
      (e ? '<span class="tv-p">+' + fmt(e) + '</span> ' : '') + (s ? '<span class="tv-n">−' + fmt(s) + '</span>' : '') + '</div></div>';
  };
  var tot = [].filter.call(el.children, function (x) { return x.textContent.indexOf('= Usado nos totais') === 0; })[0]; if (!tot) return;
  tot.insertAdjacentHTML('beforebegin', linha('guard', 'Fora: guardado em investimentos', fora.filter(LIGA.ehGuardado), 'Categorias ligadas a um investimento, desde dezembro de 2026.') +
    linha('fat', 'Fora: pagamento de fatura', fora.filter(LIGA.ehFatura), 'As compras do cartão já contaram uma a uma.') +
    linha('ent', 'Fora: entre meus bancos', fora.filter(LIGA.ehInterna), 'O dinheiro só mudou de lugar.'));
  tot.querySelector('.v').innerHTML = '<span class="tv-p">+' + fmt(soma(usados, 'Entrada')) + '</span> <span class="tv-n">−' + fmt(soma(usados, 'Saida')) + '</span>';
};

// ---------- Janela única para perguntar ----------
LIGA.janela = function () { var ov = document.createElement('div'); ov.id = 'm-liga'; ov.className = 'modal-ov'; ov.onclick = function (e) { if (e.target === ov && !ov.querySelector('.largo')) LIGA.fechar(); }; document.body.appendChild(ov); return ov; };
LIGA.form = function (o, aoSalvar) {
  var ov = $('m-liga') || LIGA.janela();
  ov.innerHTML = '<form class="modal" role="dialog" aria-label="' + LIGA.attr(o.titulo) + '"><div class="mh"><div class="mt">' + esc(o.titulo) + '</div><button type="button" class="mx" data-x aria-label="Fechar">×</button></div>' +
    (o.texto ? '<p class="liga-txt">' + o.texto + '</p>' : '') + '<div class="fgrid">' + o.campos.map(function (c) {
      var id = 'lg-' + c.id, v = c.valor == null ? '' : c.valor, h;
      if (c.ops) h = '<select class="fsel" id="' + id + '">' + c.ops.map(function (p) { return '<option value="' + LIGA.attr(p[0]) + '"' + (String(p[0]) === String(v) ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('') + '</select>';
      else h = '<input class="fi2" id="' + id + '" type="' + (c.tipo === 'valor' || c.tipo === 'dia' ? 'number' : c.tipo === 'data' ? 'date' : 'text') + '"' + (c.tipo === 'valor' ? ' step="0.01" inputmode="decimal"' : c.tipo === 'dia' ? ' min="1" max="31" inputmode="numeric"' : '') + ' value="' + LIGA.attr(String(v)) + '">';
      return '<div class="fg2' + (c.larga ? ' larga' : '') + '"><label class="fl2" for="' + id + '">' + esc(c.rot) + '</label>' + h + '</div>';
    }).join('') + '</div><div id="lg-nota" class="liga-txt"></div><div id="lg-err" role="alert" class="liga-err"></div><div class="mf">' + (o.outro ? '<button type="button" class="btn" data-outro>' + esc(o.outro) + '</button>' : '<button type="button" class="btn" data-x>Cancelar</button>') + '<button class="btn btn-p">' + esc(o.botao || 'Salvar') + '</button></div></form>';
  ov.classList.add('open');
  var f = ov.querySelector('form'), ler = function () { var r = {}; o.campos.forEach(function (c) { var e = $('lg-' + c.id); r[c.id] = c.tipo === 'valor' ? LIGA.cent(parseFloat(e.value) || 0) : e.value; }); return r; };
  [].forEach.call(ov.querySelectorAll('[data-x]'), function (b) { b.onclick = LIGA.fechar; });
  if (o.outro) ov.querySelector('[data-outro]').onclick = function () { LIGA.fechar(); o.aoOutro(); };
  if (o.mudou) { f.addEventListener('input', function () { o.mudou(ler()); }); o.mudou(ler()); }
  f.noValidate = true;
  f.onsubmit = function (e) {
    e.preventDefault(); var b = f.querySelector('.btn-p'); if (b.disabled) return; b.disabled = true;
    Promise.resolve().then(function () { return aoSalvar(ler()); }).then(function (err) { b.disabled = false; if (typeof err === 'string') $('lg-err').textContent = err; else LIGA.fechar(); })
      .catch(function (x) { console.error(x); b.disabled = false; $('lg-err').textContent = 'Não consegui salvar. Verifique a conexão.'; });
  };
  var p = f.querySelector('.fi2,.fsel'); if (p) p.focus();
};
LIGA.fechar = function () { var ov = $('m-liga'); if (ov) ov.classList.remove('open'); };
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') LIGA.fechar(); });
LIGA.SEM = 'Não consegui salvar. Verifique a conexão.';
LIGA.opInst = function (sel) {
  var v = {}, r = [['', '(escolher)']];
  contas.map(function (c) { return c.inst || c.nome; }).concat(bancos.map(function (b) { return b.nome; }), sel ? [sel] : []).forEach(function (n) { if (n && !v[n]) { v[n] = 1; r.push([n, n]); } });
  return r;
};
LIGA.opCat = function (sel, tipo) {
  var v = {}, r = [['', '(escolher)']];
  categorias.filter(function (c) { return !tipo || c.tipo === tipo || c.tipo === 'Ambos'; }).map(function (c) { return c.nome; }).concat(sel ? [sel] : []).forEach(function (n) { if (n && !v[n]) { v[n] = 1; r.push([n, n]); } });
  return r;
};
LIGA.FORMAS = [['Pix', 'Pix'], ['Debito', 'Débito'], ['Boleto', 'Boleto'], ['Dinheiro', 'Dinheiro']];
LIGA.lancar = function (l) { return DB.save('lancamentos', l).then(function (id) { if (!id) return false; l.id = id; lancamentos.unshift(l); return true; }); };
LIGA.deOrigem = function (o) { return lancamentos.find(function (l) { return l.origem === o; }); };
LIGA.tudo = function () { LIGA.atualizarInv(); loadFDash(); renderContas(); FIN.redesenhar(); };

// ---------- Cartões e faturas ----------
LIGA.cartoes = function () {
  var r = {}; cartoes.forEach(function (c) { r[c.chave] = c.nome; });
  lancamentos.forEach(function (l) { if (LIGA.vale(l) && LIGA.credito(l) && l.inst) { var k = LANC.chave(l.inst); if (!r[k]) r[k] = String(l.inst).trim(); } });
  return Object.keys(r).map(function (k) { var c = cartoes.find(function (x) { return x.chave === k; }) || {}; return { chave: k, nome: r[k], fecha: +c.fecha || 0, vence: +c.vence || 0 }; });
};
LIGA.fatura = function (chave, ano, mes) {
  var d = new Date(ano, mes, 1, 12); ano = d.getFullYear(); mes = d.getMonth();
  var f = LANC.fecha(chave), p = f ? LANC.periodo(ano, mes, f) : { de: LANC.isoDe(d), ate: LANC.isoDe(new Date(ano, mes + 1, 0, 12)) };
  var k = chave + '|' + ano + '-' + String(mes + 1).padStart(2, '0'), t = 0, n = 0, pg = 0;
  lancamentos.forEach(function (l) { var x = LANC.iso(l); if (l.fatura === k) pg += vNum(l.valor); if (LIGA.credito(l) && LANC.chave(l.inst) === chave && x >= p.de && x <= p.ate) { t += l.tipo === 'Entrada' ? -vNum(l.valor) : vNum(l.valor); n++; } });
  return { k: k, chave: chave, mes: mes, ano: ano, de: p.de, ate: p.ate, total: LIGA.cent(t), n: n, pagou: LIGA.cent(pg), falta: Math.max(0, LIGA.cent(t - pg)), pago: pg > 0 && t - pg < 0.01 };
};
// Fatura que um pagamento feito nesta data quita: a última já fechada
LIGA.faturaPara = function (chave, data) {
  var y = +data.slice(0, 4), m = +data.slice(5, 7) - 1, F = LIGA.fatura(chave, y, m);
  return F.ate <= data ? F : LIGA.fatura(chave, y, m - 1);
};
LIGA.marcaFatura = function (F) { return { fatura: F.k, fatDe: F.de, fatAte: F.ate }; };
LIGA.pagarFatura = function (chave, ano, mes) {
  var F = LIGA.fatura(chave, ano, mes), nome = (LIGA.cartoes().find(function (c) { return c.chave === chave; }) || {}).nome || chave;
  if (F.pago) { aviso('Esta fatura já está paga.'); return; }
  LIGA.form({ titulo: 'Pagar a fatura do ' + nome, texto: 'Compras de ' + LANC.dia(F.de) + ' a ' + LANC.dia(F.ate) + '. O pagamento baixa o saldo da conta e <b>não conta como gasto de novo</b>.', botao: 'Registrar pagamento',
    campos: [{ id: 'v', rot: 'Valor pago (R$)', tipo: 'valor', valor: F.falta }, { id: 'd', rot: 'Data', tipo: 'data', valor: hojeStr }, { id: 'i', rot: 'Conta que pagou', ops: LIGA.opInst(), valor: '' }, { id: 'f', rot: 'Forma', ops: LIGA.FORMAS, valor: 'Debito' }] },
  function (r) {
    if (r.v <= 0) return 'Digite o valor pago.'; if (!r.i) return 'Escolha a conta que pagou.'; if (r.d < LIGA.CORTE) return 'Use uma data a partir de 01/12/2026.';
    return LIGA.lancar(Object.assign({ data: r.d, tipo: 'Saida', cat: LIGA.CATF, valor: r.v, desc: 'Fatura ' + nome + ' (' + MESES[F.mes] + ')', forma: r.f, inst: r.i, status: 'Pago' }, LIGA.marcaFatura(F))).then(function (ok) {
      if (!ok) return LIGA.SEM; toast('Fatura paga'); LIGA.tudo();
    });
  });
};

// Saldo da conta: compra no crédito não sai da conta; quem sai é o pagamento da fatura
LIGA.jaSaiu = function (l, c, ins) {   // compras de antes do corte, que a regra antiga já tinha descontado desta conta
  if (!l.fatDe || l.fatDe >= LIGA.CORTE) return 0;
  var ch = String(l.fatura || '').split('|')[0], ids = c.baseIds || [];
  return lancamentos.reduce(function (s, x) {
    var d = LANC.iso(x);
    if (!LIGA.credito(x) || x.status === 'Pendente' || LANC.chave(x.inst) !== ch || ins.indexOf(x.inst) < 0 || d < l.fatDe || d > l.fatAte || d >= LIGA.CORTE || d < c.dataBase || (d === c.dataBase && ids.indexOf(x.id) >= 0)) return s;
    return s + (x.tipo === 'Entrada' ? -vNum(x.valor) : vNum(x.valor));
  }, 0);
};
contaSaldo = function (c) {
  if (!c.dataBase) return Number(c.saldo || 0);
  var ins = [c.inst, c.nome].filter(Boolean), ids = c.baseIds || [], vistas = {};
  return LIGA.cent(Number(c.saldoBase || 0) + lancamentos.reduce(function (s, l) {
    if (l.status === 'Pendente' || ins.indexOf(l.inst) < 0) return s;
    var d = l.data || ''; if (d < c.dataBase || (d === c.dataBase && ids.indexOf(l.id) >= 0)) return s;
    if (LIGA.vale(l) && LIGA.credito(l)) return s;
    var v = vNum(l.valor); if (l.fatura && !vistas[l.fatura]) { vistas[l.fatura] = 1; v = v - LIGA.jaSaiu(l, c, ins); }
    return s + (l.tipo === 'Entrada' ? v : l.tipo === 'Saida' ? -v : 0);
  }, 0));
};
LIGA.faturasAbertas = function () {
  var y = hoje.getFullYear(), m = hoje.getMonth(), r = [];
  LIGA.cartoes().forEach(function (c) { [-1, 0, 1].forEach(function (i) { var F = LIGA.fatura(c.chave, y, m + i); F.nome = c.nome; F.c = c; if (F.n && F.ate >= LIGA.CORTE && F.de <= hojeStr) r.push(F); }); });
  return r;
};
var _ligaContas = renderContas; renderContas = function () {
  var r = _ligaContas.apply(this, arguments), pg = $('page-f-contas'); if (!pg || !dataLoaded) return r;
  var el = $('liga-fat'); if (!el) { el = document.createElement('div'); el.id = 'liga-fat'; el.className = 'panel'; pg.insertBefore(el, $('contas-list').closest('.panel').nextSibling); }
  var td = $('tr-data'); if (td && /^\d{4}-/.test(td.value)) td.value = isoToDisplay(td.value);
  var L = LIGA.faturasAbertas();
  el.innerHTML = '<div class="ph"><div class="pt">Faturas dos cartões (' + L.length + ')</div><button type="button" class="btn btn-sm" onclick="LIGA.importar()">Importar extrato</button></div>' + (L.length ? '<div class="tab-rol"><table class="tab"><thead><tr><th>Fatura</th><th class="n">Total</th><th><span class="so">Pagar</span></th></tr></thead><tbody>' + L.map(function (F) {
    var fechada = F.ate < hojeStr, st = F.pago ? ['bg', 'Paga'] : F.pagou ? ['ba', 'Falta ' + fmtCent(F.falta)] : fechada ? ['br', 'Fechada'] : ['ba', 'Aberta'];
    return '<tr><td><b>' + esc(F.nome) + '</b> <span class="badge ' + st[0] + '">' + st[1] + '</span><small>' + MESES[F.mes] + ': compras de ' + LANC.dia(F.de) + ' a ' + LANC.dia(F.ate) + '</small></td><td class="n">' + fmtCent(F.total) + '</td><td class="n">' +
      (F.pago ? '' : '<button type="button" class="btn btn-sm" onclick="LIGA.pagarFatura(\'' + esc(F.chave).replace(/'/g, "\\'") + '\',' + F.ano + ',' + F.mes + ')">Pagar</button>') + '</td></tr>';
  }).join('') + '</tbody></table></div>' : '<p class="liga-txt">Nenhuma compra no crédito desde dezembro de 2026.</p>') + '<p class="liga-txt">Desde 01/12/2026, a compra no crédito só sai do saldo da conta quando a fatura é paga.</p>';
  return r;
};

// ---------- A pagar ----------
LIGA.RXF = /fatura|cart[aã]o/i;
LIGA.cartaoDe = function (t, inst) { var n = LANC.chave(t), C = LIGA.cartoes(); return C.find(function (c) { return n.indexOf(c.chave) >= 0; }) || C.find(function (c) { return inst && LANC.chave(inst) === c.chave; }) || null; };
// Aviso nas janelas de pagar e receber: já existe lançamento parecido no mês do vencimento ou neste?
LIGA.parece = function (tipo, x) {
  var ms = [String(x.venc || '').slice(0, 7), hojeStr.slice(0, 7)], p = fxParecido({ tipo: tipo, desc: x.desc, valor: vNum(x.valor), cat: '' }, lancamentos.filter(function (l) { return ms.indexOf(String(l.data || '').slice(0, 7)) >= 0; }));
  return p ? '<br><b class="liga-av2">Parece já lançado: “' + esc(p.desc) + '”, ' + fmtCent(vNum(p.valor)) + ' em ' + LANC.dia(LANC.iso(p)) + '. Se for este, use “Já lancei”.</b>' : '';
};
pagarConta = function (id) {
  var a = apagar.find(function (x) { return x.id === id; }); if (!a) return;
  var o = 'apagar:' + a.id, marcar = function () { return DB.update('apagar', id, { status: 'Pago' }).then(function (ok) { if (ok) a.status = 'Pago'; renderApagar(); return ok; }); };
  if (LIGA.deOrigem(o)) { marcar(); return; }
  var g = FIN.palpite(a.desc) || {}, c = LIGA.RXF.test(a.desc || '') ? LIGA.cartaoDe(a.desc) : null;
  LIGA.form({ titulo: 'Pagar: ' + (a.desc || 'conta'), texto: 'Vira um lançamento e baixa o saldo da conta escolhida.' + LIGA.parece('Saida', a), botao: 'Pagar e lançar', outro: 'Já lancei: só marcar como paga', aoOutro: marcar,
    campos: [{ id: 'v', rot: 'Valor (R$)', tipo: 'valor', valor: vNum(a.valor) }, { id: 'd', rot: 'Data', tipo: 'data', valor: hojeStr }, { id: 'i', rot: 'Conta que pagou', ops: LIGA.opInst(g.inst), valor: g.inst || '' }, { id: 'f', rot: 'Forma', ops: LIGA.FORMAS, valor: LIGA.credito(g) ? 'Pix' : g.forma || 'Pix' },
      { id: 'c', rot: 'Categoria', ops: LIGA.opCat(a.cat || g.cat, 'Saida'), valor: a.cat || g.cat || '' }, { id: 'k', rot: 'É fatura de cartão?', ops: [['', 'Não']].concat(LIGA.cartoes().map(function (x) { return [x.chave, 'Sim, ' + x.nome]; })), valor: c ? c.chave : '' }],
    mudou: function (r) { $('lg-c').disabled = !!r.k; $('lg-nota').textContent = r.k ? 'As compras do cartão já contaram uma a uma. O pagamento não conta como gasto de novo.' : ''; } },
  function (r) {
    if (r.v <= 0) return 'Digite o valor.'; if (!r.i) return 'Escolha a conta que pagou.'; if (!r.k && !r.c) return 'Escolha a categoria.';
    var F = r.k ? LIGA.faturaPara(r.k, r.d) : null; if (F && F.pago) return 'A fatura de ' + MESES[F.mes] + ' deste cartão já está paga.';
    return LIGA.lancar(Object.assign({ data: r.d, tipo: 'Saida', cat: F ? LIGA.CATF : r.c, valor: r.v, desc: a.desc, forma: r.f, inst: r.i, status: 'Pago', origem: o }, F ? LIGA.marcaFatura(F) : {})).then(function (ok) {
      if (!ok) return LIGA.SEM; return marcar().then(function () { toast('Paga e lançada'); LIGA.tudo(); });
    });
  });
};

// ---------- A receber ----------
marcarRecebido = function (id) {
  var x = receber.find(function (q) { return q.id === id; }); if (!x) return;
  var o = 'receber:' + x.id, marcar = function () { return DB.update('receber', id, { status: 'Recebido' }).then(function (ok) { if (ok) x.status = 'Recebido'; renderReceber(); return ok; }); };
  if (LIGA.deOrigem(o)) { marcar(); return; }
  LIGA.form({ titulo: 'Receber: ' + (x.desc || 'conta'), texto: 'Vira uma entrada e soma no saldo da conta escolhida.' + LIGA.parece('Entrada', x), botao: 'Receber e lançar', outro: 'Já lancei: só marcar como recebida', aoOutro: marcar,
    campos: [{ id: 'v', rot: 'Valor (R$)', tipo: 'valor', valor: vNum(x.valor) }, { id: 'd', rot: 'Data', tipo: 'data', valor: hojeStr }, { id: 'i', rot: 'Conta que recebeu', ops: LIGA.opInst(), valor: '' }, { id: 'f', rot: 'Forma', ops: LIGA.FORMAS, valor: 'Pix' }, { id: 'c', rot: 'Categoria', ops: LIGA.opCat(x.cat || 'Receita', 'Entrada'), valor: x.cat || 'Receita', larga: true }] },
  function (r) {
    if (r.v <= 0) return 'Digite o valor.'; if (!r.i) return 'Escolha a conta que recebeu.';
    return LIGA.lancar({ data: r.d, tipo: 'Entrada', cat: r.c || 'Receita', valor: r.v, desc: 'Recebido: ' + x.desc, forma: r.f, inst: r.i, status: 'Pago', origem: o }).then(function (ok) {
      if (!ok) return LIGA.SEM; return marcar().then(function () { toast('Recebido e lançado'); LIGA.tudo(); });
    });
  });
};

// ---------- Parceladas ----------
// O dia 31 vira o último dia nos meses curtos, e os centavos que sobram vão na última parcela
gerarParcelas = function (total, qtd, ini) {
  var p = ini.split('-').map(Number), v = Math.floor(total / qtd * 100) / 100, r = [];
  for (var i = 0; i < qtd; i++) {
    var ult = new Date(p[0], p[1] - 1 + i + 1, 0).getDate();
    r.push({ num: i + 1, data: LANC.isoDe(new Date(p[0], p[1] - 1 + i, Math.min(p[2], ult), 12)), valor: i === qtd - 1 ? LIGA.cent(total - v * (qtd - 1)) : v, status: 'Pendente' });
  }
  return r;
};
addParcelada = function () {
  var nome = ($('p-nome').value || '').trim(), total = parseFloat($('p-total').value), qtd = parseInt($('p-qtd').value), data = $('p-data').value;
  if (!nome || !total || !qtd || qtd < 2 || !data) { aviso('Preencha todos os campos.'); return; }
  var o = { nome: nome, total: total, qtd: qtd, dataInicial: data, cat: $('p-cat').value, inst: $('p-inst').value, parcelas: gerarParcelas(total, qtd, data) };
  DB.save('parceladas', o).then(function (id) {
    if (!id) { aviso(LIGA.SEM); return; }
    o.id = id; parceladas.push(o); closeM('m-parc'); $('p-nome').value = ''; $('p-total').value = ''; $('p-qtd').value = ''; toast('Parcelado criado!'); renderParceladas(); loadFDash();
  });
};
LIGA.parcStatus = function (p, i, st) { p.parcelas[i].status = st; return DB.update('parceladas', p.id, { parcelas: p.parcelas }).then(function (ok) { renderParceladas(); loadFDash(); return ok; }); };
toggleParc = async function (pid, i, cur) {
  var p = parceladas.find(function (x) { return x.id === pid; }); if (!p) return;
  var pa = p.parcelas[i], o = 'parc:' + pid + ':' + i, ja = LIGA.deOrigem(o);
  if (cur === 'Pago') {
    if (ja && LIGA.vale(ja)) {
      if (!await confirmar('Desfazer a parcela ' + (i + 1) + ' de “' + p.nome + '”?\n\nO lançamento dela também será apagado.', 'Desfazer')) return;
      if (!await DB.delete('lancamentos', ja.id)) { aviso(LIGA.SEM); return; }
      lancamentos = lancamentos.filter(function (l) { return l.id !== ja.id; });
    }
    LIGA.parcStatus(p, i, 'Pendente'); return;
  }
  if (pa.data < LIGA.CORTE || ja) { LIGA.parcStatus(p, i, 'Pago'); return; }
  LIGA.form({ titulo: p.nome + ' (' + (i + 1) + '/' + p.parcelas.length + ')', texto: 'A parcela vira um lançamento e entra na fatura do cartão escolhido.', botao: 'Lançar parcela', outro: 'Já lancei: só marcar', aoOutro: function () { LIGA.parcStatus(p, i, 'Pago'); },
    campos: [{ id: 'v', rot: 'Valor (R$)', tipo: 'valor', valor: LIGA.cent(vNum(pa.valor)) }, { id: 'd', rot: 'Data', tipo: 'data', valor: pa.data }, { id: 'i', rot: 'Cartão ou conta', ops: LIGA.opInst(p.inst), valor: p.inst || '' }, { id: 'f', rot: 'Forma', ops: [['Credito', 'Crédito']].concat(LIGA.FORMAS), valor: 'Credito' }, { id: 'c', rot: 'Categoria', ops: LIGA.opCat(p.cat, 'Saida'), valor: p.cat || '', larga: true }] },
  function (r) {
    if (r.v <= 0) return 'Digite o valor.'; if (!r.i) return 'Escolha o cartão ou a conta.';
    return LIGA.lancar({ data: r.d, tipo: 'Saida', cat: r.c, valor: r.v, desc: p.nome + ' (' + (i + 1) + '/' + p.parcelas.length + ')', forma: r.f, inst: r.i, status: 'Pago', origem: o }).then(function (ok) {
      if (!ok) return LIGA.SEM; LIGA.lembrarInst(p, r.i); return LIGA.parcStatus(p, i, 'Pago').then(function () { toast('Parcela lançada'); LIGA.tudo(); });
    });
  });
};
LIGA.lembrarInst = function (p, inst) { if (inst && p.inst !== inst) { p.inst = inst; DB.update('parceladas', p.id, { inst: inst }); } };

// ---------- Apagar um lançamento reabre a conta ou a parcela ----------
LIGA.reabrir = function (o) {
  var p = String(o || '').split(':'), x;
  if (p[0] === 'parc' && (x = parceladas.find(function (q) { return q.id === p[1]; })) && x.parcelas[+p[2]]) return LIGA.parcStatus(x, +p[2], 'Pendente');
  var L = p[0] === 'apagar' ? apagar : p[0] === 'receber' ? receber : null;
  if (L && (x = L.find(function (q) { return q.id === p[1]; }))) return DB.update(p[0], x.id, { status: 'Pendente' }).then(function (ok) { if (ok) x.status = 'Pendente'; });
};
delLanc = async function (id) {
  var l = lancamentos.find(function (x) { return x.id === id; }); if (!l) return;
  if (l.transf) return TRANSF.excluir(l.transf);
  var liga = LIGA.vale(l) && /^(parc|apagar|receber):/.test(l.origem || '');
  if (!await confirmar('Excluir “' + (l.desc || 'este lançamento') + '”?' + (liga ? '\n\nA ' + (/^parc/.test(l.origem) ? 'parcela' : 'conta') + ' ligada a ele volta para pendente.' : l.fatura ? '\n\nA fatura volta a ficar em aberto.' : ''), 'Excluir')) return;
  if (!await DB.delete('lancamentos', id)) { aviso(LIGA.SEM); return; }
  lancamentos = lancamentos.filter(function (x) { return x.id !== id; });
  if (liga) await LIGA.reabrir(l.origem);
  toast('Excluído.'); LIGA.tudo();
};

// ---------- Lançar o mês: também o que há a receber, com a conta em cada linha ----------
var _ligaItens = fxItensDoMes; fxItensDoMes = function () {
  var M = fxMesSel(), it = _ligaItens(); LIGA.fatFora = [];
  if (M.k < LIGA.CORTE.slice(0, 7)) return it;
  // Fatura não é lançada por aqui: contaria o gasto duas vezes
  it = it.filter(function (x) { if (x.rot === 'A pagar' && !x.ja && LIGA.RXF.test(x.desc || '') && LIGA.cartaoDe(x.desc)) { LIGA.fatFora.push(x); return false; } return true; });
  var doMes = LIGA.doMes(M.a, M.m);
  receber.forEach(function (r) {
    if (String(r.venc || '').slice(0, 7) !== M.k) return;
    var x = { o: 'receber:' + r.id, tipo: 'Entrada', desc: r.desc, valor: vNum(r.valor), cat: r.cat || 'Receita', forma: 'Pix', inst: '', data: r.venc, rot: 'A receber', rid: r.id };
    x.ja = LIGA.deOrigem(x.o) || null; if (!x.ja && r.status === 'Recebido') return;
    x.par = x.ja ? null : fxParecido(x, doMes); it.push(x);
  });
  return it.sort(function (a, b) { return (a.ja ? 1 : 0) - (b.ja ? 1 : 0) || (a.data < b.data ? -1 : a.data > b.data ? 1 : 0); });
};
LIGA.sincReceber = function () {
  receber.forEach(function (r) { if (r.status !== 'Recebido' && LIGA.deOrigem('receber:' + r.id)) { r.status = 'Recebido'; DB.update('receber', r.id, { status: 'Recebido' }); } });
};
var _ligaFixos = renderFixos; renderFixos = function () {
  var r = _ligaFixos.apply(this, arguments); if (!_fxCarregado) return r;
  LIGA.sincReceber();
  if (fxMesSel().k < LIGA.CORTE.slice(0, 7)) return r;
  [].forEach.call(document.querySelectorAll('#fx-lista input[data-fx]'), function (c) {
    var x = _fxItens[+c.getAttribute('data-fx')], cat = document.querySelector('[data-fxc="' + c.getAttribute('data-fx') + '"]'); if (!x || !cat) return;
    var s = document.createElement('select'); s.className = 'fsel fx-inst'; s.setAttribute('aria-label', 'Conta ou cartão');
    s.innerHTML = LIGA.opInst(x.inst).map(function (o) { return '<option value="' + LIGA.attr(o[0]) + '"' + (o[0] === (x.inst || '') ? ' selected' : '') + '>' + esc(o[0] ? o[1] : x.rot === 'Parcela' ? '(qual cartão?)' : '(qual conta?)') + '</option>'; }).join('');
    s.onchange = function () { x.inst = s.value; if (!x.forma) x.forma = 'Pix'; if (x.rot === 'Parcela') LIGA.lembrarInst(parceladas.find(function (p) { return p.id === x.pid; }), s.value); };
    cat.parentNode.insertBefore(s, cat.nextSibling);
  });
  if (LIGA.fatFora.length) $('fx-lista').insertAdjacentHTML('beforeend', '<p class="liga-txt">' + LIGA.fatFora.map(function (x) { return esc(x.desc); }).join(', ') + ': fatura de cartão se paga em <button type="button" class="link" onclick="goFPid(\'f-apagar\')">A pagar</button> ou em <button type="button" class="link" onclick="goFPid(\'f-contas\')">Contas</button>, para não contar duas vezes.</p>');
  return r;
};

// ---------- Investimentos ----------
LIGA.lancsInv = function (cat) { return lancamentos.filter(function (l) { return LIGA.vale(l) && l.status !== 'Pendente' && anCat(l) === cat; }); };
LIGA.invAtual = function (iv) { return iv.cat ? LIGA.cent(vNum(iv.base) + LIGA.mov(LIGA.lancsInv(iv.cat)).liq) : vNum(iv.valor); };
LIGA.atualizarInv = function () { investimentos.forEach(function (iv) { if (iv.cat) iv.valor = LIGA.invAtual(iv); }); };
LIGA.totalInv = function () { return investimentos.reduce(function (s, iv) { return s + LIGA.invAtual(iv); }, 0); };
LIGA.RXI = /invest|constru|caixinha|reserva|poupan|guardad/i;
LIGA.catsSoltas = function () {
  var ja = LIGA.cats(), v = {};
  lancamentos.forEach(function (l) { var k = anCat(l); if (LIGA.vale(l) && ja.indexOf(k) < 0 && LIGA.RXI.test(k)) (v[k] = v[k] || []).push(l); });
  return Object.keys(v).map(function (k) { return { cat: k, m: LIGA.mov(v[k]), n: v[k].length }; });
};
LIGA.txtMov = function (cat) { var m = LIGA.mov(LIGA.lancsInv(cat)); return 'Desde 01/12/2026 você guardou <b>' + fmtCent(m.guardou) + '</b>' + (m.tirou ? ' e tirou <b>' + fmtCent(m.tirou) + '</b>' : '') + ' nesta categoria.'; };
LIGA.ligarInv = function (id, cat) {
  var iv = id ? investimentos.find(function (x) { return x.id === id; }) : null; if (id && !iv) return;
  var usadas = investimentos.filter(function (x) { return x !== iv; }).map(function (x) { return x.cat; }), v = {};
  var ops = [['', iv ? '(não ligar: valor digitado à mão)' : '(escolher)']].concat(anTodasCats().concat(categorias.map(function (c) { return c.nome; })).filter(function (k) { if (v[k] || usadas.indexOf(k) >= 0) return false; v[k] = 1; return true; }).map(function (k) { return [k, k]; }));
  var campos = [{ id: 'c', rot: 'Categoria dos lançamentos', ops: ops, valor: cat || (iv && iv.cat) || '', larga: true }, { id: 'h', rot: 'Quanto tem guardado hoje (R$)', tipo: 'valor', valor: iv ? LIGA.invAtual(iv) : '', larga: true }];
  if (!iv) campos.unshift({ id: 'n', rot: 'Nome do investimento', valor: cat || '', larga: true });
  LIGA.form({ titulo: iv ? 'Ligar “' + iv.nome + '” aos lançamentos' : 'Novo investimento ligado', campos: campos,
    texto: 'Cada <b>saída</b> nesta categoria soma no investimento e cada <b>entrada</b> desconta. A partir de dezembro de 2026, ela aparece como <b>Guardado</b>, e não como gasto. Digite o valor que está no banco agora.',
    mudou: function (r) { $('lg-nota').innerHTML = r.c ? LIGA.txtMov(r.c) + ' Já está dentro do valor de hoje, então nada soma duas vezes.' : ''; } },
  function (r) {
    if (!iv && (!r.n.trim() || !r.c)) return 'Preencha o nome e a categoria.'; if ($('lg-h').value === '') return 'Digite quanto tem guardado hoje.';
    var o = r.c ? { cat: r.c, base: LIGA.cent(r.h - LIGA.mov(LIGA.lancsInv(r.c)).liq), desde: LIGA.CORTE, valor: r.h } : { cat: '', base: 0, desde: '', valor: r.h }, p;
    if (iv) p = DB.update('investimentos', iv.id, o).then(function (ok) { if (ok) Object.assign(iv, o); return ok; });
    else { o = Object.assign({ nome: r.n.trim(), tipo: 'Renda fixa', rend: 0, venc: '' }, o); p = DB.save('investimentos', o).then(function (nid) { if (nid) { o.id = nid; investimentos.push(o); } return !!nid; }); }
    return p.then(function (ok) { if (!ok) return LIGA.SEM; toast(r.c ? 'Investimento ligado' : 'Ligação desfeita'); LIGA.tudo(); renderInvest(); });
  });
};
var _ligaInv = renderInvest; renderInvest = function () {
  LIGA.atualizarInv(); _ligaInv.apply(this, arguments);
  var list = $('invest-list'); if (!list) return;
  if (investimentos.length) investimentos.forEach(function (iv, i) {
    var card = list.children[i]; if (!card) return;
    var L = iv.cat ? LIGA.lancsInv(iv.cat).slice().sort(function (a, b) { return a.data < b.data ? 1 : -1; }) : [], bts = card.children[1], b = document.createElement('button');
    b.type = 'button'; b.className = 'btn btn-sm'; b.textContent = iv.cat ? 'Mudar ligação' : 'Ligar aos lançamentos'; b.onclick = function () { LIGA.ligarInv(iv.id); }; bts.insertBefore(b, bts.firstChild);
    if (!iv.cat) return;
    bts.insertAdjacentHTML('beforebegin', '<p class="liga-txt" style="padding:0 14px">Ligado a “' + esc(iv.cat) + '”. ' + LIGA.txtMov(iv.cat) + '</p>');
    if (L.length) card.children[card.children.length - 1].insertAdjacentHTML('afterbegin', '<table class="tab"><thead><tr><th>Data</th><th>Lançamento</th><th class="n">Valor</th></tr></thead><tbody>' + L.slice(0, 12).map(function (l) { var g = l.tipo === 'Saida'; return '<tr><td>' + LANC.dia(LANC.iso(l)) + '</td><td>' + esc(l.desc) + ' <span class="badge ' + (g ? 'bg' : 'ba') + '">' + (g ? 'Guardou' : 'Tirou') + '</span></td><td class="n">' + (g ? '+ ' : '− ') + fmtCent(l.valor) + '</td></tr>'; }).join('') + '</tbody></table>');
  });
  var S = LIGA.catsSoltas(), el = $('liga-soltas'); if (!el) { el = document.createElement('div'); el.id = 'liga-soltas'; list.closest('.page').insertBefore(el, list.closest('.panel')); }
  el.innerHTML = S.map(function (s, i) {
    return '<div class="panel liga-av"><div><b>' + esc(s.cat) + '</b> ainda conta como gasto: ' + fmtCent(Math.abs(s.m.liq)) + ' desde dezembro. É dinheiro guardado?</div><button type="button" class="btn btn-p btn-sm" data-solta="' + i + '">Ligar a um investimento</button></div>';
  }).join('');
  [].forEach.call(el.querySelectorAll('[data-solta]'), function (b) { b.onclick = function () { LIGA.escolherInv(S[+b.dataset.solta].cat); }; });
};
LIGA.escolherInv = function (cat) {
  var livres = investimentos.filter(function (i) { return !i.cat; }); if (!livres.length) { LIGA.ligarInv(null, cat); return; }
  LIGA.form({ titulo: 'Onde fica “' + cat + '”?', botao: 'Continuar', campos: [{ id: 'q', rot: 'Investimento', larga: true, valor: '', ops: [['', 'Criar um investimento novo']].concat(livres.map(function (i) { return [i.id, i.nome + ' (' + fmtCent(i.valor) + ')']; })) }] },
    function (r) { setTimeout(function () { LIGA.ligarInv(r.q || null, cat); }, 0); });
};
// Editar o valor de um investimento ligado corrige a base; os lançamentos continuam somando em cima
salvarEditInvest = function () {
  var id = $('eiv-id').value, iv = investimentos.find(function (x) { return x.id === id; }); if (!iv) return;
  var nome = ($('eiv-nome').value || '').trim(), v = LIGA.cent(parseFloat($('eiv-valor-novo').value) || 0), ant = LIGA.invAtual(iv), mot = ($('eiv-motivo').value || '').trim(), mudou = Math.abs(v - ant) >= 0.01;
  if (!nome || v < 0) { aviso('Preencha nome e valor.'); return; }
  if (mudou && !mot) { aviso('Informe o motivo da mudança de valor.'); return; }
  var h = (iv.historico || []).slice(); if (mudou) h.push({ data: hojeStr, tipo: v >= ant ? 'entrada' : 'saida', tipoMov: $('eiv-tipo-mov').value || 'entrada', valorAnt: ant, valorNovo: v, motivo: mot, obs: ($('eiv-obs').value || '').trim() });
  var o = { nome: nome, tipo: $('eiv-tipo').value, valor: v, rend: parseFloat($('eiv-rend').value) || 0, venc: getDateVal('eiv-venc'), historico: h };
  if (iv.cat) o.base = LIGA.cent(v - LIGA.mov(LIGA.lancsInv(iv.cat)).liq);
  DB.update('investimentos', id, o).then(function (ok) { if (!ok) { aviso(LIGA.SEM); return; } Object.assign(iv, o); closeM('m-edit-invest'); toast('Investimento atualizado!'); renderInvest(); });
};
delInvest = async function (id) {
  var iv = investimentos.find(function (i) { return i.id === id; }); if (!iv) return;
  if (!await confirmar('Excluir o investimento “' + iv.nome + '”?' + (iv.cat ? '\n\nOs lançamentos de “' + iv.cat + '” continuam, mas voltam a contar como gasto desde dezembro de 2026.' : ''), 'Excluir')) return;
  if (!await DB.delete('investimentos', id)) { aviso(LIGA.SEM); return; }
  investimentos = investimentos.filter(function (i) { return i.id !== id; }); toast('Excluído.'); renderInvest(); loadFDash();
};

// ---------- Metas: podem seguir o valor de um investimento ----------
var _ligaMeta = metaAtual; metaAtual = function (m) {
  if (String(m.cat || '').indexOf('inv:') !== 0) return _ligaMeta(m);
  var iv = investimentos.find(function (i) { return 'inv:' + i.id === m.cat; }); return iv ? LIGA.invAtual(iv) : Number(m.atual || 0);
};
var _ligaMetaL = metaLigar; metaLigar = function (id) {
  _ligaMetaL(id); var s = $('ml-c'), m = metasFin.find(function (x) { return x.id === id; }); if (!s || !m || !investimentos.length) return;
  s.insertAdjacentHTML('beforeend', '<optgroup label="Valor de um investimento">' + investimentos.map(function (i) { return '<option value="inv:' + LIGA.attr(i.id) + '">' + esc(i.nome) + '</option>'; }).join('') + '</optgroup>');
  if (String(m.cat || '').indexOf('inv:') === 0) { s.value = m.cat; s.dispatchEvent(new Event('change')); }
};

// ---------- Patrimônio: contas, investimentos e dívidas entram na conta ----------
LIGA.dividas = function () {
  var p = 0; parceladas.forEach(function (x) { (x.parcelas || []).forEach(function (a, i) { if (a.status !== 'Pago' && a.data >= LIGA.CORTE && !LIGA.deOrigem('parc:' + x.id + ':' + i)) p += vNum(a.valor); }); });
  return p + LIGA.faturasAbertas().reduce(function (s, F) { return s + F.falta; }, 0);
};
LIGA.emContas = function () { return contas.reduce(function (s, c) { return s + (c.tipo === 'Investimento' && investimentos.length ? 0 : contaSaldo(c)); }, 0); };
LIGA.pat = function () {
  var tem = function (L, k) { return L.some(function (a) { return a.cat === k; }); }, g = G.finPat || {}, liga = function (k, pad) { return typeof g[k] === 'boolean' ? g[k] : pad; };
  return [{ k: 'contas', n: 'Saldo das contas', v: LIGA.emContas(), on: liga('contas', !tem(ativos, 'Dinheiro')), dup: tem(ativos, 'Dinheiro') && 'Você já digitou dinheiro em Ativos.' },
    { k: 'inv', n: 'Investimentos', v: LIGA.totalInv(), on: liga('inv', !tem(ativos, 'Investimento')), dup: tem(ativos, 'Investimento') && 'Você já digitou investimento em Ativos.' },
    { k: 'div', n: 'Faturas e parcelas a pagar', v: -LIGA.dividas(), on: liga('div', !tem(passivos, 'Cartao')), dup: tem(passivos, 'Cartao') && 'Você já digitou cartão em Passivos.' }];
};
LIGA.patMarca = function (k, on) { G.finPat = Object.assign({}, G.finPat); LIGA.pat().forEach(function (x) { G.finPat[x.k] = x.on; }); G.finPat[k] = on; DB.setUser(G.user.uid, { finPat: G.finPat }).catch(function () {}); renderPatrimonio(); };
var _ligaPat = renderPatrimonio; renderPatrimonio = function () {
  _ligaPat.apply(this, arguments); var pl = $('pat-liq'); if (!pl || !dataLoaded) return;
  var P = LIGA.pat(), sinal = function (v) { return (v < 0 && !FIN.oculto ? '− ' : '') + fmtCent(Math.abs(v)); };
  var liq = ativos.reduce(function (s, a) { return s + vNum(a.valor); }, 0) - passivos.reduce(function (s, a) { return s + vNum(a.valor); }, 0) + P.reduce(function (s, x) { return s + (x.on ? x.v : 0); }, 0);
  pl.textContent = sinal(liq); pl.style.color = liq >= 0 ? '#5dd4a0' : '#f87171';
  var el = $('liga-pat'); if (!el) { el = document.createElement('div'); el.id = 'liga-pat'; el.className = 'panel'; pl.parentNode.parentNode.insertBefore(el, pl.parentNode); }
  el.innerHTML = '<div class="ph"><div class="pt">Calculado pelo app</div></div>' + P.map(function (x) { return '<label class="liga-li"><input type="checkbox"' + (x.on ? ' checked' : '') + ' onchange="LIGA.patMarca(\'' + x.k + '\',this.checked)"><span>' + x.n + (x.dup ? '<small>' + x.dup + ' Marque só se não for o mesmo valor.</small>' : '') + '</span><b class="' + (x.v < 0 ? 'tv-n' : 'tv-p') + '">' + sinal(x.v) + '</b></label>'; }).join('');
};

// ---------- Editar: forma ou banco fora da lista não pode trocar sozinho ----------
var _ligaEdit = abrirEditLanc; abrirEditLanc = function (id) {
  var tr = lancamentos.find(function (x) { return x.id === id; }); if (tr && tr.transf) { aviso('Este lançamento tem duas pontas, uma em cada banco.\n\nPara corrigir, exclua e registre de novo. As duas pontas saem juntas.'); return; }
  _ligaEdit(id); var l = lancamentos.find(function (x) { return x.id === id; }); if (!l) return;
  $('el-cat').innerHTML = LIGA.opCat(l.cat).slice(1).map(function (o) { return '<option value="' + LIGA.attr(o[0]) + '">' + esc(o[1]) + '</option>'; }).join('');
  [['el-forma', l.forma, '(sem forma)'], ['el-inst', l.inst, '(sem banco)'], ['el-cat', l.cat, '(sem categoria)'], ['el-st', l.status, '(sem situação)']].forEach(function (c) {
    var s = $(c[0]), v = c[1] || ''; if (!s) return;
    if (![].some.call(s.options, function (o) { return o.value === v; })) s.insertAdjacentHTML('afterbegin', '<option value="' + LIGA.attr(v) + '">' + esc(v || c[2]) + '</option>');
    s.value = v;
  });
};

// ---------- Tudo carregado antes de calcular ----------
var _ligaLoad = loadAllData; loadAllData = function () {
  if (!G.user) return Promise.resolve();
  return Promise.all([DB.getAll('investimentos'), DB.getAll('apagar'), DB.getAll('receber'), _ligaLoad.apply(this, arguments)]).then(function (r) { investimentos = r[0]; apagar = r[1]; receber = r[2]; LIGA.atualizarInv(); });
};
