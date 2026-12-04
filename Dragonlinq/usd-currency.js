/* Dragonlinq: show "USD" instead of the "TRY" currency code in site text
   (transaction history amounts, balance-after, and anything rendered later).
   Only the whole uppercase word TRY is changed; the ₺ symbol is handled in dragonlinq.css.
   Watches the page, so new rows, pages and live balance updates are converted too. */
(function () {
  if (window.__dlUsdCurrency) return;
  window.__dlUsdCurrency = true;

  var FROM = /\bTRY\b/g;
  var TO = 'USD';
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1 };

  function fixText(node) {
    var v = node.nodeValue;
    if (v && v.indexOf('TRY') !== -1) {
      var p = node.parentNode;
      if (p && SKIP[p.nodeName]) return;
      var n = v.replace(FROM, TO);
      if (n !== v) node.nodeValue = n;
    }
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && SKIP[root.nodeName]) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var t;
    while ((t = w.nextNode())) fixText(t);
  }

  function start() {
    walk(document.body);
    new MutationObserver(function (list) {
      for (var i = 0; i < list.length; i++) {
        var m = list[i];
        if (m.type === 'characterData') fixText(m.target);
        else for (var j = 0; j < m.addedNodes.length; j++) walk(m.addedNodes[j]);
      }
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
