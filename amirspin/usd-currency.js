/* Amirspin: show "USD" instead of Moroccan dirham ("MAD" and "د.م.") in site text.
   Same approach as Dragonlinq/usd-currency.js: only the currency letters change;
   spacing, signs, numbers, fonts and HTML stay as they are.

   Covered:
     "-160 MAD", "+160 MAD", "859.60 MAD"      amount then currency
     "MAD 859.60", "-MAD 160.00"               currency then amount
     "859.6" + " " + "MAD"                      MAD as its own text piece (balance labels)
     "859.6 د.م.", "د.م. 859.6"                 Arabic dirham sign (RTL)

   "MAD" is only changed as a whole upper-case word, so normal words are safe.
   The currency dropdown (any sl-select__* class) is skipped, so the SAR / MAD / USD
   options keep their real names.
   Watches the page, so new rows, opened menus and live balance updates are converted too. */
(function () {
  if (window.__asUsdCurrency) return;
  window.__asUsdCurrency = true;

  var TO = 'USD';
  var MAD = /\bMAD\b/g;                                          // "MAD" as a whole word
  var DIRHAM = /د\.م\.?/g;                                        // Arabic dirham sign "د.م."
  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1 };
  var SKIP_INSIDE = '[class*="sl-select"]';                    // currency dropdown (sl-select__control, __menu, __option): leave as is

  function skipped(el) {
    if (!el || SKIP[el.nodeName]) return true;
    return !!(el.closest && el.closest(SKIP_INSIDE));
  }

  function fixText(node) {
    var v = node.nodeValue;
    if (!v || (v.indexOf('MAD') === -1 && v.indexOf('د.م') === -1)) return; // quick exit for normal text
    if (skipped(node.parentNode)) return;

    var n = v.replace(MAD, TO).replace(DIRHAM, TO);
    if (n !== v) node.nodeValue = n;
  }

  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { fixText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 11) return;
    if (root.nodeType === 1 && skipped(root)) return;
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
