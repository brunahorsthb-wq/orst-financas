/* ORST Finanças (endereço próprio) — dinheiro que muda de lugar entre os próprios bancos.
 * Cada transferência grava duas pontas (saída num banco, entrada no outro) com o mesmo código em "transf".
 * As duas mexem no saldo das contas e nenhuma conta como ganho nem gasto. */
var TRANSF = { OP: '__entre', n: 0 };
TRANSF.novoId = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
TRANSF.ops = function () { return LIGA.opInst().filter(function (o) { return o[0] !== 'Pix'; }); };
TRANSF.conta = function (inst) { return contas.find(function (c) { return inst && (c.inst || c.nome) === inst; }) || contas.find(function (c) { return inst && c.nome === inst; }); };
// Conta com saldo digitado à mão não é calculada pelos lançamentos: ajusta o número dela
TRANSF.mexer = function (inst, v) { var c = TRANSF.conta(inst); if (!c || c.dataBase) return Promise.resolve(true); var s = LIGA.cent(Number(c.saldo || 0) + v); return DB.update('contas', c.id, { saldo: s }).then(function (ok) { if (ok) c.saldo = s; return ok; }); };
TRANSF.ponta = function (id, data, tipo, inst, outro, v) { return { data: data, tipo: tipo, cat: 'Transferencia', valor: v, desc: tipo === 'Saida' ? (inst === 'Dinheiro' ? 'Depósito em ' : 'Para ') + outro : (outro === 'Dinheiro' ? 'Depósito em dinheiro' : 'De ' + outro), forma: 'Transferencia', inst: inst, status: 'Pago', transf: id }; };
TRANSF.gravar = async function (data, de, para, v) {
  var id = TRANSF.novoId(), a = TRANSF.ponta(id, data, 'Saida', de, para, v), b = TRANSF.ponta(id, data, 'Entrada', para, de, v);
  if (!await LIGA.lancar(a)) return false;
  if (!await LIGA.lancar(b)) { if (await DB.delete('lancamentos', a.id)) lancamentos = lancamentos.filter(function (l) { return l.id !== a.id; }); return false; }
  await TRANSF.mexer(de, -v); await TRANSF.mexer(para, v); return true;
};
TRANSF.pares = function () {
  var g = {}; lancamentos.forEach(function (l) { if (l.transf) (g[l.transf] = g[l.transf] || { id: l.transf, L: [] }).L.push(l); });
  return Object.keys(g).map(function (k) { var x = g[k]; x.s = x.L.find(function (l) { return l.tipo === 'Saida'; }); x.e = x.L.find(function (l) { return l.tipo === 'Entrada'; }); x.v = vNum(x.L[0].valor); x.data = LANC.iso(x.L[0]); return x; }).sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : 0; });
};
TRANSF.excluir = async function (id) {
  var x = TRANSF.pares().find(function (p) { return p.id === id; }); if (!x) return;
  if (!await confirmar('Excluir esta transferência de ' + fmtCent(x.v) + '?' + (x.L.length > 1 ? '\n\nSai dos dois bancos, e os saldos voltam ao que eram.' : ''), 'Excluir')) return;
  for (var i = 0; i < x.L.length; i++) {
    var l = x.L[i]; if (!await DB.delete('lancamentos', l.id)) { aviso(LIGA.SEM); break; }
    lancamentos = lancamentos.filter(function (q) { return q.id !== l.id; }); if (!l.extId) await TRANSF.mexer(l.inst, l.tipo === 'Saida' ? vNum(l.valor) : -vNum(l.valor));
  }
  LIGA.tudo(); TRANSF.render();
};

