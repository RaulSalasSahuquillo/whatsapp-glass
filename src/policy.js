'use strict';
// Security policy decisions (pure functions, unit-tested): which origin is trusted, which permissions it gets,
// which external URLs may be handed to the desktop.
const { ORIGIN } = require('./config');

const ALLOWED_PERMISSIONS = new Set([
  'media', 'mediaKeySystem', 'notifications', 'clipboard-sanitized-write', 'display-capture', 'fullscreen', 'persistent-storage',
]);
const EXTERNAL_PROTOCOLS = new Set(['https:', 'tel:', 'mailto:']);

function isTrustedOrigin(url) {
  try { return new URL(url).origin === ORIGIN; } catch (_) { return false; }
}

/**
 * Permission *request*: the requesting frame must be the WhatsApp origin; a sub-frame's top-level page must be too.
 * @param {string} permission
 * @param {string} requestingUrl
 * @param {string|null} topUrl URL of the top-level page when the request comes from a sub-frame, else null
 */
function isPermissionAllowed(permission, requestingUrl, topUrl = null) {
  return ALLOWED_PERMISSIONS.has(permission) && isTrustedOrigin(requestingUrl) && (!topUrl || isTrustedOrigin(topUrl));
}

/** Permission *check* (synchronous query by the page): both the details URL and the origin must be trusted. */
function isPermissionCheckAllowed(permission, origin, requestingUrl) {
  return ALLOWED_PERMISSIONS.has(permission) && isTrustedOrigin(requestingUrl || origin) && isTrustedOrigin(origin);
}

/** Only these schemes are ever passed to the desktop's URL handler. */
function isExternalUrlAllowed(url) {
  try { return EXTERNAL_PROTOCOLS.has(new URL(url).protocol); } catch (_) { return false; }
}

module.exports = { ALLOWED_PERMISSIONS, EXTERNAL_PROTOCOLS, isTrustedOrigin, isPermissionAllowed, isPermissionCheckAllowed, isExternalUrlAllowed };
