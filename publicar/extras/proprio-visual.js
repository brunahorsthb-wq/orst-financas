/* ORST Finanças (endereço próprio) — ícones de linha e a espiral da marca. Carregado na entrada e no Finanças. */
FIN.I = {
  inicio: '<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>', lista: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>', agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 2v5M16 2v5"/>',
  cartao: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>', banco: '<path d="M3 9l9-6 9 6zM5 9v9M10 9v9M14 9v9M19 9v9M3 21h18"/>', parcelas: '<path d="M12 3l9 5-9 5-9-5zM3 13l9 5 9-5"/>', alvo: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>',
  desce: '<path d="M12 4v13M6 11l6 6 6-6M5 21h14"/>', sobe: '<path d="M12 17V4M6 10l6-6 6 6M5 21h14"/>', invest: '<path d="M3 17l6-6 4 4 8-9M15 6h6v6"/>', barras: '<path d="M4 21V11M10 21V4M16 21v-7M21 21H3"/>', casa: '<path d="M4 21V8l8-5 8 5v13zM10 21v-6h4v6"/>',
  etiqueta: '<path d="M3 3h9l9 9-9 9-9-9zM8 8h.01"/>', troca: '<path d="M4 8h15l-4-4M20 16H5l4 4"/>', nota: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>', certo: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>', baixo: '<path d="M6 9l6 6 6-6"/>',
  nuvem: '<path d="M12 15V4M7 9l5-5 5 5M4 15v5h16v-5"/>', pessoa: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>', sair: '<path d="M9 3H4v18h5M15 7l5 5-5 5M20 12H9"/>', estrela: '<path d="M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.2L12 17l-5.600 3.100 1.200-6.200L3 9.600l6.300-.8z"/>', escudo: '<path d="M12 3l8 3v6c0 5-3.500 8-8 9-4.500-1-8-4-8-9V6z"/>'
};
FIN.ic = function (k) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + (FIN.I[k] || FIN.I.lista) + '</svg>'; };
FIN.espiral = (function () {
  var s = '';
  for (var k = 0; k < 20; k++) {
    var a0 = k * Math.PI / 10, g = 1.5 + (k * 7 % 5) * 0.17, R = 150 + (k * 11 % 7) * 8, d = '', x, y;
    for (var j = 0; j <= 26; j++) { var u = j / 26, r = 58 + (R - 58) * Math.pow(u, 1.15), a = a0 + g * u; x = (200 + r * Math.cos(a)).toFixed(1); y = (200 + r * Math.sin(a)).toFixed(1); d += (j ? 'L' : 'M') + x + ' ' + y; }
    s += '<path d="' + d + '"/><circle cx="' + x + '" cy="' + y + '" r="4"/>';
  }
  return '<svg class="esp" viewBox="0 0 400 400" aria-hidden="true">' + s + '</svg>';
})();
(function () {
  var l = document.querySelector('#login-screen .ll'); if (l) l.insertAdjacentHTML('afterbegin', FIN.espiral);
  document.querySelectorAll('#login-screen input[type=password]').forEach(function (i) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'ver-senha'; b.textContent = 'Mostrar'; b.setAttribute('aria-label', 'Mostrar a senha');
    i.parentNode.classList.add('com-senha'); i.parentNode.appendChild(b);
    b.onclick = function () { var v = i.type === 'password'; i.type = v ? 'text' : 'password'; b.textContent = v ? 'Esconder' : 'Mostrar'; b.setAttribute('aria-label', v ? 'Esconder a senha' : 'Mostrar a senha'); i.focus(); };
  });
})();