// ---------- Importação: uma ponta em cada extrato ----------
TRANSF.solta = function (o, inst) { var t = Date.parse(o.data); return TRANSF.pares().find(function (p) { var l = p.L[0]; return p.L.length === 1 && l.tipo !== o.tipo && LANC.chave(l.inst) !== LANC.chave(inst) && Math.abs(p.v - o.valor) < 0.01 && Math.abs(Date.parse(p.data) - t) <= 3 * 864e5; }); };
TRANSF.pareceMinha = function (o, inst) { var n = fxNorm(G.name); return !!TRANSF.solta(o, inst) || (n.split(' ').length > 1 && fxNorm(o.desc).indexOf(n) >= 0); };
TRANSF.marcar = function (l, inst) { var p = TRANSF.solta(l, inst); l.cat = 'Transferencia'; l.forma = 'Transferencia'; l.transf = p ? p.id : TRANSF.novoId(); };
TRANSF.completar = function (id) {
  var x = TRANSF.pares().find(function (p) { return p.id === id; }); if (!x || x.L.length !== 1) return; var l = x.L[0], saiu = l.tipo === 'Saida';
  LIGA.form({ titulo: saiu ? 'Para onde foi?' : 'De onde veio?', texto: fmtCent(x.v) + (saiu ? ' saiu do ' : ' entrou no ') + esc(l.inst) + ' em ' + LANC.dia(x.data) + '.', campos: [{ id: 'i', rot: saiu ? 'Banco que recebeu' : 'Banco de onde saiu', ops: TRANSF.ops().filter(function (o) { return o[0] !== l.inst; }), larga: true }] }, function (r) {
    if (!r.i) return 'Escolha o banco.'; return LIGA.lancar(TRANSF.ponta(id, x.data, saiu ? 'Entrada' : 'Saida', r.i, l.inst, x.v)).then(function (ok) { if (!ok) return LIGA.SEM; return TRANSF.mexer(r.i, saiu ? x.v : -x.v).then(function () { LIGA.tudo(); TRANSF.render(); toast('Transferência completa'); }); });
  });
};

