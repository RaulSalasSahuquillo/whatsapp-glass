'use strict';
// Constants and path resolution. Pure (no Electron), so it can be unit-tested.
const os = require('os');
const path = require('path');

const APP_ID = 'whatsapp-glass';
const ORIGIN = 'https://web.whatsapp.com';
const START_URL = ORIGIN + '/';
const PARTITION = 'persist:wa';

/** XDG base directory lookup: absolute env value, else $HOME/<fallback>. */
function xdgDir(envName, fallback, env, home) {
  const v = env[envName];
  return v && path.isAbsolute(v) ? v : path.join(home, fallback);
}

/**
 * Resolve every filesystem location the app uses.
 * @param {NodeJS.ProcessEnv} env
 * @param {string} home
 */
function resolvePaths(env = process.env, home = os.homedir()) {
  const dataHome = xdgDir('XDG_DATA_HOME', '.local/share', env, home);
  const configHome = xdgDir('XDG_CONFIG_HOME', '.config', env, home);
  return {
    dataDir: env.WHATSAPP_GLASS_DATA || path.join(dataHome, APP_ID, 'data'),
    configDir: env.WHATSAPP_GLASS_CONFIG || path.join(configHome, APP_ID),
    unreadFile: env.WHATSAPP_GLASS_UNREAD || (env.XDG_RUNTIME_DIR ? path.join(env.XDG_RUNTIME_DIR, APP_ID + '.unread') : null),
    iconRoot: path.join(dataHome, 'icons', 'hicolor'),
  };
}

/** Runtime flags taken from the environment. */
function readFlags(env = process.env) {
  return {
    selftest: env.WHATSAPP_GLASS_SELFTEST || '',
    debug: env.WHATSAPP_GLASS_DEBUG === '1',
    noIcon: !!env.WHATSAPP_GLASS_NO_ICON,
  };
}

module.exports = { APP_ID, ORIGIN, START_URL, PARTITION, resolvePaths, readFlags };
