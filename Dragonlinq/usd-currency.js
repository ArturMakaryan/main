/* Dragonlinq: show "USD" instead of Turkish lira ("TRY" and "₺") next to amounts.
   Only the letters change: spacing, signs, numbers, fonts and HTML stay as they are.

   Cases on the site (checked on phone, tablet and desktop):
     "-160 TRY", "+160 TRY", "859.60 TRY"     financial history, phone/tablet
     "-TRY 160.00", "TRY 859.60"               financial history, desktop
     "- 160 TRY", "+ 160 TRY"                  games history
     "859.6" + " " + "TRY"                     games history balance: TRY is its own text piece
     "₺ 859.6", "₺ 0"                          account sidebar / mobile account menu

   A "TRY" with no amount next to it (e.g. in a sentence) is left alone.
   Watches the page, so new rows, opened menus and live balance updates are converted too. */
(function () {
  if (window.__dlUsdCurrency) return;
  window.__dlUsdCurrency = true;

  var TO = 'USD';
  var SP = '[ \\u00A0]*';                                                    // spaces / no-break spaces
  var AFTER_AMOUNT = new RegExp('(\\d' + SP + ')(?:TRY\\b|\\u20BA)', 'g');  // "160 TRY", "160₺"
  var BEFORE_AMOUNT = new RegExp('(?:\\bTRY|\\u20BA)(?=' + SP + '[-+\\u2212]?\\d)', 'g'); // "TRY 160", "-TRY 160", "₺ 859"
  var LONE = /^(\s*)(?:TRY|₺)(\s*)$/;                                   // a text piece that is only "TRY"
  var NEAR_AMOUNT = /\d[\s ]*(?:TRY|₺)|(?:TRY|₺)[\s ]*[-+−]?\d/;
  var LIRA = /₺/g;                                                      // any other ₺
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1 };

  function fixText(node) {
    var v = node.nodeValue;
    if (!v || (v.indexOf('TRY') === -1 && v.indexOf('₺') === -1)) return; // quick exit for normal text
    var p = node.parentNode;
    if (!p || SKIP[p.nodeName]) return;

    var n = v.replace(AFTER_AMOUNT, '$1' + TO).replace(BEFORE_AMOUNT, TO);
    // "TRY" split into its own piece: change it only if the whole element reads like an amount
    if (LONE.test(n) && NEAR_AMOUNT.test(p.textContent)) n = n.replace(LONE, '$1' + TO + '$2');
    n = n.replace(LIRA, TO);
    if (n !== v) node.nodeValue = n;
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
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
