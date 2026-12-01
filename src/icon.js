'use strict';
// Themed application icon: a glass tile with the chat glyph, coloured from the active theme. Pure.

const GLYPH = 'M37.7 31.2c-.6-.4-3.8-2-4.4-2.1-.6-.2-1-.4-1.4.3l-2 2.5c-.4.4-.8.5-1.5.2-.6-.3-2.7-1-5.1-3.2-2-1.7-3.2-3.8-3.6-4.5-.4-.6 0-1 .3-1.3l1-1.1.6-1.1c.2-.4 0-.8 0-1.1l-2-4.8c-.6-1.3-1.1-1-1.5-1.1h-1.2c-.5 0-1.2.1-1.8.8-.5.6-2.2 2.2-2.2 5.3 0 3.2 2.3 6.3 2.6 6.7.3.4 4.6 7 11 9.7l3.7 1.4c1.5.5 3 .4 4 .2 1.3-.1 3.9-1.5 4.4-3 .5-1.5.5-2.8.4-3-.2-.4-.6-.5-1.3-.8M26 47.2c-3.9 0-7.6-1-11-3l-.7-.4-8.1 2L8.4 38l-.6-.8A21.4 21.4 0 0126 4.4a21.3 21.3 0 0121.4 21.4c0 11.8-9.6 21.4-21.4 21.4M44.2 7.6a25.8 25.8 0 00-40.6 31L0 52l13.7-3.6A25.8 25.8 0 0044.3 7.5';

/** "#rrggbb" or "rgb(r,g,b)" / "rgba(r,g,b,a)" to [r,g,b]; null when unparseable. */
function parseRgb(c) {
  c = String(c || '').trim();
  let m = c.match(/^#([0-9a-f]{6})$/i);
  if (m) return [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)];
  m = c.match(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/);
  return m ? [+m[1], +m[2], +m[3]] : null;
}
const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

/**
 * @param {Record<string,string>} vars theme tokens (see theme.js): uses accent, accent2 and glass
 * @returns {string} SVG markup, 128x128
 */
function buildIconSvg(vars) {
  const acc = parseRgb(vars.accent) || [165, 156, 210];
  const acc2 = parseRgb(vars.accent2) || acc;
  const dark = parseRgb(vars.glass) || [22, 21, 28];
  const f1 = rgb(mix(acc, [255, 255, 255], 0.12));
  const f2 = rgb(mix(acc2, dark, 0.62));
  const f3 = rgb(mix(acc, dark, 0.82));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${f1}"/><stop offset=".55" stop-color="${f2}"/><stop offset="1" stop-color="${f3}"/></linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#fff" stop-opacity=".16"/></linearGradient>
    <linearGradient id="logo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${rgb(mix(acc, [255, 255, 255], 0.55))}"/></linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".35"/></filter>
  </defs>
  <rect x="6" y="6" width="116" height="116" rx="28" fill="url(#bg)"/>
  <rect x="6.5" y="6.5" width="115" height="115" rx="27.5" fill="none" stroke="#fff" stroke-opacity=".35"/>
  <rect x="6" y="6" width="116" height="58" rx="28" fill="url(#shine)" opacity=".55"/>
  <g transform="translate(24 24) scale(1.54)" filter="url(#shadow)"><path d="${GLYPH}" fill="url(#logo)" fill-rule="evenodd"/></g>
</svg>
`;
}

module.exports = { GLYPH, parseRgb, mix, buildIconSvg };
