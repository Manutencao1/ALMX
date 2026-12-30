/* maiusculas.js - PCM Manutenção
 * Primeira letra de cada palavra em maiúscula em todos os campos de texto.
 * Exceção: a palavra "e" (separando textos) fica minúscula, exceto se for a primeira palavra.
 * Campos com o atributo data-sem-maiuscula (e-mail, telefone, código, senha) não são alterados.
 */
(function () {
  'use strict';

  var MINUSCULAS = ['e'];

  function capitalizar(texto) {
    var primeira = true;
    return texto.split(/(\s+)/).map(function (p) {
      if (!p.trim()) return p;                       // mantém espaços
      var r;
      if (!primeira && MINUSCULAS.indexOf(p.toLowerCase()) !== -1) {
        r = p.toLowerCase();                         // "e" entre textos
      } else {
        r = p.charAt(0).toUpperCase() + p.slice(1);  // não altera o resto (ex.: GA-88M, PCM)
      }
      primeira = false;
      return r;
    }).join('');
  }

  function ehCampoDeTexto(el) {
    if (!el || !el.tagName) return false;
    if (el.hasAttribute && el.hasAttribute('data-sem-maiuscula')) return false;
    if (el.tagName === 'TEXTAREA') return true;
    if (el.tagName === 'INPUT') {
      var t = (el.type || 'text').toLowerCase();
      return t === 'text' || t === 'search';
    }
    return false;
  }

  // Delegação: funciona também para campos criados depois (telas, pop-ups, formulários dinâmicos)
  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (!ehCampoDeTexto(el)) return;

    var pos = el.selectionStart;
    var novo = capitalizar(el.value);
    if (novo !== el.value) {
      el.value = novo;
      try { el.setSelectionRange(pos, pos); } catch (e) { /* campo sem suporte a cursor */ }
    }
  }, true);
})();
