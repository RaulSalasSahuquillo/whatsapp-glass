'use strict';
// Session wiring: permission handlers (WhatsApp origin only) and screen-share source picker.
const { desktopCapturer, dialog } = require('electron');
const { isTrustedOrigin, isPermissionAllowed, isPermissionCheckAllowed } = require('./policy');

function configureSession(ses, { userAgent, getWindow, log }) {
  ses.setUserAgent(userAgent);

  ses.setPermissionRequestHandler((wc, permission, callback, details) => {
    const topUrl = details.isMainFrame === false ? wc.getURL() : null;
    const ok = isPermissionAllowed(permission, details.requestingUrl, topUrl);
    log('permission', permission, ok ? 'granted' : 'DENIED', details.requestingUrl);
    callback(ok);
  });
  ses.setPermissionCheckHandler((_wc, permission, origin, details) =>
    isPermissionCheckAllowed(permission, origin, details && details.requestingUrl));
  // Hardware device pickers (USB, HID, serial, Bluetooth) are never offered.
  ses.setDevicePermissionHandler(() => false);

  // Screen sharing: ask the user which screen/window (a portal picker on Wayland/PipeWire may appear instead).
  ses.setDisplayMediaRequestHandler(async (req, callback) => {
    try {
      if (!isTrustedOrigin(req.securityOrigin || (req.frame && req.frame.url))) { callback({}); return; }
      const sources = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 0, height: 0 } });
      if (!sources.length) { callback({}); return; }
      let chosen = sources[0];
      if (sources.length > 1) {
        const list = sources.slice(0, 8);
        const r = dialog.showMessageBoxSync(getWindow(), {
          type: 'question', title: 'Share screen', message: 'What do you want to share?',
          buttons: [...list.map((s) => s.name.slice(0, 60)), 'Cancel'], cancelId: list.length, defaultId: 0,
        });
        if (r >= list.length) { callback({}); return; }
        chosen = list[r];
      }
      callback({ video: chosen });
    } catch (e) { log('display-media', e.message); callback({}); }
  });
}

module.exports = { configureSession };
