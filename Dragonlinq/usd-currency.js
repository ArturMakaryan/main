/* Dragonlinq: show "USD" instead of Turkish lira in site text:
   the code "TRY" (transaction history: "- 160.00 TRY") and the symbol "₺" (profile balance: "₺ 859.6").
   TRY is changed only where it is a currency code: right after or before an amount ("160.00 TRY",
   "TRY 160"), or alone in its own text node (a label next to a separate amount). So words such as
   "TRY AGAIN" stay as they are. "₺" is always changed, with a space kept between it and the amount
   ("₺859" -> "USD 859"). Watches the page, so new rows, pages, opened panels and live balance
   updates are converted too. */
(function () {
  if (window.__dlUsdCurrency) return;
  window.__dlUsdCurrency = true;

  var SP = '[ \\u00A0]*';                                                           // spaces / no-break spaces
  var AFTER = new RegExp('(\\d)' + SP + '(?:TRY\\b|\\u20BA)', 'g');                // "160 TRY", "160₺"
  var BEFORE = new RegExp('(?:\\bTRY|\\u20BA)' + SP + '(?=[-+\\u2212]?\\d)', 'g'); // "TRY 160", "₺859"
  var ALONE = /^(\s*)TRY(\s*)$/;                                                    // "TRY" as its own label
  var LIRA = /₺/g;                                                             // any other ₺
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1 };

  function convert(v) {
    return v
      .replace(AFTER, '$1 USD')
      .replace(BEFORE, 'USD ')
      .replace(ALONE, '$1USD$2')
      .replace(LIRA, 'USD');
  }

  function fixText(node) {
    var v = node.nodeValue;
    if (v && (v.indexOf('TRY') !== -1 || v.indexOf('₺') !== -1)) {
      var p = node.parentNode;
      if (p && SKIP[p.nodeName]) return;
      var n = convert(v);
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
