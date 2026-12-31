/* maiusculas.js - PCM Manutenção
 * Converte todo texto digitado para caixa alta.
 * Campos com o atributo data-sem-maiuscula (e-mail, telefone, código, senha) não são alterados.
 */
(function () {
  'use strict';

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
    var novo = el.value.toUpperCase();
    if (novo !== el.value) {
      el.value = novo;
      try { el.setSelectionRange(pos, pos); } catch (e) { /* campo sem suporte a cursor */ }
    }
  }, true);
})();
