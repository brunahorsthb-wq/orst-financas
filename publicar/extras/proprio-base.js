/* ORST Finanças (endereço próprio) — carregado logo depois do orst-base.js, na entrada e no Finanças.
 * Uso sem internet, saída segura e menu de baixo. Não existe no Hub. */
var FIN = { pend: 0, falhou: false, sinc: 'orst_fin_sinc', limpar: 'orst_fin_limpar', cad: 'orst_fin_cad', ancora: location.hash.slice(1), app: !!document.getElementById('sis-financas') };
FIN.ler = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
FIN.gravar = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} };

// Hoje pelo relógio do aparelho. A base usa o horário mundial, que depois das 21h já é amanhã
hojeStr = hoje.getFullYear() + '-' + String(hoje.getMonth() + 1).padStart(2, '0') + '-' + String(hoje.getDate()).padStart(2, '0');

// ---------- Cópia dos dados no aparelho ----------
// Se a saída anterior não conseguiu apagar a cópia (outra aba aberta), apaga agora, antes de usar
(function () {
  var antes = FIN.ler(FIN.limpar) ? db.clearPersistence().then(function () { FIN.gravar(FIN.limpar, null); }).catch(function () {}) : null;
  // Só o Finanças guarda a cópia. Uma aba parada no login, sem usuário, faria a leitura das outras abas ser recusada
  function ligar() {
    if (!FIN.app) return;
    db.enablePersistence({ synchronizeTabs: true }).catch(function (e) { console.warn('Sem cópia no aparelho:', e && e.code); });
    if (!navigator.onLine) db.disableNetwork();
  }
  // Tudo que o app pedir ao banco espera a limpeza terminar
  FIN.pronto = antes ? antes.then(ligar) : (ligar(), Promise.resolve());
})();

// Gravação: com internet, espera a nuvem confirmar. Sem internet (ou muito lenta), fica guardada no aparelho e sobe depois.
FIN.confirma = function (p) {
  FIN.pend++; FIN.pintar();
  var acabou = false, seguiu = false;
  var real = p.then(function () { return true; }, function (e) {
    console.error('Gravação recusada', e);
    if (seguiu) aviso('Uma alteração não foi aceita pela nuvem e foi desfeita. Confira seus lançamentos.');
    return false;
  }).then(function (ok) { acabou = true; FIN.pend--; FIN.pintar(); return ok; });
  var espera = new Promise(function (r) { setTimeout(function () { if (!acabou) { seguiu = true; r(true); } }, navigator.onLine ? 5000 : 0); });
  return Promise.race([real, espera]);
};
DB.save = function (col, data) {
  return FIN.pronto.then(function () {
    var ref = userCol(col).doc();
    return FIN.confirma(ref.set(Object.assign({}, data, { _ts: firebase.firestore.FieldValue.serverTimestamp() }))).then(function (ok) { return ok ? ref.id : null; });
  }).catch(function (e) { console.error('DB.save', col, e); return null; });
};
DB.update = function (col, id, data) {
  return FIN.pronto.then(function () { return FIN.confirma(userCol(col).doc(id).update(data)); }).catch(function (e) { console.error('DB.update', col, e); return false; });
};
DB.delete = function (col, id) {
  return FIN.pronto.then(function () { return FIN.confirma(userCol(col).doc(id).delete()); }).catch(function (e) { console.error('DB.delete', col, e); return false; });
};
DB.getAll = function (col, ordem) {
  return FIN.pronto.then(function () {
    var q = userCol(col); if (ordem) q = q.orderBy(ordem, 'desc');
    return q.get();
  }).then(function (s) {
    if (col === 'lancamentos') {
      FIN.doAparelho = !!(s.metadata && s.metadata.fromCache);
      if (!FIN.doAparelho) FIN.gravar(FIN.sinc, String(Date.now()));
      FIN.falhou = FIN.doAparelho && !FIN.ler(FIN.sinc);
      FIN.pintar();
    }
    return s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); });
  }).catch(function (e) { console.error('DB.getAll', col, e); FIN.falhou = true; FIN.pintar(); return []; });
};
// "Não existe" vindo só do aparelho não vale: senão o cadastro seria recriado como novo
DB.getUser = function (uid) {
  return FIN.pronto.then(function () { return db.collection('users').doc(uid).get(); }).then(function (s) {
    if (!s.exists && s.metadata && s.metadata.fromCache) throw new Error('Sem internet');
    var d = s.exists ? s.data() : null;
    if (d) FIN.gravar(FIN.cad, JSON.stringify({ uid: uid, role: d.role || 'free', name: d.name || '', avatarUrl: d.avatarUrl || '', guiaVisto: true }));
    return d;
  }).catch(function (e) {
    var c = null; try { c = JSON.parse(FIN.ler(FIN.cad)); } catch (x) {}
    if (c && c.uid === uid) return c;
    throw e;
  });
};