// ---------- Tela ----------
TRANSF.montar = function () {
  $('page-f-fixos').insertAdjacentHTML('beforebegin', '<div class="page" id="page-f-transf"><form class="panel" id="tf-form" novalidate><div class="ph"><div class="pt">Registrar</div></div><div class="fgrid"><div class="fg2"><label class="fl2" for="tf-de">Saiu de</label><select class="fsel" id="tf-de"></select><div id="tf-saldo" class="liga-txt"></div></div><div class="fg2"><label class="fl2" for="tf-data">Data</label><input type="date" class="fi2" id="tf-data"></div></div>' +
    '<div id="tf-linhas"></div><button type="button" class="link" id="tf-mais">Adicionar outro banco</button><div class="liga-txt" id="tf-tot" role="status"></div><div class="liga-err" id="tf-err" role="alert"></div><div class="mf"><button class="btn btn-p" id="tf-ok">Registrar</button></div></form>' +
    '<div class="panel liga-av manual"><div><b>Recebeu em dinheiro?</b> Primeiro lance a entrada em Dinheiro. Depois registre aqui o depósito, saindo de Dinheiro.</div><button type="button" class="btn btn-sm" id="tf-receb">Lançar o recebimento</button></div><div class="panel"><div class="ph"><div class="pt" id="tf-tit">Últimas transferências</div></div><div id="tf-lista"></div></div></div>');
  // A transferência antiga, dentro de Contas, contava como ganho e gasto: dá lugar a esta tela
  var v = $('tr-orig').closest('.panel'); v.style.display = 'none'; v.insertAdjacentHTML('afterend', '<div class="panel liga-av manual"><div><b>Transferência entre contas</b><br>Depósito, Pix ou TED de um banco seu para outro.</div><button type="button" class="btn btn-sm" onclick="goFPid(\'f-transf\')">Entre meus bancos</button></div>');
  $('tf-mais').onclick = function () { TRANSF.linha(); };
  $('tf-form').addEventListener('input', TRANSF.conta2); $('tf-form').addEventListener('change', TRANSF.conta2);
  $('tf-linhas').addEventListener('click', function (e) { var b = e.target.closest('[data-tira]'); if (b) { b.closest('.tf-l').remove(); TRANSF.conta2(); } });
  $('tf-receb').onclick = function () { FIN.novo(); $('nl-tipo').value = 'Entrada'; AVALIA.tocou['nl-tipo'] = 1; AVALIA.catsLanc(''); AVALIA.notaLanc(); };
  $('tf-lista').addEventListener('click', function (e) { var b = e.target.closest('[data-tx]'), c = e.target.closest('[data-tc]'); if (b) TRANSF.excluir(b.dataset.tx); if (c) TRANSF.completar(c.dataset.tc); });
  $('tf-form').onsubmit = TRANSF.salvar;
};
TRANSF.linha = function () {
  var i = ++TRANSF.n; $('tf-linhas').insertAdjacentHTML('beforeend', '<div class="tf-l"><div><label class="fl2" for="tf-p' + i + '">Foi para</label><select class="fsel" id="tf-p' + i + '" data-para>' + TRANSF.ops().map(function (o) { return '<option value="' + LIGA.attr(o[0]) + '">' + esc(o[1]) + '</option>'; }).join('') + '</select></div><div><label class="fl2" for="tf-v' + i + '">Valor (R$)</label><input type="number" step="0.01" min="0" inputmode="decimal" class="fi2" id="tf-v' + i + '" data-val></div>' + (document.querySelector('.tf-l') ? '<button type="button" class="btn btn-sm" data-tira>Tirar</button>' : '<span></span>') + '</div>');
};
TRANSF.ler = function () { return [].map.call(document.querySelectorAll('.tf-l'), function (d) { return { d: d, para: d.querySelector('[data-para]').value, v: LIGA.cent(parseFloat(d.querySelector('[data-val]').value) || 0) }; }); };
TRANSF.conta2 = function () {
  var L = TRANSF.ler(), t = L.reduce(function (s, x) { return s + x.v; }, 0), de = $('tf-de').value, c = TRANSF.conta(de); $('tf-err').textContent = '';
  $('tf-saldo').textContent = c ? 'Saldo no app: ' + fmt(contaSaldo(c)) : de ? 'Sem conta cadastrada: cadastre em Contas para acompanhar o saldo.' : '';
  $('tf-tot').innerHTML = t ? 'Total: <b>' + fmtCent(t) + '</b>' + (c ? '. Fica no ' + esc(de) + ': <b>' + fmt(contaSaldo(c) - t) + '</b>' : '') : '';
};
TRANSF.salvar = async function (e) {
  e.preventDefault(); var b = $('tf-ok'); if (b.disabled) return; var de = $('tf-de').value, data = $('tf-data').value, L = TRANSF.ler().filter(function (x) { return x.para || x.v; }), err = '';
  if (!de) err = 'Escolha de onde saiu.'; else if (!data || data < LIGA.CORTE) err = 'Use uma data a partir de 01/12/2026.'; else if (!L.length) err = 'Escolha para onde foi e o valor.';
  else L.forEach(function (x) { if (!x.para) err = 'Escolha para onde foi.'; else if (x.v <= 0) err = 'Digite o valor de ' + x.para + '.'; else if (x.para === de) err = 'O banco de saída e o de entrada são o mesmo.'; });
  if (err) { $('tf-err').textContent = err; return; }
  b.disabled = true; var ok = 0; try { for (; ok < L.length; ok++) { if (!await TRANSF.gravar(data, de, L[ok].para, L[ok].v)) break; L[ok].d.remove(); } } finally { b.disabled = false; }
  LIGA.tudo(); if (ok < L.length) { TRANSF.render(); $('tf-err').textContent = LIGA.SEM + ' O que falta continua aqui.'; return; }
  // Depositou num banco só? O próximo passo costuma ser mandar dele para os outros
  $('tf-linhas').innerHTML = ''; TRANSF.render(); $('tf-de').value = L.length === 1 && de === 'Dinheiro' ? L[0].para : ''; TRANSF.conta2(); toast(ok === 1 ? 'Transferência registrada' : ok + ' transferências registradas');
};
TRANSF.render = function () {
  if (!$('page-f-transf') || !dataLoaded) return; var s = $('tf-de'), a = s.value; s.innerHTML = TRANSF.ops().map(function (o) { return '<option value="' + LIGA.attr(o[0]) + '">' + esc(o[1]) + '</option>'; }).join(''); s.value = a;
  if (!$('tf-data').value) $('tf-data').value = hojeStr; if (!document.querySelector('.tf-l')) TRANSF.linha(); TRANSF.conta2();
  var L = TRANSF.pares(); $('tf-tit').textContent = 'Últimas transferências (' + L.length + ')';
  $('tf-lista').innerHTML = L.length ? '<div class="tab-rol"><table class="tab"><thead><tr><th>Data</th><th>De e para</th><th class="n">Valor</th><th><span class="so">Opções</span></th></tr></thead><tbody>' + L.slice(0, 30).map(function (x) { return '<tr><td>' + LANC.dia(x.data) + '</td><td>' + (x.s && x.e ? '<b>' + esc(x.s.inst) + '</b> para <b>' + esc(x.e.inst) + '</b>' : '<b>' + esc(x.L[0].inst) + '</b> <button type="button" class="link" data-tc="' + LIGA.attr(x.id) + '">' + (x.s ? 'Dizer para onde foi' : 'Dizer de onde veio') + '</button>') + '</td><td class="n">' + fmtCent(x.v) + '</td><td class="n"><button type="button" class="btn btn-sm" data-tx="' + LIGA.attr(x.id) + '">Excluir</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="liga-txt">Nenhuma transferência ainda.</p>';
};
