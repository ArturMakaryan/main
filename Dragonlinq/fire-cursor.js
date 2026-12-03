/* Dragonlinq: animated fire mouse cursor.
   Hides the normal cursor and draws a flickering flame that follows the mouse.
   Text fields keep the normal text cursor (the flame hides there), and so do game iframes.
   Runs only on devices with a mouse/trackpad. If this file doesn't load, the static fire cursor
   from dragonlinq.css is used instead. */
(function () {
  if (window.__dlFireCursor) return;
  window.__dlFireCursor = true;
  if (!window.matchMedia || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;

  var HX = 10, HY = 3; // hotspot: the flame's tip, in px from the top-left of the 32px icon
  var TEXT = 'input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]):not([type="range"]),textarea,select,[contenteditable="true"],[contenteditable=""]';
  var CLICK = 'a,button,[role="button"],label,summary';

  var css =
    'html.dl-fire-on,html.dl-fire-on *{cursor:none!important}' +
    'html.dl-fire-on ' + TEXT.split(',').join(',html.dl-fire-on ') + '{cursor:text!important}' +
    'html.dl-fire-on iframe{cursor:auto!important}' +
    '#dl-fire-cursor{position:fixed;left:0;top:0;width:32px;height:32px;pointer-events:none;z-index:2147483647;opacity:0;transition:opacity .15s;will-change:transform}' +
    '#dl-fire-cursor.dl-show{opacity:1}' +
    '#dl-fire-cursor.dl-hide{opacity:0}' +
    '#dl-fire-cursor .dlf{display:block;width:32px;height:32px;overflow:visible;transform-origin:' + HX + 'px ' + HY + 'px;transition:transform .15s ease;filter:drop-shadow(0 0 3px rgba(255,110,0,.8)) drop-shadow(0 0 8px rgba(255,60,0,.35))}' +
    '#dl-fire-cursor.dl-hot .dlf{transform:scale(1.18)}' +
    '#dl-fire-cursor.dl-down .dlf{transform:scale(.85)}' +
    '#dl-fire-cursor .dlf-o,#dl-fire-cursor .dlf-i{transform-box:fill-box;transform-origin:50% 100%}' +
    '#dl-fire-cursor .dlf-o{animation:dlf-o .55s ease-in-out infinite}' +
    '#dl-fire-cursor .dlf-i{animation:dlf-i .4s ease-in-out infinite}' +
    '#dl-fire-cursor .dlf-s{transform-box:fill-box;transform-origin:50% 50%;animation:dlf-s .9s ease-out infinite}' +
    '#dl-fire-cursor .dlf-s2{animation-delay:.45s}' +
    '@keyframes dlf-o{0%,100%{transform:scale(1,1) skewX(0)}25%{transform:scale(.95,1.08) skewX(-4deg)}50%{transform:scale(1.03,.95) skewX(2deg)}75%{transform:scale(.97,1.05) skewX(-1deg)}}' +
    '@keyframes dlf-i{0%,100%{transform:scale(1,1);opacity:1}30%{transform:scale(.9,1.14);opacity:.85}60%{transform:scale(1.06,.92);opacity:1}}' +
    '@keyframes dlf-s{0%{transform:translate(0,0) scale(1);opacity:0}15%{opacity:1}100%{transform:translate(0,-7px) scale(.3);opacity:0}}';

  var svg =
    '<svg class="dlf" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">' +
    '<defs>' +
    '<linearGradient id="dlf-go" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb000"/><stop offset=".55" stop-color="#ff5a00"/><stop offset="1" stop-color="#c81400"/></linearGradient>' +
    '<linearGradient id="dlf-gi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe680"/><stop offset="1" stop-color="#fffbe0"/></linearGradient>' +
    '</defs>' +
    '<g transform="rotate(-25 16 16)">' +
    '<path class="dlf-s" d="M20 7c.8 1.4 1.4 2.2 1.1 3.2-.3 1-1.8 1-2.1 0-.3-1 .4-1.8 1-3.2z" fill="#ffb000"/>' +
    '<path class="dlf-s dlf-s2" d="M12 9c.6 1.1 1.1 1.8.9 2.6-.2.8-1.5.8-1.7 0-.2-.8.3-1.5.8-2.6z" fill="#ffd060"/>' +
    '<path class="dlf-o" d="M16 2C18 8 26 12 26 20C26 26 21.5 30 16 30C10.5 30 6 26 6 20C6 15 9 12 10 8C11 11 12 13 14 13C14 9 14 5 16 2Z" fill="url(#dlf-go)" stroke="#3a0600" stroke-width="1.2" stroke-linejoin="round"/>' +
    '<path class="dlf-i" d="M16 14C17 17 21 19 21 23C21 26.5 18.8 28.5 16 28.5C13.2 28.5 11 26.5 11 23C11 20 13 19 13.5 17C14.5 18.5 15 18 16 14Z" fill="url(#dlf-gi)"/>' +
    '</g></svg>';

  var st = document.createElement('style');
  st.id = 'dl-fire-cursor-style';
  st.textContent = css;
  document.head.appendChild(st);

  var el = document.createElement('div');
  el.id = 'dl-fire-cursor';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = svg;

  function mount() {
    document.body.appendChild(el);
    document.documentElement.classList.add('dl-fire-on');
  }
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);

  document.addEventListener('pointermove', function (e) {
    if (e.pointerType && e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
    el.style.transform = 'translate3d(' + (e.clientX - HX) + 'px,' + (e.clientY - HY) + 'px,0)';
    var t = e.target && e.target.closest ? e.target : null;
    var hide = !!(t && (t.tagName === 'IFRAME' || t.closest(TEXT)));
    el.classList.toggle('dl-hide', hide);
    el.classList.toggle('dl-hot', !hide && !!(t && t.closest(CLICK)));
    el.classList.add('dl-show');
  }, { passive: true });

  // hide when the mouse leaves the window (or goes into a game iframe)
  document.addEventListener('mouseout', function (e) {
    if (!e.relatedTarget || e.relatedTarget.tagName === 'IFRAME') el.classList.remove('dl-show');
  });
  window.addEventListener('blur', function () { el.classList.remove('dl-show'); });

  document.addEventListener('pointerdown', function () { el.classList.add('dl-down'); }, { passive: true });
  document.addEventListener('pointerup', function () { el.classList.remove('dl-down'); }, { passive: true });
})();
