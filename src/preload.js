'use strict';
// Minimal preload (sandboxed, context-isolated). Acts only on web.whatsapp.com.
//  - Replaces window.Notification with a version that forwards notifications to the main process
//    (grouped per conversation, suppressed while the window is in view, click = open the chat).
//  - Counts live RTCPeerConnections (call in progress => audio is not muted in the background).
//  - Reports "network is back".
const { contextBridge, ipcRenderer, webFrame } = require('electron');

if (location.origin === 'https://web.whatsapp.com') {
  let onEvent = null;
  contextBridge.exposeInMainWorld('__wgNative', {
    notify: (p) => ipcRenderer.send('wg:notify', p),
    close: (id) => ipcRenderer.send('wg:close', id),
    calls: (n) => ipcRenderer.send('wg:calls', n),
    subscribe: (cb) => { onEvent = cb; },
  });
  ipcRenderer.on('wg:event', (_e, id, type) => { if (onEvent) { try { onEvent(id, type); } catch (_) { /* page callback failed */ } } });
  window.addEventListener('online', () => ipcRenderer.send('wg:online'));

  webFrame.executeJavaScript(`(() => {
    'use strict';
    if (window.__wgShim) return; window.__wgShim = true;
    const N = window.__wgNative; if (!N) return;
    const live = new Map(); let seq = 0;
    async function iconData(u) {
      if (!u || typeof u !== 'string') return '';
      if (u.startsWith('data:image/')) return u.length < 300000 ? u : '';
      try {
        const c = new AbortController(); const t = setTimeout(() => c.abort(), 1200);
        const r = await fetch(u, { signal: c.signal }); clearTimeout(t);
        const b = await r.blob(); if (!b.type.startsWith('image/') || b.size > 200000) return '';
        return await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(String(f.result)); f.onerror = () => ok(''); f.readAsDataURL(b); });
      } catch (_) { return ''; }
    }
    class WGNotification extends EventTarget {
      static get permission() { return 'granted'; }
      static get maxActions() { return 0; }
      static requestPermission(cb) { if (typeof cb === 'function') cb('granted'); return Promise.resolve('granted'); }
      constructor(title, o) {
        super(); o = o || {};
        this.title = String(title); this.body = o.body ? String(o.body) : ''; this.tag = o.tag ? String(o.tag) : '';
        this.data = o.data; this.silent = !!o.silent; this.icon = o.icon || '';
        this.onclick = this.onclose = this.onshow = this.onerror = null;
        const id = ++seq; this.__id = id; live.set(id, this);
        iconData(this.icon).then((ic) => {
          N.notify({ id, title: this.title.slice(0, 200), body: this.body.slice(0, 1000), tag: this.tag.slice(0, 200), icon: ic });
          setTimeout(() => this.__emit('show'), 0);
        });
      }
      __emit(t) {
        const ev = new Event(t); const h = this['on' + t];
        if (typeof h === 'function') { try { h.call(this, ev); } catch (_) {} }
        this.dispatchEvent(ev);
        if (t === 'close') live.delete(this.__id);
      }
      close() { N.close(this.__id); this.__emit('close'); }
    }
    Object.defineProperty(window, 'Notification', { value: WGNotification, writable: true, configurable: true });
    N.subscribe((id, type) => { const n = live.get(id); if (n) n.__emit(type); });

    // Calls in progress: live RTCPeerConnections.
    const Orig = window.RTCPeerConnection;
    if (typeof Orig === 'function') {
      let open = 0;
      class WGPC extends Orig {
        constructor(...a) {
          super(...a); open++; N.calls(open); let closed = false;
          const done = () => { if (!closed) { closed = true; open = Math.max(0, open - 1); N.calls(open); } };
          this.addEventListener('connectionstatechange', () => { if (this.connectionState === 'closed' || this.connectionState === 'failed') done(); });
          const c = this.close; this.close = function () { try { return c.apply(this, arguments); } finally { done(); } };
        }
      }
      window.RTCPeerConnection = WGPC;
      if (window.webkitRTCPeerConnection) window.webkitRTCPeerConnection = WGPC;
    }
  })();`).catch(() => {});
}
