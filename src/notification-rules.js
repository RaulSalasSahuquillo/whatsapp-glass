'use strict';
// Pure notification rules (no Electron), unit-tested.

// WhatsApp Web localizes its notification text, so call detection matches English and Spanish wording.
const CALL_WORDS = /llamada|videollamada|incoming\s+(voice|video)?\s*call|calling|llamando|\bcall\b/i;
const CALL_BODY = /llamada|call|llamando/i;

/** Decide whether a page notification is an incoming call and which key groups it per conversation. */
function classifyNotification({ title, body, tag }) {
  const t = typeof title === 'string' && title ? title : 'WhatsApp';
  const b = typeof body === 'string' ? body : '';
  const isCall = CALL_WORDS.test(t + ' ' + b) && CALL_BODY.test(b + ' ' + (tag || ''));
  const key = (typeof tag === 'string' && tag) ? tag : t.toLowerCase();
  return { title: t, body: b, isCall, key };
}

module.exports = { classifyNotification };