// ---------- Faixa de aviso ----------
FIN.quando = function () {
  var t = +FIN.ler(FIN.sinc); if (!t) return '';
  var d = new Date(t), h = new Date(), hora = d.toTimeString().slice(0, 5).replace(':', 'h');
  return (d.toDateString() === h.toDateString() ? 'hoje' : d.toLocaleDateString('pt-BR')) + ', ' + hora;
};
FIN.pintar = function () {
  var app = document.getElementById('app'); if (!app) return;
  var el = document.getElementById('fin-faixa');
  if (!el) { el = document.createElement('div'); el.id = 'fin-faixa'; el.setAttribute('role', 'status'); var tb = app.querySelector('.topbar'); tb.parentNode.insertBefore(el, tb.nextSibling); }
  var off = !navigator.onLine, t = '';
  if (off || FIN.doAparelho || FIN.falhou) {
    t = off ? 'Sem internet. ' : 'Conexão com a nuvem falhou. ';
    t += FIN.falhou ? 'Ainda não há dados salvos neste aparelho: os valores vazios não são os reais.' : (FIN.quando() ? 'Dados de ' + FIN.quando() + '.' : '');
  }
  if (FIN.pend && (off || FIN.doAparelho)) t += ' Há alterações esperando para subir.';
  if (el.textContent !== t) el.textContent = t;
  el.style.display = t ? '' : 'none';
};
FIN.temPendente = function () {
  return Promise.race([db.waitForPendingWrites().then(function () { return false; }), new Promise(function (r) { setTimeout(function () { r(true); }, navigator.onLine ? 4000 : 700); })]).catch(function () { return false; });
};
window.addEventListener('offline', function () { FIN.pronto.then(function () { db.disableNetwork(); }); FIN.pintar(); });
window.addEventListener('online', function () {
  FIN.pronto.then(function () { return db.enableNetwork(); }).then(function () { return db.waitForPendingWrites(); }).then(function () { if (FIN.voltou) FIN.voltou(); }).catch(function () {});
  FIN.pintar();
});
// Alterações feitas sem internet antes de fechar o app também contam como pendentes
FIN.pronto.then(function () { return FIN.temPendente(); }).then(function (sim) {
  if (!sim) return; FIN.pend++; FIN.pintar();
  db.waitForPendingWrites().then(function () { FIN.pend--; FIN.pintar(); }).catch(function () {});
});

// ---------- Sair: apaga a cópia deste aparelho ----------
doLogout = async function () {
  if (!FIN.app) { location.href = 'financas.html#sair'; return; }   // é lá que ficam a cópia e as alterações pendentes
  if (await FIN.temPendente()) {
    if (!await confirmar('Há alterações que ainda não subiram para a nuvem. Se sair agora, elas serão perdidas.\n\nO melhor é conectar à internet e sair depois.', 'Sair e perder')) return;
  }
  _saindo = true;
  FIN.gravar(FIN.limpar, '1'); FIN.gravar(FIN.sinc, null); FIN.gravar(FIN.cad, null);
  try { await db.terminate(); await db.clearPersistence(); FIN.gravar(FIN.limpar, null); } catch (e) { console.warn('A cópia será apagada na próxima abertura', e && e.code); }
  try { await auth.signOut(); } catch (e) {}
  location.replace('index.html');
};

// ---------- Menu de baixo ----------
FIN.novo = function () { if ($('m-lanc')) { $('nl-tipo').value = 'Saida'; openM('m-lanc'); } else location.href = 'financas.html#novo'; };
FIN.menu = function () { if ($('mob-drawer-fin')) abrirMobSidebar('fin'); else location.href = 'financas.html#menu'; };
