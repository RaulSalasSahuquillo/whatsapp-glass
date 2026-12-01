/* WhatsApp Glass - page script (web.whatsapp.com main frame only, no native bridges).
   1) Hides promotional banners ("download the app", update nags) by matching their text.
   2) Tags the QR-code card of the sign-in screen so the stylesheet can restyle the card (never the QR itself).
   The text patterns are deliberately multilingual: they have to match WhatsApp Web's own localized banners. */
(function () {
  'use strict';
  if (window.__wgDone) return; window.__wgDone = true;

  var PROMO = /(descarga(r)?\s+whatsapp\s+(para|en)\b|obt[eé]n\s+whatsapp\s+para|download\s+whatsapp\s+(for|on)\b|get\s+whatsapp\s+for\b|instala\s+whatsapp\s+para|actualiza\s+(whatsapp|tu\s+navegador)|update\s+(whatsapp|your\s+browser)|navegador\s+no\s+compatible|whatsapp\s+works\s+with\s+(the\s+)?latest|usa\s+whatsapp\s+en\s+(tu\s+)?(tel[eé]fono|ordenador))/i;
  var PROTECTED = '#main, #pane-side, [role="listitem"], [role="row"], [data-testid="cell-frame-container"], [role="dialog"], [contenteditable="true"], .message-in, .message-out';
  var ROOT = /^(BODY|HTML)$/;

  function hide(el) {
    // Climb to the enclosing card/strip, but never beyond the banner (few levels, little text).
    var target = el;
    for (var i = 0; i < 4; i++) {
      var p = target.parentElement;
      if (!p || ROOT.test(p.tagName) || p.id === 'app' || p.id === 'side' || p.id === 'main') break;
      if ((p.textContent || '').length > 260) break;
      target = p;
    }
    var b = target.closest('[role="banner"], [role="alert"], [data-testid*="banner" i], [data-testid*="butterbar" i], [data-testid*="alert" i]');
    if (b && !b.matches('#side, #main, #app') && (b.textContent || '').length < 400) target = b;
    target.setAttribute('data-wg-hidden', '1');
    target.style.setProperty('display', 'none', 'important');
  }

  function findPromos(root) {
    var it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var n, seen = 0;
    while ((n = it.nextNode()) && seen++ < 4000) {
      var t = n.nodeValue;
      if (!t || t.length < 14 || t.length > 200 || !PROMO.test(t)) continue;
      var el = n.parentElement;
      if (!el || el.closest('[data-wg-hidden]') || el.closest(PROTECTED)) continue;
      hide(el);
    }
  }

  function markQrCard() {
    var qr = document.querySelector('[data-testid="link-device-qr-code"]');
    if (!qr || document.querySelector('[data-wg="qr-card"]')) return;
    var p = qr.parentElement;
    for (var i = 0; p && i < 12; i++, p = p.parentElement) {
      var cs = getComputedStyle(p);
      var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(cs.backgroundColor);
      if (m && +m[1] > 235 && +m[2] > 235 && +m[3] > 235 && parseFloat(cs.borderTopLeftRadius) > 8) {
        p.setAttribute('data-wg', 'qr-card'); return;
      }
    }
  }

  var pending = false;
  function review() {
    pending = false;
    try { markQrCard(); findPromos(document.getElementById('app') || document.body); } catch (e) {}
  }
  function schedule() {
    if (pending) return; pending = true;
    setTimeout(review, 600);
  }
  function start() {
    review();
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
