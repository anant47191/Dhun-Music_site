'use strict';
// Android app (Capacitor): the API runs inside the app on 127.0.0.1. Website: same origin.
const NATIVE = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
const API = NATIVE ? 'http://127.0.0.1:47821' : '';
const Native = NATIVE ? window.Capacitor.Plugins : {};
/* =====================================================================
   Dhun By Anant – front-end
   Audio comes from /api/stream/<id> (server pipes the YouTube audio-only
   stream through yt-dlp).  No video, no YouTube player, no ads.
   ===================================================================== */

// ------------------------------------------------------------- icons
const ICONS = {
  home: 'M12 3 2 11h3v9h6v-6h2v6h6v-9h3z',
  search: 'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
  library: 'M4 3h4v18H4V3zm1.5 1.5v15h1v-15h-1zM9 3h4v18H9V3zm1.5 1.5v15h1v-15h-1zm4.1.2 3.9-1 4.4 17.4-3.9 1L14.6 4.7zm1.8 1.1 3.7 14.5 1-.25L17.4 5.6l-1 .2z',
  plus: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
  heart: 'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z',
  heartFill: 'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
  play: 'M8 5v14l11-7z',
  pause: 'M6 19h4V5H6v14zm8-14v14h4V5h-4z',
  next: 'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',
  prev: 'M6 6h2v12H6zm3.5 6 8.5 6V6z',
  shuffle: 'M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
  repeat: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
  repeatOne: 'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z',
  volume: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z',
  volumeLow: 'M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02z',
  volumeMute: 'M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.99 8.99 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z',
  queue: 'M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18A3 3 0 0 0 16 14c-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V8h3V6h-5z',
  mic: 'M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z',
  nowplaying: 'M21 3H3a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5v2h8v-2h5a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 14H3V5h18v12zM9 8v6l5-3z',
  expand: 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z',
  chevDown: 'M7.41 8.59 12 13.17l4.59-4.58L18 10l-6 6-6-6z',
  chevLeft: 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z',
  chevRight: 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
  close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
  more: 'M6 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm12 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm-6 0c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z',
  download: 'M19 9h-4V3H9v6H5l7 7 7-7zM5 18v2h14v-2H5z',
  radio: 'M7.76 16.24C6.67 15.16 6 13.66 6 12s.67-3.16 1.76-4.24l1.42 1.42C8.45 9.9 8 10.9 8 12c0 1.1.45 2.1 1.17 2.83l-1.41 1.41zm8.48 0C17.33 15.16 18 13.66 18 12s-.67-3.16-1.76-4.24l-1.42 1.42C15.55 9.9 16 10.9 16 12c0 1.1-.45 2.1-1.17 2.83l1.41 1.41zM12 10c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm8 2c0 2.21-.9 4.21-2.35 5.65l1.42 1.42C20.88 17.26 22 14.76 22 12s-1.12-5.26-2.93-7.07l-1.42 1.42A7.94 7.94 0 0 1 20 12zM6.35 6.35 4.93 4.93C3.12 6.74 2 9.24 2 12s1.12 5.26 2.93 7.07l1.42-1.42C4.9 16.21 4 14.21 4 12s.9-4.21 2.35-5.65z',
  trash: 'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
  clock: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z',
  eq: 'M7 18h2V6H7v12zm4 4h2V2h-2v20zm-8-8h2v-4H3v4zm12 4h2V6h-2v12zm4-8v4h2v-4h-2z',
  timer: 'M15 1H9v2h6V1zm-4 13h2V8h-2v6zm8.03-6.61 1.42-1.42c-.43-.51-.9-.99-1.41-1.41l-1.42 1.42A8.96 8.96 0 0 0 12 4c-4.97 0-9 4.03-9 9s4.02 9 9 9 9-4.03 9-9c0-2.12-.74-4.07-1.97-5.61zM12 20c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z',
  music: 'M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z',
  edit: 'M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z',
  playlistAdd: 'M14 10H3v2h11v-2zm0-4H3v2h11V6zm4 8v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zM3 16h7v-2H3v2z',
  playNext: 'M3 10h11v2H3zm0-4h11v2H3zm0 8h7v2H3zm13-1v8l6-4z',
  user: 'M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z',
  spinner: 'M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46A7.93 7.93 0 0 0 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74A7.93 7.93 0 0 0 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z',
  check: 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z',
  album: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-12.5c-2.49 0-4.5 2.01-4.5 4.5s2.01 4.5 4.5 4.5 4.5-2.01 4.5-4.5-2.01-4.5-4.5-4.5zm0 5.5c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z',
  genres: 'M6 13c-2.2 0-4 1.8-4 4s1.8 4 4 4 4-1.8 4-4-1.8-4-4-4zm0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm12-6c-2.2 0-4 1.8-4 4s1.8 4 4 4 4-1.8 4-4-1.8-4-4-4zm0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zM6 3C3.8 3 2 4.8 2 7s1.8 4 4 4 4-1.8 4-4-1.8-4-4-4zm0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2zm12-6c-2.2 0-4 1.8-4 4s1.8 4 4 4 4-1.8 4-4-1.8-4-4-4zm0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z',
  lyrics: 'M3 5h13v2H3zm0 4h13v2H3zm0 4h8v2H3zm15.5-3.5V15a2.5 2.5 0 1 0 2 2.45V11.5H23v-2h-4.5z',
  queueList: 'M3 13h2v-2H3v2zm0 4h2v-2H3v2zm0-8h2V7H3v2zm4 4h14v-2H7v2zm0 4h14v-2H7v2zM7 7v2h14V7H7z',
  winMin: 'M5 11.25h14v1.5H5z',
  winMax: 'M5 5h14v14H5V5zm1.5 1.5v11h11v-11h-11z',
  sort: 'M3 18h6v-2H3v2zM3 6v2h18V6H3zm0 7h12v-2H3v2z',
  upload: 'M5 20h14v-2H5v2zm0-10h4v6h6v-6h4l-7-7-7 7z',
  keyboard: 'M20 5H4c-1.1 0-2 .9-2 2v10c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z',
};
const svg = n => `<svg viewBox="0 0 24 24"><path d="${ICONS[n] || ''}"/></svg>`;
const icon = n => `<i data-icon="${n}">${svg(n)}</i>`;
function hydrateIcons(root = document) {
  root.querySelectorAll('i[data-icon]').forEach(el => { if (!el.firstChild) el.innerHTML = svg(el.dataset.icon); });
}
function setIcon(el, n) {
  if (!el) return;
  const i = el.matches('i[data-icon]') ? el : el.querySelector('i[data-icon]');
  if (i && i.dataset.icon !== n) { i.dataset.icon = n; i.innerHTML = svg(n); }
}

// ------------------------------------------------------------- utils
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
function fmt(s) {
  s = Math.max(0, Math.floor(s || 0));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
  return h ? `${h}:${pad(m)}:${pad(x)}` : `${m}:${pad(x)}`;
}
function fmtLong(sec) {
  const m = Math.round(sec / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr ${m % 60} min`;
}
const shuffleArr = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const uid = () => Math.random().toString(36).slice(2, 10);
const isMobile = () => matchMedia('(max-width: 780px)').matches;
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const art = (url, cls = '') => `<div class="art ${cls}" style="background-image:url('${esc(url)}')"></div>`;

// ------------------------------------------------------------- track cleanup
function cleanArtist(a) {
  return String(a || '').replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').replace(/\s*official$/i, '').trim() || 'Unknown artist';
}
function cleanTitle(t, artist) {
  let s = String(t || '');
  s = s.replace(/\s*[([【][^)\]】]*(official|video|audio|lyric|visuali[sz]er|4k|8k|hd|full song|remaster|explicit|song)[^)\]】]*[)\]】]/gi, '');
  s = s.split(/\s*[|｜]\s*/)[0];
  s = s.replace(/\b(official\s+(music\s+)?video|official\s+audio|official\s+lyric(al)?\s+video|full\s+(video\s+)?song|video\s+song|lyrical(\s+video)?|lyric\s+video|with\s+lyrics|\(?lyrics\)?|4k|8k|hd)\b/gi, '');
  if (artist) s = s.replace(new RegExp('^' + escRe(artist) + '\\s*[-–—:]\\s*', 'i'), '');
  s = s.replace(/\s{2,}/g, ' ').replace(/^[\s\-–—:|,]+|[\s\-–—:|,]+$/g, '').trim();
  return s || String(t || 'Unknown');
}
const titleCase = x => x === x.toUpperCase() && /[A-Z]/.test(x) ? x.toLowerCase().replace(/(^|[\s(-])\p{L}/gu, c => c.toUpperCase()) : x;
function tidySong(x) {
  x = x.replace(/\s*\((hindi|tamil|telugu|punjabi|english|marathi|bengali|kannada|malayalam)\)/gi, '')
    .replace(/\b(full\s+video|full\s+audio|audio\s+song|title\s+track\s+video|official)\b/gi, '').replace(/\s{2,}/g, ' ').trim();
  if (x.includes(',')) { // "SATRANGA Ranbir Kapoor, Rashmika" -> "SATRANGA"
    const m = x.match(/^([\p{Lu}\d'’ ]{3,}?)\s+\p{Lu}\p{Ll}/u);
    if (m) x = m[1];
  }
  return titleCase(x.replace(/[\s\-–—:,]+$/, '').trim()) || x;
}
function albumFrom(title, name) {
  const okAlbum = a => a && a.length <= 32 && !/[,&]|\bsingh\b|\bkapoor\b|\bkhan\b|\bft\.?\b|feat|lyric|video|audio/i.test(a);
  const colon = name.match(/^([^:]{2,24}?)\s*:\s*(.+)$/);
  if (colon && !/\d:\d/.test(name)) return { song: tidySong(colon[2]), album: titleCase(colon[1].trim()) };
  const dash = name.split(/\s+[-–—]\s+/);
  if (dash.length > 1) {
    const a = dash.slice(1).join(' - ').replace(/\s*\(from.*$/i, '').trim();
    return { song: tidySong(dash[0]), album: okAlbum(a) ? titleCase(a) : '' };
  }
  const from = name.match(/^(.*?)\s*\(from\s+["“']?([^"”')]+)["”']?\)/i);
  if (from) return { song: tidySong(from[1]), album: from[2].trim() };
  const parts = String(title || '').split(/\s*[|｜]\s*/).map(x => x.trim()).filter(Boolean);
  if (parts.length >= 3) {
    const a = parts[1].replace(/^(movie|film|album)\s*[-:]\s*/i, '').replace(/[()[\]]/g, '').trim();
    if (okAlbum(a)) return { song: tidySong(name), album: titleCase(a) };
  }
  return { song: tidySong(name), album: '' };
}
function norm(t) {
  if (!t) return t;
  const artist = cleanArtist(t.artist);
  const title = t.title || t.name;
  const sa = albumFrom(title, cleanTitle(title, artist));
  return {
    id: t.id,
    title,
    name: sa.song,
    album: sa.album,
    artist,
    duration: t.duration || 0,
    ...(t.auto ? { auto: true } : {}),
    thumb: `${API}/api/thumb/${t.id}`,
  };
}

// ------------------------------------------------------------- api
const apiCache = new Map();
function api(path) {
  if (apiCache.has(path)) return apiCache.get(path);
  const p = fetch(API + path).then(async r => {
    const j = await r.json().catch(() => ({ error: 'Bad response' }));
    if (!r.ok || j.error) throw new Error(j.error || r.statusText);
    return j;
  });
  apiCache.set(path, p);
  p.catch(() => apiCache.delete(path));
  return p;
}
const searchApi = (q, limit = 24) => api(`/api/search?q=${encodeURIComponent(q)}&limit=${limit}`).then(a => a.map(norm));
const relatedApi = id => api(`/api/related/${id}`).then(a => a.map(norm));

// ------------------------------------------------------------- state
const DEFAULT = {
  queue: [], index: -1, unshuffled: null, context: null,
  shuffle: false, repeat: 'off', autoplay: true,
  volume: 0.8, muted: false, speed: 1, pos: 0,
  eq: [0, 0, 0, 0, 0], eqPreset: 'Flat',
  liked: [], playlists: [], history: [], searches: [],
  rpOpen: false, rpTab: 'queue',
  plays: {}, profile: { name: 'You' }, compact: false, sort: { key: '', dir: 'asc' },
};
let S;
try { S = Object.assign({}, DEFAULT, JSON.parse(localStorage.getItem('tunewave') || '{}')); }
catch { S = { ...DEFAULT }; }
['queue', 'liked', 'history', 'unshuffled'].forEach(k => { if (Array.isArray(S[k])) S[k] = S[k].map(norm); });
(S.playlists || []).forEach(p => { p.tracks = p.tracks.map(norm); });
let saveTimer;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem('tunewave', JSON.stringify(S)); } catch { /* quota */ } }, 250);
}

const REG = new Map();      // id -> track (everything rendered)
const LISTS = new Map();    // list key -> {tracks,label,href,key}
let listSeq = 0;
function regList(tracks, label, href = null, key = null) {
  key = key || 'l' + (++listSeq);
  tracks.forEach(t => REG.set(t.id, t));
  LISTS.set(key, { tracks, label, href, key });
  return key;
}
function getCol(key) {
  if (key === 'liked') return { tracks: S.liked, label: 'Liked Songs', href: '#/liked', key };
  if (key === 'recent') return { tracks: S.history, label: 'Recently played', href: '#/recent', key };
  if (key === 'downloads') return { tracks: DL.tracks, label: 'Downloads', href: '#/downloads', key };
  if (key && key.startsWith('pl:')) {
    const p = S.playlists.find(p => p.id === key.slice(3));
    return p && { tracks: p.tracks, label: p.name, href: '#/playlist/' + p.id, key };
  }
  return LISTS.get(key);
}
function findTrack(id) {
  return REG.get(id) || DL.tracks.find(t => t.id === id) || S.queue.find(t => t.id === id) || S.liked.find(t => t.id === id) ||
    S.history.find(t => t.id === id) || S.playlists.flatMap(p => p.tracks).find(t => t.id === id);
}
const current = () => S.queue[S.index];
const isLiked = id => S.liked.some(t => t.id === id);

// ------------------------------------------------------------- audio core
const audio = $('#audio');
if (NATIVE) audio.crossOrigin = 'anonymous';   // lets the equalizer read audio from the in-app server
let retried = null, pendingSeek = 0, errCount = 0, extending = false, seeking = false;

function setQueue(tracks, i = 0, ctx = null, shuffleIt = false) {
  tracks = tracks.map(norm);
  if (!tracks.length) return;
  S.queue = tracks; S.context = ctx; S.unshuffled = null;
  if (shuffleIt) S.shuffle = true;
  if (S.shuffle) {
    S.unshuffled = tracks.slice();
    const first = shuffleIt ? null : tracks[i];
    const rest = shuffleArr(tracks.filter((_, j) => shuffleIt || j !== i));
    S.queue = first ? [first, ...rest] : rest;
    i = 0;
  }
  S.index = i;
  updateModes();
  loadTrack(true);
}

function loadTrack(autoplay = true, startAt = 0) {
  const t = current();
  if (!t) return;
  pendingSeek = startAt;
  S.pos = startAt;
  audio.src = `${API}/api/stream/${t.id}`;
  audio.defaultPlaybackRate = audio.playbackRate = S.speed;
  if (autoplay) {
    setLoading(true);
    maybeEq();
    audio.play().catch(err => { if (err.name !== 'AbortError') setLoading(false); });
    addHistory(t);
  }
  updateNowPlaying();
  save();
  prefetchNext();
}

function togglePlay() {
  const t = current();
  if (!t) { toast('Search and pick a song to play'); return; }
  if (!audio.getAttribute('src')) { loadTrack(true, S.pos || 0); return; }
  if (audio.paused) { maybeEq(); audio.play().catch(() => {}); } else audio.pause();
}

async function next(auto = false) {
  if (auto && sleep.eot) { sleep.eot = false; updateSleepLabel(); audio.pause(); toast('Sleep timer: goodnight 🌙'); return; }
  if (S.index < S.queue.length - 1) { S.index++; loadTrack(true); return; }
  if (S.repeat === 'all' && S.queue.length) { S.index = 0; loadTrack(true); return; }
  if (S.autoplay && current()) {
    if (extending) return;
    extending = true; setLoading(true);
    const added = await extendRadio(current()).catch(() => 0);
    extending = false;
    if (added) { S.index++; loadTrack(true); toast('Autoplay: similar songs added'); return; }
    setLoading(false);
  }
  if (auto) { audio.pause(); audio.currentTime = 0; }
  else toast('End of queue');
}

function prev() {
  if (audio.currentTime > 3 || S.index <= 0) {
    if (audio.getAttribute('src')) audio.currentTime = 0;
    else { S.pos = 0; updateSeek(); }
    return;
  }
  S.index--; loadTrack(true);
}

async function extendRadio(seed) {
  const rel = await relatedApi(seed.id);
  const have = new Set(S.queue.map(t => t.id));
  const recent = new Set(S.history.slice(0, 15).map(t => t.id));
  let add = rel.filter(t => !have.has(t.id) && !recent.has(t.id));
  if (add.length < 5) add = rel.filter(t => !have.has(t.id));
  add = add.slice(0, 20).map(t => ({ ...t, auto: true }));
  S.queue.push(...add);
  if (S.unshuffled) S.unshuffled.push(...add);
  save(); renderRP();
  return add.length;
}

function prefetchNext() {
  const n = S.queue[S.index + 1];
  if (n) fetch(`${API}/api/prepare/${n.id}`).catch(() => {});
  else if (S.autoplay && current()) relatedApi(current().id).catch(() => {});
}

function enqueue(t, playNext = false) {
  t = norm(t);
  if (!current()) { setQueue([t], 0, null); return; }
  if (current().id === t.id) { toast('Already playing'); return; }
  const ex = S.queue.findIndex(x => x.id === t.id);
  if (ex > -1) { S.queue.splice(ex, 1); if (ex < S.index) S.index--; }
  if (playNext) S.queue.splice(S.index + 1, 0, t);
  else {
    let pos = S.queue.findIndex((x, j) => j > S.index && x.auto);
    if (pos < 0) pos = S.queue.length;
    S.queue.splice(pos, 0, t);
  }
  if (S.unshuffled && !S.unshuffled.some(x => x.id === t.id)) S.unshuffled.push(t);
  toast(playNext ? `"${t.name}" will play next` : `Added "${t.name}" to queue`);
  save(); renderRP(); prefetchNext();
}

function removeFromQueue(i) {
  if (i === S.index) return;
  const [t] = S.queue.splice(i, 1);
  if (i < S.index) S.index--;
  if (S.unshuffled && t) S.unshuffled = S.unshuffled.filter(x => x.id !== t.id);
  save(); renderRP();
}

function moveInArray(arr, from, to) {
  const [x] = arr.splice(from, 1);
  arr.splice(to > from ? to - 1 : to, 0, x);
}

function toggleShuffle() {
  S.shuffle = !S.shuffle;
  const cur = current();
  if (S.shuffle) {
    S.unshuffled = S.queue.slice();
    const rest = shuffleArr(S.queue.filter((_, j) => j !== S.index));
    S.queue = cur ? [cur, ...rest] : rest;
    S.index = cur ? 0 : -1;
  } else if (S.unshuffled) {
    const ids = new Set(S.unshuffled.map(t => t.id));
    S.queue = [...S.unshuffled, ...S.queue.filter(t => !ids.has(t.id))];
    S.index = cur ? S.queue.findIndex(t => t.id === cur.id) : -1;
    S.unshuffled = null;
  }
  toast(S.shuffle ? 'Shuffle on' : 'Shuffle off');
  updateModes(); save(); renderRP(); prefetchNext();
}
function cycleRepeat() {
  S.repeat = { off: 'all', all: 'one', one: 'off' }[S.repeat];
  toast({ off: 'Repeat off', all: 'Repeat all', one: 'Repeat one' }[S.repeat]);
  updateModes(); save();
}

function addHistory(t) {
  t = norm(t);
  S.plays[t.id] = (S.plays[t.id] || 0) + 1;
  S.history = [t, ...S.history.filter(x => x.id !== t.id)].slice(0, 100);
  renderLibSoon();
}

async function startRadio(t) {
  toast(`Starting "${t.name}" radio…`);
  try {
    const rel = await relatedApi(t.id);
    setQueue([norm(t), ...rel.filter(x => x.id !== t.id)], 0, { key: null, label: `${t.name} Radio`, href: null });
  } catch { toast('Could not start radio', true); }
}

// ---- offline downloads (Android app): songs are saved inside the app and play without internet
const DL = { tracks: [], ids: new Set(), busy: new Map(), timer: null };
async function refreshDownloads() {
  if (!NATIVE) return;
  try {
    const list = await fetch(`${API}/api/saved`).then(r => r.json());
    const done = list.filter(x => !x.status);
    DL.tracks = done.map(norm);
    DL.ids = new Set(done.map(x => x.id));
    const busy = new Map(list.filter(x => x.status).map(x => [x.id, x]));
    const failed = [...busy.values()].filter(x => x.status === 'error' && DL.busy.get(x.id)?.status !== 'error');
    failed.forEach(x => toast(`Download failed: ${findTrack(x.id)?.name || 'song'}`, true));
    const finished = [...DL.busy.keys()].filter(id => DL.ids.has(id));
    if (finished.length === 1) toast(`Downloaded "${findTrack(finished[0])?.name || 'song'}" ✓`);
    else if (finished.length > 1) toast(`${finished.length} songs downloaded ✓`);
    DL.busy = busy;
    if (routeName === 'downloads') route(true);
    clearTimeout(DL.timer);
    if ([...busy.values()].some(x => x.status !== 'error')) DL.timer = setTimeout(refreshDownloads, 1500);
  } catch { /* server starting */ }
}
async function removeDownload(t) {
  await fetch(`${API}/api/unsave/${t.id}`).catch(() => {});
  toast(`Removed download "${t.name}"`);
  refreshDownloads();
}
function vDownloads() {
  document.documentElement.style.setProperty('--dyn', '29,120,180');
  const busy = [...DL.busy.values()];
  const working = busy.filter(x => x.status !== 'error');
  const sub = `<b>${DL.tracks.length} songs</b> · play without internet` + (working.length ? ` · downloading ${working.length}…` : '');
  const progress = working.map(x => {
    const t = findTrack(x.id);
    return `<div class="set-row"><div>${esc(t?.name || x.id)}<small>${x.status === 'queued' ? 'Waiting…' : `Downloading… ${x.progress || 0}%`}</small></div></div>`;
  }).join('');
  setView(hero({ artHtml: `<div class="art recent">${icon('download')}</div>`, kind: 'Offline', title: 'Downloads', sub }) +
    (progress ? `<div class="panel-box">${progress}</div>` : '') +
    (DL.tracks.length ? actionsBar('downloads') + trackList(DL.tracks, 'downloads')
      : emptyState('download', 'No downloads yet', 'Tap ⋮ on any song and choose "Download" to listen offline.')));
}

function download(t) {
  if (NATIVE) {
    t = norm(t);
    if (DL.ids.has(t.id)) { toast(`"${t.name}" is already downloaded`); return; }
    REG.set(t.id, t);
    const q = new URLSearchParams({ title: t.name, artist: t.artist, duration: t.duration });
    fetch(`${API}/api/save/${t.id}?${q}`).then(r => r.json())
      .then(() => { toast(`Downloading "${t.name}"…`); DL.busy.set(t.id, { id: t.id, status: 'queued' }); refreshDownloads(); })
      .catch(() => toast('Download failed', true));
    return;
  }
  const a = document.createElement('a');
  a.href = `/api/download/${t.id}`;
  a.download = '';
  document.body.appendChild(a); a.click(); a.remove();
  toast(`Downloading "${t.name}"…`);
}

// ------------------------------------------------------------- likes / playlists
function toggleLike(t) {
  t = norm(t);
  if (isLiked(t.id)) { S.liked = S.liked.filter(x => x.id !== t.id); toast('Removed from Liked Songs'); }
  else { S.liked.unshift(t); toast('Added to Liked Songs 💚'); }
  save(); refreshLikes(); renderLib();
  if (routeName === 'liked') route();
}
function refreshLikes() {
  $$('[data-like]').forEach(b => {
    const on = isLiked(b.dataset.like);
    b.classList.toggle('on', on);
    setIcon(b, on ? 'heartFill' : 'heart');
  });
}
function createPlaylist(name, tracks = []) {
  const p = { id: uid(), name: name || `My Playlist #${S.playlists.length + 1}`, tracks: tracks.map(norm), created: Date.now() };
  S.playlists.unshift(p);
  save(); renderLib();
  return p;
}
function addToPlaylist(pid, t) {
  const p = S.playlists.find(p => p.id === pid);
  if (!p) return;
  t = norm(t);
  if (p.tracks.some(x => x.id === t.id)) { toast(`Already in ${p.name}`); return; }
  p.tracks.push(t);
  save(); renderLib(); toast(`Added to ${p.name}`);
  if (routeName === 'playlist' && routeArg === pid) route(true);
}
function removeFromPlaylist(pid, id) {
  const p = S.playlists.find(p => p.id === pid);
  if (!p) return;
  p.tracks = p.tracks.filter(t => t.id !== id);
  save(); renderLib(); toast(`Removed from ${p.name}`);
  if (routeName === 'playlist' && routeArg === pid) route(true);
}
function renamePlaylist(pid) {
  const p = S.playlists.find(p => p.id === pid);
  if (!p) return;
  promptText('Edit details', p.name, name => {
    p.name = name || p.name; save(); renderLib();
    if (routeName === 'playlist') route(true);
  });
}
function deletePlaylist(pid) {
  const p = S.playlists.find(p => p.id === pid);
  if (!p) return;
  openModal(`<h3>Delete playlist?</h3><p style="color:var(--muted)">This will delete <b style="color:var(--text)">${esc(p.name)}</b> from Your Library.</p>
    <div class="btns"><button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="delOk">Delete</button></div>`, m => {
    $('#delOk', m).onclick = () => {
      S.playlists = S.playlists.filter(x => x.id !== pid);
      save(); renderLib(); closeModal(); toast('Playlist deleted');
      if (routeName === 'playlist' && routeArg === pid) location.hash = '#/library';
    };
  });
}
function newPlaylistFlow(withTrack) {
  promptText('Create playlist', `My Playlist #${S.playlists.length + 1}`, name => {
    const p = createPlaylist(name, withTrack ? [withTrack] : []);
    toast(withTrack ? `Added to ${p.name}` : `Created ${p.name}`);
    if (!withTrack) location.hash = '#/playlist/' + p.id;
  });
}

// ------------------------------------------------------------- equalizer (Web Audio)
const EQ_FREQS = [60, 230, 910, 3600, 14000];
const EQ_PRESETS = {
  'Flat': [0, 0, 0, 0, 0], 'Bass Boost': [7, 4, 0, 0, 1], 'Bass Reducer': [-6, -3, 0, 0, 0],
  'Vocal': [-2, -1, 4, 3, 0], 'Treble Boost': [0, 0, 0, 4, 7], 'Pop': [-1, 2, 4, 2, -1],
  'Rock': [5, 2, -2, 2, 5], 'Electronic': [5, 2, 0, 2, 4], 'Acoustic': [3, 1, 1, 2, 2], 'Lo-fi': [3, 1, 0, -3, -7],
  'Loudness': [6, 2, 0, 2, 6], 'Late Night': [-2, 0, 2, 1, -3],
};
let actx = null, eqNodes = [];
function maybeEq(force = false) {
  if (!actx && !force && S.eq.every(g => g === 0)) return;
  try {
    if (!actx) {
      actx = new (window.AudioContext || window.webkitAudioContext)();
      let node = actx.createMediaElementSource(audio);
      eqNodes = EQ_FREQS.map((f, i) => {
        const b = actx.createBiquadFilter();
        b.type = i === 0 ? 'lowshelf' : i === EQ_FREQS.length - 1 ? 'highshelf' : 'peaking';
        b.frequency.value = f; b.Q.value = 1;
        node.connect(b); node = b; return b;
      });
      node.connect(actx.destination);
    }
    eqNodes.forEach((b, i) => { b.gain.value = S.eq[i] || 0; });
    if (actx.state === 'suspended') actx.resume();
  } catch (e) { console.warn('EQ unavailable', e); }
  $('#eqBtn').classList.toggle('on', S.eq.some(g => g !== 0));
}
function openEq() {
  const bandLabel = f => f >= 1000 ? (f / 1000) + 'k' : f;
  openModal(`<h3>Equalizer <button class="icon-btn" data-close>${icon('close')}</button></h3>
    <div class="opt-list" id="eqPresets">${Object.keys(EQ_PRESETS).map(n => `<button data-p="${n}" class="${S.eqPreset === n ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="eq">${EQ_FREQS.map((f, i) => `<div class="eq-band"><b id="eqv${i}">${S.eq[i] > 0 ? '+' : ''}${S.eq[i]} dB</b>
      <input type="range" min="-12" max="12" step="1" value="${S.eq[i]}" data-band="${i}"><span>${bandLabel(f)}Hz</span></div>`).join('')}</div>
    <p class="note">EQ runs in your browser with the Web Audio API.</p>`, m => {
    const sync = () => {
      $$('[data-band]', m).forEach(r => { r.value = S.eq[r.dataset.band]; });
      S.eq.forEach((g, i) => { $('#eqv' + i, m).textContent = `${g > 0 ? '+' : ''}${g} dB`; });
      $$('#eqPresets button', m).forEach(b => b.classList.toggle('on', b.dataset.p === S.eqPreset));
    };
    $('#eqPresets', m).onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      S.eqPreset = b.dataset.p; S.eq = EQ_PRESETS[b.dataset.p].slice();
      sync(); maybeEq(true); save();
    };
    $$('[data-band]', m).forEach(r => r.oninput = () => {
      S.eq[r.dataset.band] = +r.value; S.eqPreset = 'Custom';
      sync(); maybeEq(true); save();
    });
  });
}

// ------------------------------------------------------------- sleep timer
const sleep = { until: 0, eot: false, timer: null };
function setSleep(min) {
  sleep.until = 0; sleep.eot = false;
  if (min === 'eot') sleep.eot = true;
  else if (min) sleep.until = Date.now() + min * 60000;
  clearInterval(sleep.timer);
  if (sleep.until) sleep.timer = setInterval(tickSleep, 1000);
  updateSleepLabel();
  toast(min ? (min === 'eot' ? 'Will stop after this song' : `Sleep timer: ${min} min`) : 'Sleep timer off');
}
function tickSleep() {
  const left = sleep.until - Date.now();
  if (left <= 0) {
    clearInterval(sleep.timer); sleep.until = 0; updateSleepLabel();
    const v0 = audio.volume; let k = 0;
    const fade = setInterval(() => {
      k++; audio.volume = Math.max(0, v0 * (1 - k / 20));
      if (k >= 20) { clearInterval(fade); audio.pause(); applyVolume(); toast('Sleep timer: goodnight 🌙'); }
    }, 150);
    return;
  }
  updateSleepLabel();
}
function updateSleepLabel() {
  const l = $('#sleepLabel');
  if (sleep.until) l.textContent = fmt((sleep.until - Date.now()) / 1000);
  else l.textContent = sleep.eot ? 'End of song' : 'Sleep';
  $('#sleepBtn').classList.toggle('on', !!(sleep.until || sleep.eot));
}
function openSleep() {
  const opts = [[0, 'Off'], [5, '5 min'], [10, '10 min'], [15, '15 min'], [30, '30 min'], [45, '45 min'], [60, '1 hour'], [90, '1.5 hours'], ['eot', 'End of song']];
  openModal(`<h3>Sleep timer <button class="icon-btn" data-close>${icon('close')}</button></h3>
    <div class="opt-list">${opts.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div>`, m => {
    $('.opt-list', m).onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      const v = b.dataset.v; setSleep(v === 'eot' ? 'eot' : +v); closeModal();
    };
  });
}

// ------------------------------------------------------------- speed
const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
function cycleSpeed() {
  S.speed = SPEEDS[(SPEEDS.indexOf(S.speed) + 1) % SPEEDS.length] || 1;
  audio.defaultPlaybackRate = audio.playbackRate = S.speed;
  $('#speedLabel').textContent = S.speed + 'x';
  $('#speedBtn').classList.toggle('on', S.speed !== 1);
  toast(`Playback speed ${S.speed}x`); save();
}

// ------------------------------------------------------------- volume
function applyVolume() {
  audio.volume = S.muted ? 0 : S.volume;
  const v = S.muted ? 0 : Math.round(S.volume * 100);
  const vb = $('#volBar'); vb.value = v; vb.style.setProperty('--p', v + '%');
  setIcon($('#muteBtn'), v === 0 ? 'volumeMute' : v < 50 ? 'volumeLow' : 'volume');
}
function setVolume(v) { S.volume = Math.min(1, Math.max(0, v)); S.muted = S.volume === 0; applyVolume(); save(); }

// ------------------------------------------------------------- UI: player
function setLoading(on) {
  $$('#playBtn, .full [data-act="play"]').forEach(b => {
    b.classList.toggle('loading', on);
    setIcon(b, on ? 'spinner' : (audio.paused ? 'play' : 'pause'));
  });
}
function updatePlayState() {
  const playing = !audio.paused;
  $$('#playBtn, .full [data-act="play"]').forEach(b => { if (!b.classList.contains('loading')) setIcon(b, playing ? 'pause' : 'play'); });
  const t = current();
  document.title = t ? `${playing ? '▶ ' : ''}${t.name} • ${t.artist}` : 'Dhun By Anant';
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
  nativeMedia();
  markPlaying();
}
// Android: media notification + lock screen controls, and keeps music going with the screen off
function nativeMedia() {
  if (!NATIVE || !Native.MediaControls) return;
  const t = current();
  if (!t) return;
  Native.MediaControls.update({ id: t.id, title: t.name, artist: t.artist, playing: !audio.paused,
    position: audio.currentTime || 0, duration: isFinite(audio.duration) ? audio.duration : t.duration }).catch(() => {});
}
function updateModes() {
  $$('#shuffleBtn, .full [data-act="shuffle"]').forEach(b => b.classList.toggle('on', S.shuffle));
  $$('#repeatBtn, .full [data-act="repeat"]').forEach(b => {
    b.classList.toggle('on', S.repeat !== 'off');
    setIcon(b, S.repeat === 'one' ? 'repeatOne' : 'repeat');
  });
  audio.loop = S.repeat === 'one';
}
function totalDuration() {
  const d = audio.duration;
  return isFinite(d) && d > 0 ? d : (current()?.duration || 0);
}
function updateSeek() {
  const dur = totalDuration();
  const pos = audio.getAttribute('src') ? audio.currentTime : (S.pos || 0);
  const v = dur ? Math.round(pos / dur * 1000) : 0;
  for (const id of ['seekBar', 'fullSeek']) {
    const r = $('#' + id); r.value = v; r.style.setProperty('--p', v / 10 + '%');
  }
  $('#curTime').textContent = $('#fullCur').textContent = fmt(pos);
  $('#durTime').textContent = $('#fullDur').textContent = fmt(dur);
  $('#miniProgress').style.width = v / 10 + '%';
}
function seekTo(frac) {
  const dur = totalDuration();
  if (!dur) return;
  if (audio.getAttribute('src')) audio.currentTime = frac * dur;
  else { S.pos = frac * dur; updateSeek(); }
}

function updateNowPlaying() {
  const t = current();
  const likeBtns = [$('#pLike'), $('#fullLike')];
  if (!t) {
    $('#pTitle').textContent = 'Nothing playing';
    $('#pArtist').textContent = 'Search a song to start';
    $('#pArt').style.backgroundImage = '';
    likeBtns.forEach(b => b.removeAttribute('data-like'));
    renderRP(); return;
  }
  $('#pArt').style.backgroundImage = `url('${t.thumb}')`;
  $('#pTitle').textContent = t.name;
  $('#pTitle').title = t.title;
  $('#pArtist').innerHTML = `<a href="#/artist/${encodeURIComponent(t.artist)}">${esc(t.artist)}</a>`;
  likeBtns.forEach(b => { b.dataset.like = t.id; b.dataset.act = 'like'; });
  $('#fullArt').style.backgroundImage = `url('${API}/api/thumb/${t.id}?s=max'), url('${t.thumb}')`;
  $('#fullTitle').textContent = t.name;
  $('#fullArtist').textContent = t.artist;
  $('#fullSrc').textContent = S.context?.label || 'Your queue';
  refreshLikes(); updatePlayState(); updateSeek(); dynColor(t);
  if ('mediaSession' in navigator) {
    navigator.mediaSession.metadata = new MediaMetadata({
      title: t.name, artist: t.artist, album: t.album || S.context?.label || 'Dhun By Anant',
      artwork: [{ src: (API || location.origin) + `/api/thumb/${t.id}?s=max`, sizes: '1280x720', type: 'image/jpeg' }],
    });
  }
  LYR.id !== t.id && (LYR = { id: null });
  if ((S.rpOpen && S.rpTab === 'lyrics') || $('#full').classList.contains('open') || (S.rpOpen && S.rpTab === 'playing')) loadLyrics();
  renderRP();
}

function dynColor(t) {
  const img = new Image();
  img.onload = () => {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 24;
      const x = c.getContext('2d'); x.drawImage(img, 0, 0, 24, 24);
      const d = x.getImageData(0, 0, 24, 24).data;
      let r = 0, g = 0, b = 0, w = 0;
      for (let i = 0; i < d.length; i += 4) {
        const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
        const wt = (mx - mn) + 4 + (mx > 30 ? 4 : 0);
        r += d[i] * wt; g += d[i + 1] * wt; b += d[i + 2] * wt; w += wt;
      }
      r /= w; g /= w; b /= w;
      const k = 190 / Math.max(r, g, b, 1);
      const col = [r, g, b].map(v => Math.round(Math.min(255, v * Math.min(k, 2.2))));
      document.documentElement.style.setProperty('--dyn', col.join(','));
    } catch { /* ignore */ }
  };
  img.crossOrigin = 'anonymous';
  img.src = `${API}/api/thumb/${t.id}`;
}

// mark playing rows / cards everywhere
function markPlaying() {
  const id = current()?.id, playing = !audio.paused;
  const bars = `<span class="bars${playing ? '' : ' paused'}"><span></span><span></span><span></span></span>`;
  $$('.track[data-id]').forEach(r => {
    const on = r.dataset.id === id;
    r.classList.toggle('playing', on);
    const num = r.querySelector('.num');
    if (num) num.innerHTML = on ? bars : (+r.dataset.i + 1);
    setIcon(r.querySelector('.pbtn'), on && playing ? 'pause' : 'play');
  });
  $$('.card[data-id], .top-card[data-id], .quick-item[data-id]').forEach(c => {
    const on = c.dataset.id === id && playing;
    c.classList.toggle('playing', on);
    setIcon(c.querySelector('.fab, .mini-play'), on ? 'pause' : 'play');
  });
  $$('[data-act="play-col"]').forEach(b => setIcon(b, S.context?.key && S.context.key === b.dataset.col && playing ? 'pause' : 'play'));
  $$('.lib-item').forEach(li => li.classList.toggle('playing', !!S.context?.key && S.context.key === li.dataset.col));
  $$('.q-item').forEach(q => q.classList.toggle('playing', +q.dataset.i === S.index));
}

// ------------------------------------------------------------- lyrics
let LYR = { id: null };
function parseLRC(txt) {
  const out = [];
  for (const line of txt.split(/\r?\n/)) {
    const tags = [...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    const text = line.replace(/\[[^\]]*\]/g, '').trim();
    for (const m of tags) out.push({ t: +m[1] * 60 + +m[2], text: text || '♪' });
  }
  return out.sort((a, b) => a.t - b.t);
}
async function loadLyrics() {
  const t = current();
  if (!t || LYR.id === t.id) return;
  LYR = { id: t.id, loading: true };
  renderLyricsAll();
  try {
    const q = new URLSearchParams({ title: t.name, artist: t.artist, full: t.title, duration: t.duration });
    const r = await fetch(API + '/api/lyrics?' + q).then(r => r.json());
    if (LYR.id !== t.id) return;
    LYR = { id: t.id, lines: r.synced ? parseLRC(r.synced) : null, plain: r.plain || null, src: r.source || '' };
  } catch { LYR = { id: t.id }; }
  LYR.active = -1;
  renderLyricsAll();
}
function lyricsHTML() {
  const t = current();
  if (!t) return `<div class="lyr-msg">Play a song to see lyrics</div>`;
  if (LYR.loading || LYR.id !== t.id) return `<div class="lyr-msg">Looking for lyrics…</div>`;
  if (LYR.lines?.length) return `<div class="lyrics" data-sync>${LYR.lines.map((l, i) => `<p data-t="${l.t}" data-li="${i}">${esc(l.text)}</p>`).join('')}<div class="src">Lyrics: ${esc(LYR.src)} · lrclib.net</div></div>`;
  if (LYR.plain) return `<div class="lyrics plain">${LYR.plain.split('\n').map(l => `<p>${esc(l) || '&nbsp;'}</p>`).join('')}<div class="src">Lyrics: ${esc(LYR.src)} · lrclib.net</div></div>`;
  return `<div class="lyr-msg">${icon('mic')}<br>Lyrics not available for this song</div>`;
}
function renderLyricsAll() {
  if (S.rpOpen && (S.rpTab === 'lyrics' || S.rpTab === 'playing')) renderRP();
  $('#fullLyrics').innerHTML = lyricsHTML();
  LYR.active = -1; syncLyrics();
}
function syncLyrics() {
  if (!LYR.lines?.length) return;
  const now = audio.currentTime + 0.25;
  let idx = -1;
  for (let i = 0; i < LYR.lines.length; i++) { if (LYR.lines[i].t <= now) idx = i; else break; }
  if (idx === LYR.active) return;
  LYR.active = idx;
  $$('.lyrics[data-sync]').forEach(box => {
    box.querySelectorAll('p').forEach((p, i) => { p.classList.toggle('on', i === idx); p.classList.toggle('past', i < idx); });
    const p = box.querySelector('p.on');
    const sc = box.closest('.rp-body, .full-lyrics');
    if (p && sc && sc.offsetParent) {
      const top = sc.scrollTop + p.getBoundingClientRect().top - sc.getBoundingClientRect().top - sc.clientHeight * 0.35;
      sc.scrollTo({ top, behavior: 'smooth' });
    }
  });
  const prevBox = $('.lyric-preview');
  if (prevBox && LYR.lines[idx]) {
    prevBox.innerHTML = LYR.lines.slice(Math.max(0, idx), idx + 5).map((l, k) => `<div style="color:${k === 0 ? '#fff' : ''}">${esc(l.text)}</div>`).join('');
  }
}

// ------------------------------------------------------------- right panel
function openRP(tab) {
  if (S.rpOpen && S.rpTab === tab && !isNarrow()) { S.rpOpen = false; }
  else { S.rpOpen = true; S.rpTab = tab; }
  if (isNarrow() && S.rpOpen) { // small screens: use full player / modal
    S.rpOpen = false;
    if (tab === 'queue') openQueueModal(); else openFull();
  }
  $('#app').classList.toggle('rp-open', S.rpOpen);
  if (S.rpOpen && (tab === 'lyrics' || tab === 'playing')) loadLyrics();
  save(); renderRP();
}
const isNarrow = () => matchMedia('(max-width: 1000px)').matches;
function renderRP() {
  $$('.rp-tabs [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === S.rpTab));
  ['#npBtn', '#queueBtn', '#lyricsBtn'].forEach((sel, i) =>
    $(sel).classList.toggle('on', S.rpOpen && S.rpTab === ['playing', 'queue', 'lyrics'][i]));
  if ($('#modal .queue-modal')) $('#modal .queue-modal').innerHTML = queueHTML();
  if (!S.rpOpen) return;
  const body = $('#rpBody');
  const keep = body.scrollTop;
  if (S.rpTab === 'queue') body.innerHTML = queueHTML();
  else if (S.rpTab === 'lyrics') { body.innerHTML = lyricsHTML(); LYR.active = -1; syncLyrics(); }
  else body.innerHTML = nowPlayingHTML();
  if (S.rpTab === 'queue') body.scrollTop = keep;
  markPlaying();
}
function nowPlayingHTML() {
  const t = current();
  if (!t) return `<div class="empty-state">${icon('music')}<h3>Nothing playing</h3><p>Play something to see it here.</p></div>`;
  const nx = S.queue[S.index + 1];
  let lyr = '<div style="color:var(--muted);font-size:14px;font-weight:500">Looking for lyrics…</div>';
  if (LYR.id === t.id && !LYR.loading) {
    lyr = LYR.lines?.length || LYR.plain
      ? (LYR.lines?.length ? LYR.lines.slice(0, 5).map(l => esc(l.text)) : LYR.plain.split('\n').slice(0, 6).map(esc)).map(l => `<div>${l}</div>`).join('')
      : '<div style="color:var(--muted);font-size:14px;font-weight:500">No lyrics found</div>';
  }
  return `<div class="art np-art" style="background-image:url('${t.thumb}')"></div>
    <div class="np-head"><div><div class="np-title">${esc(t.name)}</div><div class="np-artist"><a href="#/artist/${encodeURIComponent(t.artist)}">${esc(t.artist)}</a></div></div>
    <button class="icon-btn like-btn${isLiked(t.id) ? ' on' : ''}" data-act="like" data-like="${t.id}">${icon(isLiked(t.id) ? 'heartFill' : 'heart')}</button></div>
    <div class="np-box"><h4>Lyrics <button data-act="rp-tab" data-tab="lyrics">Show lyrics</button></h4><div class="lyric-preview">${lyr}</div></div>
    ${nx ? `<div class="np-box"><h4>Next in queue <button data-act="rp-tab" data-tab="queue">Open queue</button></h4>
      <div class="q-item" data-act="q-play" data-i="${S.index + 1}" data-id="${nx.id}">${art(nx.thumb)}<div class="meta"><div class="t">${esc(nx.name)}</div><div class="s">${esc(nx.artist)}</div></div></div></div>` : ''}
    <div class="np-box"><h4>Original title</h4><div style="color:var(--muted);font-size:13px;line-height:1.5">${esc(t.title)}</div></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="pill-btn" data-act="cur-radio">${icon('radio')}<span>Start radio</span></button><button class="pill-btn" data-act="cur-download">${icon('download')}<span>Download</span></button></div>`;
}
function qItem(t, i, removable) {
  REG.set(t.id, t);
  return `<div class="q-item${i === S.index ? ' playing' : ''}" data-act="q-play" data-i="${i}" data-id="${t.id}" ${removable ? `draggable="true" data-drag="queue"` : ''}>
    ${art(t.thumb)}<div class="meta"><div class="t">${esc(t.name)}</div><div class="s">${t.auto ? '<span class="tag">AUTO</span> ' : ''}${esc(t.artist)}</div></div>
    ${removable ? `<button class="icon-btn" data-act="q-remove" title="Remove">${icon('close')}</button>` : ''}
    <button class="icon-btn" data-act="q-more" title="More">${icon('more')}</button></div>`;
}
function queueHTML() {
  const t = current();
  if (!t) return `<div class="empty-state">${icon('queue')}<h3>Your queue is empty</h3><p>Add songs with “Add to queue”.</p></div>`;
  const up = S.queue.slice(S.index + 1);
  return `<div class="q-label">Now playing</div>${qItem(t, S.index, false)}
    <div class="q-label" style="margin-top:18px">Next ${S.context?.label ? 'from: ' + esc(S.context.label) : 'up'} ${up.length ? `<button data-act="q-clear">Clear</button>` : ''}</div>
    ${up.length ? up.map((x, k) => qItem(x, S.index + 1 + k, true)).join('') : `<div style="color:var(--muted);font-size:13px;padding:6px">Nothing queued.${S.autoplay ? ' Autoplay will add similar songs.' : ''}</div>`}
    <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:22px;padding:12px;background:var(--card);border-radius:8px;font-size:14px;cursor:pointer">
      <span><b>Autoplay</b><br><span style="color:var(--muted);font-size:12px">Keep playing similar songs when the queue ends</span></span>
      <input type="checkbox" id="autoplayChk" ${S.autoplay ? 'checked' : ''} style="accent-color:var(--accent);width:18px;height:18px"></label>`;
}
function openQueueModal() {
  openModal(`<h3>Queue <button class="icon-btn" data-close>${icon('close')}</button></h3><div class="queue-modal" style="max-height:65vh;overflow-y:auto">${queueHTML()}</div>`);
}

// ------------------------------------------------------------- full player
function openFull() {
  if (!current()) { toast('Nothing playing yet'); return; }
  $('#full').classList.add('open'); $('#full').setAttribute('aria-hidden', 'false');
  loadLyrics(); $('#fullLyrics').innerHTML = lyricsHTML(); LYR.active = -1; syncLyrics();
}
function closeFull() { $('#full').classList.remove('open'); $('#full').setAttribute('aria-hidden', 'true'); }

// ------------------------------------------------------------- sidebar library
let libT;
function renderLibSoon() { clearTimeout(libT); libT = setTimeout(renderLib, 200); }
function collageArt(tracks, cls = '') {
  const th = [...new Set(tracks.map(t => t.thumb))];
  if (!th.length) return `<div class="art empty ${cls}">${icon('music')}</div>`;
  if (th.length < 4) return art(th[0], cls);
  return `<div class="art collage ${cls}">${th.slice(0, 4).map(u => `<span style="background-image:url('${esc(u)}')"></span>`).join('')}</div>`;
}
function renderLib() {
  const h = location.hash;
  const items = [
    { col: 'liked', href: '#/liked', art: `<div class="art liked">${icon('heartFill')}</div>`, t: 'Liked Songs', s: `Playlist • ${S.liked.length} songs` },
    { col: 'recent', href: '#/recent', art: `<div class="art recent">${icon('clock')}</div>`, t: 'Recently played', s: `${S.history.length} songs` },
    ...S.playlists.map(p => ({ col: 'pl:' + p.id, href: '#/playlist/' + p.id, art: collageArt(p.tracks), t: p.name, s: `Playlist • ${p.tracks.length} songs` })),
  ];
  $('#libList').innerHTML = items.map(i => `<div class="lib-item${h === i.href ? ' active' : ''}" data-href="${i.href}" data-col="${i.col}" data-drop-col="${i.col}">
    ${i.art}<div class="meta"><div class="t">${esc(i.t)}</div><div class="s">${esc(i.s)}</div></div></div>`).join('') +
    (S.playlists.length ? '' : `<div class="lib-empty">No playlists yet.<br><button class="pill-btn" style="margin-top:8px" data-act="new-pl">${icon('plus')}Create playlist</button></div>`);
  markPlaying();
}

// ------------------------------------------------------------- rendering helpers
function trackRow(t, i, key, o = {}) {
  REG.set(t.id, t);
  const liked = isLiked(t.id);
  const plays = S.plays[t.id] || 0;
  return `<div class="track" data-id="${t.id}" data-list="${key}" data-i="${i}" ${o.drag ? `draggable="true" data-drag="${o.drag}"` : ''}>
    <div class="n"><span class="num">${i + 1}</span><button class="pbtn" data-act="play-row">${icon('play')}</button></div>
    <div class="info">${art(t.thumb)}<div style="min-width:0"><div class="t" title="${esc(t.title)}">${esc(t.name)}</div><div class="sub">${esc(t.artist)}</div></div></div>
    <div class="ar"><a href="#/artist/${encodeURIComponent(t.artist)}">${esc(t.artist)}</a></div>
    <div class="alb">${t.album ? `<a href="#/album/${encodeURIComponent(t.album)}">${esc(t.album)}</a>` : '<span style="color:var(--dim)">Single</span>'}</div>
    <div class="d">${fmt(t.duration)}</div>
    <div class="pc">${plays || ''}</div>
    <div class="acts">${o.addPid ? `<button class="pill-btn" data-act="pl-add" data-pid="${o.addPid}">Add</button>` :
      `<button class="icon-btn like-btn${liked ? ' on' : ''}" data-act="like" data-like="${t.id}" title="Save to Liked Songs">${icon(liked ? 'heartFill' : 'heart')}</button>
      <button class="icon-btn more" data-act="more" title="More options">${icon('more')}</button>`}</div></div>`;
}
function trackList(tracks, key, o = {}) {
  const h = (k, label, cls = '') => {
    if (!o.sortable) return `<div class="${cls}">${label}</div>`;
    const on = S.sort.key === k;
    return `<div class="${cls}${on ? ' sorted' + (S.sort.dir === 'asc' ? ' asc' : '') : ''}" data-sort="${k}">${label}</div>`;
  };
  return `<div class="tracks">${o.head === false ? '' : `<div class="tl-head"><div class="n">#</div>${h('title', 'Title')}${h('artist', 'Artist', 'ar')}${h('album', 'Album', 'alb')}${h('duration', 'Duration', 'd')}${h('plays', 'Play Count', 'pc')}<div></div></div>`}
    ${tracks.map((t, i) => trackRow(t, i, key, o)).join('')}</div>`;
}
function trackCard(t, i, key) {
  REG.set(t.id, t);
  return `<div class="card" data-id="${t.id}" data-list="${key}" data-i="${i}">
    <div class="art" style="background-image:url('${esc(t.thumb)}')"><button class="fab" data-act="play-card">${icon('play')}</button></div>
    <div class="t" title="${esc(t.title)}">${esc(t.name)}</div><div class="s">${esc(t.artist)}</div></div>`;
}
function colCard(col, artHtml, title, sub) {
  return `<div class="card" data-href="${col.href}"><div style="position:relative">${artHtml}
    <button class="fab" data-act="play-col" data-col="${col.key}">${icon('play')}</button></div>
    <div class="t">${esc(title)}</div><div class="s">${esc(sub)}</div></div>`;
}
const skeletonRow = n => `<div class="row">${Array.from({ length: n }, () => `<div class="card skeleton"><div class="art"></div><div class="t">.</div><div class="s">.</div></div>`).join('')}</div>`;
const skeletonList = n => `<div class="tracks">${Array.from({ length: n }, () => `<div class="track skeleton" style="grid-template-columns:42px 1fr"><div class="art" style="width:42px;height:42px"></div><div><div class="t">.</div><div class="s">.</div></div></div>`).join('')}</div>`;
function setView(html) { $('#view').innerHTML = html; markPlaying(); }
function hero({ artHtml, kind, title, sub }) {
  return `<div class="hero">${artHtml}<div style="min-width:0"><div class="kind">${esc(kind)}</div>
    <h1 class="${title.length > 22 ? 'long' : ''}">${esc(title)}</h1><div class="sub">${sub}</div></div></div>`;
}
function actionsBar(key, extra = '') {
  return `<div class="actions"><button class="fab" data-act="play-col" data-col="${key}" title="Play">${icon('play')}</button>
    <button class="icon-btn${S.shuffle ? ' on' : ''}" data-act="shuffle-col" data-col="${key}" title="Shuffle play">${icon('shuffle')}</button>${extra}</div>`;
}
function emptyState(ic, title, text, btn = '') {
  return `<div class="empty-state">${icon(ic)}<h3>${esc(title)}</h3><p>${esc(text)}</p>${btn}</div>`;
}

// ------------------------------------------------------------- views
const SHELVES = [
  ['Trending now', 'trending hindi songs 2026'],
  ['Bollywood Romance', 'bollywood romantic songs arijit singh'],
  ['Punjabi Hits', 'latest punjabi hit songs'],
  ['Global Top Hits', 'top global pop hits official audio'],
  ['Lo-fi & Chill', 'hindi lofi chill songs slowed reverb'],
  ['Old is Gold', '90s bollywood evergreen hits'],
  ['Party Mode', 'bollywood party dance songs'],
];
const GENRES = [
  ['Bollywood', 'latest bollywood songs', '#e13300'], ['Punjabi', 'punjabi hit songs', '#8d67ab'],
  ['Pop', 'top pop songs official audio', '#148a08'], ['Hip-Hop', 'hip hop hits official audio', '#bc5900'],
  ['Romantic', 'romantic hindi songs', '#e91e63'], ['Sad Songs', 'sad hindi songs', '#477d95'],
  ['Lo-fi', 'lofi hindi songs', '#5179a1'], ['Workout', 'gym workout motivation songs', '#777777'],
  ['Devotional', 'bhakti songs', '#d84000'], ['Indie', 'indian indie songs', '#a56752'],
  ['Desi Hip-Hop', 'desi hip hop songs', '#1e3264'], ['Retro', 'old hindi songs kishore kumar lata', '#bc5900'],
  ['Ghazal', 'best ghazals', '#8c1932'], ['Haryanvi', 'haryanvi hit songs', '#006450'],
  ['K-Pop', 'kpop hits official audio', '#e8115b'], ['Rock', 'rock classics official audio', '#e91429'],
  ['EDM', 'edm party hits official audio', '#0d73ec'], ['Sleep', 'calm sleep instrumental music', '#27856a'],
  ['Focus', 'lofi focus study beats', '#503750'], ['Party', 'party hits songs', '#af2896'],
];

async function vHome(arg, tok) {
  const hr = new Date().getHours();
  const greet = hr < 5 ? 'Good night' : hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const histKey = regList(S.history, 'Recently played', '#/recent', 'recent');
  const quick = [
    `<div class="quick-item" data-href="#/liked"><div class="art liked">${icon('heartFill')}</div><div class="t">Liked Songs</div><button class="mini-play" data-act="play-col" data-col="liked">${icon('play')}</button></div>`,
    ...S.playlists.slice(0, 3).map(p => `<div class="quick-item" data-href="#/playlist/${p.id}">${collageArt(p.tracks)}<div class="t">${esc(p.name)}</div><button class="mini-play" data-act="play-col" data-col="pl:${p.id}">${icon('play')}</button></div>`),
    ...S.history.slice(0, 8).map((t, i) => `<div class="quick-item" data-id="${t.id}" data-list="${histKey}" data-i="${i}">${art(t.thumb)}<div class="t">${esc(t.name)}</div><button class="mini-play" data-act="play-card">${icon('play')}</button></div>`),
  ].slice(0, 8);
  const seed = S.history[0];
  setView(`<h1 class="greet">${greet}</h1>
    <div class="quick">${quick.join('')}</div>
    ${S.history.length ? `<section class="section"><div class="section-head"><h2>Recently played</h2><a href="#/recent">Show all</a></div>
      <div class="row">${S.history.slice(0, 14).map((t, i) => trackCard(t, i, histKey)).join('')}</div></section>` : ''}
    ${seed ? `<section class="section" id="shelf-rel"><div class="section-head"><h2><small>Because you listened to</small>${esc(seed.name)}</h2></div>${skeletonRow(6)}</section>` : ''}
    ${SHELVES.map(([label], i) => `<section class="section" id="shelf-${i}"><div class="section-head"><h2>${esc(label)}</h2><a href="#/browse/${encodeURIComponent(label)}">Show all</a></div>${skeletonRow(6)}</section>`).join('')}`);

  const fill = async (sel, promise, label, href) => {
    try {
      const tracks = await promise;
      if (tok !== TOK) return;
      const el = $(sel); if (!el) return;
      const key = regList(tracks, label, href);
      el.querySelector('.row').outerHTML = `<div class="row">${tracks.map((t, i) => trackCard(t, i, key)).join('')}</div>`;
      markPlaying();
    } catch { const el = $(sel); if (el) el.querySelector('.row').outerHTML = `<div class="err">Couldn't load. Is the server running?</div>`; }
  };
  if (seed) fill('#shelf-rel', relatedApi(seed.id), `${seed.name} Radio`, null);
  SHELVES.forEach(([label, q], i) => fill(`#shelf-${i}`, searchApi(q, 20), label, `#/browse/${encodeURIComponent(label)}`));
}

async function vSearch(q, tok) {
  const si = $('#searchInput');
  if (document.activeElement !== si) si.value = q;
  $('#searchBox').classList.toggle('has-text', !!si.value);
  if (!q) {
    setView(`${S.searches.length ? `<section class="section"><div class="section-head"><h2>Recent searches</h2><button class="link" data-act="clear-searches">Clear all</button></div>
      <div class="chips">${S.searches.map(s => `<span class="chip" data-href="#/search/${encodeURIComponent(s)}">${esc(s)}<span class="x" data-act="rm-search" data-q="${esc(s)}">${icon('close')}</span></span>`).join('')}</div></section>` : ''}
      <section class="section"><div class="section-head"><h2>Browse all</h2></div>
      <div class="genres">${GENRES.map(([n, , c]) => `<div class="genre" style="background:${c}" data-href="#/browse/${encodeURIComponent(n)}">${esc(n)}</div>`).join('')}</div></section>`);
    if (!isMobile()) setTimeout(() => si.focus(), 30);
    return;
  }
  setView(`<div class="top-results"><div><div class="section-head"><h2>Top result</h2></div><div class="top-card skeleton"><div class="art"></div><div class="t" style="height:28px"></div><div class="s"></div></div></div>
    <div><div class="section-head"><h2>Songs</h2></div>${skeletonList(4)}</div></div>`);
  try {
    const res = await searchApi(q, 30);
    if (tok !== TOK) return;
    if (!res.length) { setView(emptyState('search', `No results found for "${q}"`, 'Please check the spelling, or try different keywords.')); return; }
    const key = regList(res, `Search: ${q}`, `#/search/${encodeURIComponent(q)}`);
    const top = res[0];
    setView(`<div class="top-results">
      <div><div class="section-head"><h2>Top result</h2></div>
        <div class="top-card" data-id="${top.id}" data-list="${key}" data-i="0">${art(top.thumb)}<div class="t">${esc(top.name)}</div>
          <div class="s">${esc(top.artist)}<span>Song</span></div><button class="fab" data-act="play-card">${icon('play')}</button></div></div>
      <div><div class="section-head"><h2>Songs</h2></div><div class="compact">${trackList(res.slice(0, 4), key, { head: false })}</div></div></div>
      ${res.length > 4 ? `<section class="section"><div class="section-head"><h2>More results</h2></div>${trackList(res, key)}</section>` : ''}
      <section class="section"><div class="section-head"><h2>Artist</h2></div><div class="row">
        <div class="card" data-href="#/artist/${encodeURIComponent(top.artist)}"><div class="art round" style="background-image:url('${top.thumb}')"></div><div class="t">${esc(top.artist)}</div><div class="s">Artist</div></div></div></section>`);
  } catch (e) {
    if (tok === TOK) setView(`<div class="err">Search failed: ${esc(e.message)}<br>Make sure server.py is running.</div>`);
  }
}

function addSearch(q) {
  q = q.trim(); if (!q) return;
  S.searches = [q, ...S.searches.filter(s => s.toLowerCase() !== q.toLowerCase())].slice(0, 12);
  save();
}

async function vBrowse(name, tok) {
  const g = GENRES.find(g => g[0] === name);
  const sh = SHELVES.find(s => s[0] === name);
  const q = g ? g[1] : sh ? sh[1] : name;
  if (g) document.documentElement.style.setProperty('--dyn', hexRgb(g[2]));
  setView(hero({ artHtml: `<div class="art empty">${icon('music')}</div>`, kind: 'Mix', title: name, sub: 'Loading songs…' }) + skeletonList(8));
  try {
    const res = await searchApi(q, 40);
    if (tok !== TOK) return;
    const key = regList(res, name, `#/browse/${encodeURIComponent(name)}`);
    const dur = res.reduce((a, t) => a + t.duration, 0);
    setView(hero({ artHtml: collageArt(res), kind: 'Mix', title: name, sub: `Dhun By Anant • <b>${res.length} songs</b>, about ${fmtLong(dur)}` }) +
      actionsBar(key, `<button class="icon-btn" data-act="save-col" data-col="${key}" title="Save as playlist">${icon('playlistAdd')}</button>`) + trackList(res, key));
  } catch (e) { if (tok === TOK) setView(`<div class="err">Couldn't load: ${esc(e.message)}</div>`); }
}
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',');

async function vArtist(name, tok) {
  setView(hero({ artHtml: `<div class="art empty round">${icon('user')}</div>`, kind: 'Artist', title: name, sub: 'Loading…' }) + skeletonList(8));
  try {
    let res = await searchApi(`${name} songs`, 40);
    if (tok !== TOK) return;
    const own = res.filter(t => t.artist.toLowerCase() === name.toLowerCase());
    res = [...own, ...res.filter(t => !own.includes(t))];
    const key = regList(res, name, `#/artist/${encodeURIComponent(name)}`);
    setView(hero({ artHtml: art(res[0]?.thumb || '', 'round'), kind: 'Artist', title: name, sub: `<b>${res.length} popular songs</b>` }) +
      actionsBar(key, `<button class="icon-btn" data-act="radio-col" data-col="${key}" title="Artist radio">${icon('radio')}</button>`) +
      `<div class="section-head"><h2>Popular</h2></div>` + trackList(res, key));
  } catch (e) { if (tok === TOK) setView(`<div class="err">Couldn't load: ${esc(e.message)}</div>`); }
}

function vLiked() {
  document.documentElement.style.setProperty('--dyn', '80,56,240');
  const dur = S.liked.reduce((a, t) => a + t.duration, 0);
  setView(hero({ artHtml: `<div class="art liked">${icon('heartFill')}</div>`, kind: 'Playlist', title: 'Liked Songs', sub: `<b>${S.liked.length} songs</b>${S.liked.length ? ', ' + fmtLong(dur) : ''}` }) +
    (S.liked.length ? actionsBar('liked', `<button class="icon-btn" data-act="dl-col" data-col="liked" title="Download all">${icon('download')}</button>`) + trackList(S.liked, 'liked')
      : emptyState('heart', 'Songs you like will appear here', 'Save songs by tapping the heart icon.', `<button class="pill-btn" data-href="#/search">Find songs</button>`)));
}
function vRecent() {
  document.documentElement.style.setProperty('--dyn', '15,118,110');
  setView(hero({ artHtml: `<div class="art recent">${icon('clock')}</div>`, kind: 'History', title: 'Recently played', sub: `<b>${S.history.length} songs</b>` }) +
    (S.history.length ? actionsBar('recent', `<button class="icon-btn" data-act="clear-history" title="Clear history">${icon('trash')}</button>`) + trackList(S.history, 'recent')
      : emptyState('clock', 'Nothing here yet', 'Songs you play will show up here.')));
}
function vPlaylist(pid, tok) {
  const p = S.playlists.find(p => p.id === pid);
  if (!p) { setView(emptyState('music', 'Playlist not found', 'It may have been deleted.')); return; }
  const key = 'pl:' + p.id;
  const dur = p.tracks.reduce((a, t) => a + t.duration, 0);
  setView(hero({ artHtml: collageArt(p.tracks), kind: 'Playlist', title: p.name, sub: `<b>You</b> • ${p.tracks.length} songs${p.tracks.length ? ', ' + fmtLong(dur) : ''}` }) +
    actionsBar(key, `<button class="icon-btn" data-act="rename-pl" data-pid="${p.id}" title="Rename">${icon('edit')}</button>
      <button class="icon-btn" data-act="dl-col" data-col="${key}" title="Download all">${icon('download')}</button>
      <button class="icon-btn" data-act="del-pl" data-pid="${p.id}" title="Delete playlist">${icon('trash')}</button>`) +
    (p.tracks.length ? trackList(p.tracks, key, { drag: 'pl' }) : '') +
    `<section class="section" style="margin-top:36px;border-top:1px solid var(--line);padding-top:24px">
      <div class="section-head"><h2><small>Let's find something for your playlist</small>Add songs</h2></div>
      <label class="search-box" style="width:100%;max-width:420px;margin-bottom:12px"><input id="plSearch" type="search" placeholder="Search for songs" autocomplete="off">${icon('search')}</label>
      <div id="plResults"></div></section>`);
  const inp = $('#plSearch'); let tmr;
  inp.oninput = () => {
    clearTimeout(tmr);
    tmr = setTimeout(async () => {
      const q = inp.value.trim();
      if (!q) { $('#plResults').innerHTML = ''; return; }
      $('#plResults').innerHTML = skeletonList(4);
      try {
        const res = await searchApi(q, 15);
        if (tok !== TOK || inp.value.trim() !== q) return;
        const k = regList(res, `Search: ${q}`);
        $('#plResults').innerHTML = `<div class="compact"><div class="tracks">${res.map((t, i) => trackRow(t, i, k, { addPid: p.id })).join('')}</div></div>`;
        markPlaying();
      } catch { $('#plResults').innerHTML = '<div class="err">Search failed</div>'; }
    }, 400);
  };
}
function pageHead(title, sub = '', icons = '') {
  return `<div class="page-head"><h1>${esc(title)}${sub ? `<small>${sub}</small>` : ''}</h1><div class="head-icons">${icons}</div></div>`;
}
function allSongs() {
  const m = new Map();
  [...S.liked, ...S.playlists.flatMap(p => p.tracks), ...S.history].forEach(t => { if (!m.has(t.id)) m.set(t.id, t); });
  return [...m.values()];
}
function sortTracks(list) {
  const { key, dir } = S.sort || {};
  const f = { title: t => t.name.toLowerCase(), artist: t => t.artist.toLowerCase(), album: t => (t.album || '￿').toLowerCase(), duration: t => t.duration, plays: t => S.plays[t.id] || 0 }[key];
  if (!f) return list;
  return [...list].sort((a, b) => { const x = f(a), y = f(b); return (x < y ? -1 : x > y ? 1 : 0) * (dir === 'desc' ? -1 : 1); });
}
function listIcons(key) {
  return `<button class="icon-btn" data-act="shuffle-col" data-col="${key}" title="Shuffle play">${icon('shuffle')}</button>
    <button class="icon-btn${S.repeat !== 'off' ? ' on' : ''}" data-act="repeat-toggle" title="Repeat">${icon(S.repeat === 'one' ? 'repeatOne' : 'repeat')}</button>
    <button class="icon-btn" data-act="sort-menu" title="Sort">${icon('sort')}</button>`;
}
function vSongs(arg, tok) {
  const songs = sortTracks(allSongs());
  const key = regList(songs, 'Library', '#/songs', 'lib');
  if (!songs.length) {
    setView(pageHead('Library', '', listIcons('lib')) +
      emptyState('music', 'Your library is empty', 'Songs you play, like or add to playlists will show up here.') +
      `<div class="section-head"><h2>Suggested for you</h2></div><div id="sugg">${skeletonList(8)}</div>`);
    searchApi('trending hindi songs 2026', 20).then(res => {
      if (tok !== TOK || !$('#sugg')) return;
      $('#sugg').innerHTML = trackList(res, regList(res, 'Suggested', '#/songs')); markPlaying();
    }).catch(() => { if ($('#sugg')) $('#sugg').innerHTML = '<div class="err">Could not load suggestions. Is the server running?</div>'; });
    return;
  }
  setView(pageHead('Library', `${songs.length} songs`, listIcons('lib')) + trackList(songs, key, { sortable: true }));
}
function groupBy(list, fn) {
  const m = new Map();
  list.forEach(t => { const k = fn(t); if (!k) return; if (!m.has(k)) m.set(k, []); m.get(k).push(t); });
  return [...m.entries()];
}
function vAlbums() {
  const albums = groupBy(allSongs(), t => t.album).sort((a, b) => b[1].length - a[1].length);
  setView(pageHead('Albums', albums.length ? `${albums.length} albums` : '') + (albums.length
    ? `<div class="grid">${albums.map(([name, tracks]) => colCard(getCol(regList(tracks, name, '#/album/' + encodeURIComponent(name), 'alb:' + name)), art(tracks[0].thumb), name, `${tracks[0].artist} • ${tracks.length} song${tracks.length > 1 ? 's' : ''}`)).join('')}</div>`
    : emptyState('album', 'No albums yet', 'Albums appear when songs in your library belong to a movie or album.', `<button class="pill-btn" data-href="#/search">${icon('search')}Find songs</button>`)));
}
async function vAlbum(name, tok) {
  let tracks = allSongs().filter(t => t.album === name), online = false;
  setView(hero({ artHtml: `<div class="art empty">${icon('album')}</div>`, kind: 'Album', title: name, sub: 'Loading…' }) + skeletonList(6));
  if (!tracks.length) {
    try { tracks = await searchApi(`${name} songs`, 25); online = true; } catch { tracks = []; }
    if (tok !== TOK) return;
  }
  const key = regList(tracks, name, '#/album/' + encodeURIComponent(name), 'alb:' + name);
  const dur = tracks.reduce((a, t) => a + t.duration, 0);
  setView(hero({ artHtml: tracks.length ? art(tracks[0].thumb) : `<div class="art empty">${icon('album')}</div>`, kind: online ? 'Album · from search' : 'Album', title: name,
    sub: `<b>${esc(tracks[0]?.artist || '')}</b> • ${tracks.length} songs${dur ? ', ' + fmtLong(dur) : ''}` }) +
    actionsBar(key, `<button class="icon-btn" data-act="save-col" data-col="${key}" title="Save as playlist">${icon('playlistAdd')}</button>`) + trackList(tracks, key));
}
function vArtists() {
  const artists = groupBy(allSongs(), t => t.artist).sort((a, b) => b[1].length - a[1].length);
  setView(pageHead('Artists', artists.length ? `${artists.length} artists` : '') + (artists.length
    ? `<div class="grid">${artists.map(([name, tracks]) => `<div class="card" data-href="#/artist/${encodeURIComponent(name)}">${art(tracks[0].thumb, 'round')}<div class="t">${esc(name)}</div><div class="s">${tracks.length} song${tracks.length > 1 ? 's' : ''} in library</div></div>`).join('')}</div>`
    : emptyState('mic', 'No artists yet', 'Play or like some songs and their artists show up here.', `<button class="pill-btn" data-href="#/search">${icon('search')}Find songs</button>`)));
}
function vGenres() {
  setView(pageHead('Genres') + `<div class="genres">${GENRES.map(([n, , c]) => `<div class="genre" style="background-color:${c}" data-href="#/browse/${encodeURIComponent(n)}">${esc(n)}</div>`).join('')}</div>`);
}
function vPlaylists() {
  const cards = [
    colCard(getCol('liked'), `<div class="art liked">${icon('heartFill')}</div>`, 'Liked Songs', `${S.liked.length} songs`),
    colCard(getCol('recent'), `<div class="art recent">${icon('clock')}</div>`, 'Recently played', `${S.history.length} songs`),
    ...S.playlists.map(p => colCard(getCol('pl:' + p.id), collageArt(p.tracks), p.name, `Playlist • ${p.tracks.length} songs`)),
    `<div class="card" data-act="new-pl"><div class="art empty">${icon('plus')}</div><div class="t">New playlist</div><div class="s">Create a playlist</div></div>`,
  ];
  setView(pageHead('Playlists', `${S.playlists.length} created`, `<button class="pill-btn" data-act="new-pl">${icon('plus')}New playlist</button>`) + `<div class="grid">${cards.join('')}</div>`);
}
function vSettings() {
  setView(pageHead('Settings') + `
    <div class="panel-box"><h3>Playback</h3>
      <div class="set-row"><div>Autoplay<small>Keep playing similar songs when the queue ends</small></div><input type="checkbox" class="switch" id="setAutoplay" ${S.autoplay ? 'checked' : ''}></div>
      <div class="set-row"><div>Playback speed</div><select id="setSpeed">${SPEEDS.map(v => `<option value="${v}" ${v === S.speed ? 'selected' : ''}>${v}x</option>`).join('')}</select></div>
      <div class="set-row"><div>Equalizer<small>Current preset: ${esc(S.eqPreset)}</small></div><button class="pill-btn" data-act="open-eq">${icon('eq')}Open</button></div>
      <div class="set-row"><div>Sleep timer</div><button class="pill-btn" data-act="open-sleep">${icon('timer')}Set</button></div>
    </div>
    <div class="panel-box"><h3>Layout</h3>
      <div class="set-row"><div>Compact view<small>Hide the Songs / Albums sidebar</small></div><input type="checkbox" class="switch" id="setCompact" ${S.compact ? 'checked' : ''}></div>
      <div class="set-row"><div>Keyboard shortcuts</div><button class="pill-btn" data-act="shortcuts">${icon('keyboard')}Show</button></div>
    </div>
    <div class="panel-box"><h3>Your data</h3>
      <div class="set-row"><div>Back up library<small>Liked songs, playlists, history and play counts as a file</small></div><button class="pill-btn" data-act="export">${icon('download')}Export</button></div>
      <div class="set-row"><div>Restore from backup</div><button class="pill-btn" data-act="import">${icon('upload')}Import</button></div>
      <div class="set-row"><div>Listening history<small>${S.history.length} songs</small></div><button class="pill-btn" data-act="clear-history">${icon('trash')}Clear</button></div>
      <div class="set-row"><div>Search history<small>${S.searches.length} searches</small></div><button class="pill-btn" data-act="clear-searches">${icon('trash')}Clear</button></div>
      <div class="set-row"><div>Reset everything<small>Deletes all playlists, likes and settings</small></div><button class="btn danger" data-act="reset-all">Reset</button></div>
    </div>
    <div class="panel-box"><h3>About</h3><p style="color:var(--muted);line-height:1.6">Dhun By Anant plays audio only. Songs are found on YouTube and the server streams just the sound, so there is no video and there are no ads.</p></div>`);
}
function vAccount() {
  const songs = allSongs();
  const totalPlays = Object.values(S.plays).reduce((a, b) => a + b, 0);
  const secs = songs.reduce((a, t) => a + (S.plays[t.id] || 0) * t.duration, 0);
  const top = songs.filter(t => S.plays[t.id]).sort((a, b) => S.plays[b.id] - S.plays[a.id]).slice(0, 10);
  const artists = groupBy(songs, t => t.artist).map(([n, ts]) => [n, ts.reduce((a, t) => a + (S.plays[t.id] || 0), 0), ts[0]])
    .filter(a => a[1]).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const key = regList(top, 'Your top songs', '#/account');
  setView(pageHead('Account') + `
    <div class="profile"><div class="avatar">${esc((S.profile.name || 'Y')[0].toUpperCase())}</div>
      <div><div style="color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.8px">Profile</div><h2>${esc(S.profile.name)}</h2>
      <button class="pill-btn" data-act="edit-name" style="margin-top:6px">${icon('edit')}Edit name</button></div></div>
    <div class="stats" style="margin-bottom:24px">
      <div class="stat"><b>${songs.length}</b><span>Songs in library</span></div>
      <div class="stat"><b>${S.liked.length}</b><span>Liked songs</span></div>
      <div class="stat"><b>${S.playlists.length}</b><span>Playlists</span></div>
      <div class="stat"><b>${totalPlays}</b><span>Total plays</span></div>
      <div class="stat"><b>${fmtLong(secs)}</b><span>Listening time</span></div>
    </div>
    ${artists.length ? `<section class="section"><div class="section-head"><h2>Top artists</h2></div><div class="row">${artists.map(([n, c, t]) => `<div class="card" data-href="#/artist/${encodeURIComponent(n)}">${art(t.thumb, 'round')}<div class="t">${esc(n)}</div><div class="s">${c} plays</div></div>`).join('')}</div></section>` : ''}
    ${top.length ? `<section class="section"><div class="section-head"><h2>Your top songs</h2></div>${trackList(top, key)}</section>` : emptyState('music', 'No listening stats yet', 'Play some songs to see your top songs and artists.')}`);
}
function openSortMenu(x, y) {
  const opts = [['', 'Recently added'], ['title', 'Title'], ['artist', 'Artist'], ['album', 'Album'], ['duration', 'Duration'], ['plays', 'Play count']];
  ctx.innerHTML = `<div class="sub-title">Sort by</div>${opts.map(([k, l]) => `<button data-k="${k}">${icon(S.sort.key === k ? 'check' : 'music')}${l}</button>`).join('')}
    <hr><button data-dir="1">${icon('sort')}${S.sort.dir === 'asc' ? 'Ascending' : 'Descending'} (tap to flip)</button>`;
  ctx.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    e.stopPropagation();
    if (b.dataset.dir) S.sort.dir = S.sort.dir === 'asc' ? 'desc' : 'asc';
    else S.sort = { key: b.dataset.k, dir: b.dataset.k === 'plays' ? 'desc' : 'asc' };
    save(); closeCtx(); route(true);
  };
  ctx.classList.add('open'); place(x, y);
}
function renderAvatar() {
  $('#avatar').textContent = (S.profile.name || 'Y')[0].toUpperCase();
  $('#app').classList.toggle('compact', !!S.compact);
}
function exportData() {
  const data = { app: 'dhun-by-anant', version: 1, exported: new Date().toISOString(),
    liked: S.liked, playlists: S.playlists, history: S.history, plays: S.plays, searches: S.searches, profile: S.profile };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
  a.download = `dhun-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  toast('Backup downloaded');
}
$('#importFile').addEventListener('change', async e => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!Array.isArray(d.liked) || !Array.isArray(d.playlists)) throw new Error('bad file');
    S.liked = d.liked.map(norm);
    S.playlists = d.playlists.map(p => ({ ...p, tracks: (p.tracks || []).map(norm) }));
    S.history = (d.history || []).map(norm);
    S.plays = d.plays || {}; S.searches = d.searches || []; S.profile = d.profile || S.profile;
    save(); renderLib(); renderAvatar(); route(); toast('Library restored');
  } catch { toast('That file is not a valid backup', true); }
});

// ------------------------------------------------------------- router
let TOK = 0, routeName = 'home', routeArg = '';
const ROUTES = { home: vHome, search: vSearch, songs: vSongs, albums: vAlbums, album: vAlbum, artists: vArtists, artist: vArtist, genres: vGenres, browse: vBrowse,
  playlists: vPlaylists, library: vPlaylists, liked: vLiked, recent: vRecent, playlist: vPlaylist, settings: vSettings, account: vAccount, downloads: vDownloads };
const NAVMAP = { home: ['home'], search: ['search'], songs: ['library', 'songs'], albums: ['library', 'albums'], album: ['library', 'albums'],
  artists: ['library', 'artists'], artist: ['library', 'artists'], genres: ['library', 'genres'], browse: ['library', 'genres'],
  playlists: ['playlists'], library: ['playlists'], playlist: ['playlists'], liked: ['playlists'], recent: ['playlists'], settings: ['settings'], account: ['account'], downloads: ['downloads'] };
function route(keepScroll = false) {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const name = ROUTES[parts[0]] ? parts[0] : 'songs';
  const arg = decodeURIComponent(parts.slice(1).join('/'));
  routeName = name; routeArg = arg;
  const tok = ++TOK;
  const v = $('#view'); const top = v.scrollTop;
  $('#app').classList.toggle('view-search', name === 'search');
  $$('[data-nav]').forEach(a => a.classList.toggle('active', (NAVMAP[name] || []).includes(a.dataset.nav)));
  if (name !== 'search' && document.activeElement !== si) { si.value = ''; $('#searchBox').classList.remove('has-text'); }
  if (!['liked', 'recent', 'browse'].includes(name) && current()) dynColor(current());
  ROUTES[name](arg, tok);
  v.scrollTop = keepScroll === true ? top : 0;
  renderLib();
}
window.addEventListener('hashchange', () => route());

// ------------------------------------------------------------- playing helpers from UI
function playFromList(key, i) {
  const col = getCol(key);
  if (!col || !col.tracks[i]) return;
  const t = col.tracks[i];
  if (current()?.id === t.id && audio.getAttribute('src')) { togglePlay(); return; }
  if (key.startsWith('l') && LISTS.get(key)?.label?.startsWith('Search:')) addSearch(LISTS.get(key).label.slice(8));
  setQueue(col.tracks, i, { key, label: col.label, href: col.href });
}
function playCol(key, shuffle = false) {
  const col = getCol(key);
  if (!col || !col.tracks.length) { toast('Nothing to play here yet'); return; }
  if (!shuffle && S.context?.key === key && current()) { togglePlay(); return; }
  setQueue(col.tracks, 0, { key, label: col.label, href: col.href }, shuffle);
}

// ------------------------------------------------------------- context menu
const ctx = $('#ctx');
function openCtx(t, x, y, o = {}) {
  if (!t) return;
  t = norm(t);
  const liked = isLiked(t.id);
  const pid = o.list?.startsWith('pl:') ? o.list.slice(3) : null;
  ctx.innerHTML = `<div class="head">${art(t.thumb)}<div class="t">${esc(t.name)}</div></div>
    <button data-c="queue">${icon('queue')}Add to queue</button>
    <button data-c="next">${icon('playNext')}Play next</button>
    <button data-c="radio">${icon('radio')}Go to song radio</button>
    <hr>
    <button data-c="like">${icon(liked ? 'heartFill' : 'heart')}${liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}</button>
    <button data-c="pl">${icon('playlistAdd')}Add to playlist ›</button>
    ${pid ? `<button data-c="rm-pl" class="danger">${icon('trash')}Remove from this playlist</button>` : ''}
    ${o.queueIndex != null && o.queueIndex !== S.index ? `<button data-c="rm-q" class="danger">${icon('close')}Remove from queue</button>` : ''}
    <hr>
    <button data-c="artist">${icon('user')}Go to artist</button>
    ${NATIVE && DL.ids.has(t.id) ? `<button data-c="rm-dl" class="danger">${icon('trash')}Remove download</button>` : `<button data-c="dl">${icon('download')}Download${NATIVE ? ' (offline)' : ' audio'}</button>`}`;
  ctx.onclick = e => {
    const b = e.target.closest('button[data-c]'); if (!b) return;
    e.stopPropagation();
    const c = b.dataset.c;
    if (c === 'pl') {
      ctx.innerHTML = `<button data-c="back">${icon('chevLeft')}Back</button><hr><div class="sub-title">Add to playlist</div>
        <button data-c="new">${icon('plus')}New playlist</button>
        ${S.playlists.map(p => `<button data-c="add" data-pid="${p.id}">${icon('music')}${esc(p.name)}</button>`).join('')}`;
      place(x, y); return;
    }
    if (c === 'back') { openCtx(t, x, y, o); return; }
    closeCtx();
    ({
      queue: () => enqueue(t), next: () => enqueue(t, true), radio: () => startRadio(t), like: () => toggleLike(t),
      new: () => newPlaylistFlow(t), add: () => addToPlaylist(b.dataset.pid, t), 'rm-pl': () => removeFromPlaylist(pid, t.id),
      'rm-q': () => removeFromQueue(o.queueIndex), artist: () => { closeFull(); location.hash = '#/artist/' + encodeURIComponent(t.artist); }, dl: () => download(t), 'rm-dl': () => removeDownload(t),
    })[c]?.();
  };
  ctx.classList.add('open');
  place(x, y);
}
function place(x, y) {
  const r = ctx.getBoundingClientRect();
  ctx.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
  ctx.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
}
function closeCtx() { ctx.classList.remove('open'); }

// ------------------------------------------------------------- modal & toast
function openModal(html, onMount) {
  const m = $('#modal'); m.innerHTML = html;
  $('#modalWrap').classList.add('open');
  onMount && onMount(m);
}
function closeModal() { $('#modalWrap').classList.remove('open'); $('#modal').innerHTML = ''; }
$('#modalWrap').addEventListener('mousedown', e => { if (e.target.id === 'modalWrap') closeModal(); });
$('#modal').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeModal(); });
function promptText(title, value, cb) {
  openModal(`<h3>${esc(title)}</h3><input type="text" id="pIn" maxlength="80" value="${esc(value)}">
    <div class="btns"><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="pOk">Save</button></div>`, m => {
    const inp = $('#pIn', m); inp.focus(); inp.select();
    const ok = () => { const v = inp.value.trim(); closeModal(); cb(v); };
    $('#pOk', m).onclick = ok;
    inp.onkeydown = e => { if (e.key === 'Enter') ok(); };
  });
}
function toast(msg, err = false) {
  const el = document.createElement('div');
  el.className = 'toast' + (err ? ' err' : ''); el.textContent = msg;
  $('#toasts').appendChild(el);
  while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
  setTimeout(() => el.remove(), 2600);
}
function showShortcuts() {
  const k = [['Space', 'Play / Pause'], ['→ / ←', 'Seek 5s'], ['Shift + → / ←', 'Next / Previous'], ['↑ / ↓', 'Volume'], ['M', 'Mute'], ['L', 'Like song'], ['S', 'Shuffle'], ['R', 'Repeat'], ['Q', 'Queue'], ['F', 'Full screen player'], ['/', 'Search'], ['?', 'This help']];
  openModal(`<h3>Keyboard shortcuts <button class="icon-btn" data-close>${icon('close')}</button></h3>
    ${k.map(([a, b]) => `<div style="display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)"><span>${b}</span><b style="font-family:monospace;background:#2b2b35;padding:2px 8px;border-radius:4px">${a}</b></div>`).join('')}`);
}

// ------------------------------------------------------------- events: audio
audio.addEventListener('play', updatePlayState);
audio.addEventListener('pause', updatePlayState);
audio.addEventListener('playing', () => { errCount = 0; setLoading(false); updatePlayState(); });
audio.addEventListener('waiting', () => setLoading(true));
audio.addEventListener('canplay', () => setLoading(false));
audio.addEventListener('loadedmetadata', () => {
  audio.playbackRate = S.speed;
  if (pendingSeek > 0) { audio.currentTime = pendingSeek; pendingSeek = 0; }
  updateSeek();
});
let lastSave = 0;
audio.addEventListener('timeupdate', () => {
  if (!seeking) updateSeek();
  syncLyrics();
  S.pos = audio.currentTime;
  if (Date.now() - lastSave > 4000) { lastSave = Date.now(); save(); }
});
audio.addEventListener('ended', () => next(true));
audio.addEventListener('error', () => {
  if (!audio.getAttribute('src')) return;
  setLoading(false);
  const t = current();
  if (t && retried !== t.id) { // retry the same song once before skipping
    retried = t.id;
    const at = audio.currentTime || 0;
    audio.src = `${API}/api/stream/${t.id}?retry=${Date.now()}`;
    pendingSeek = at; setLoading(true); audio.play().catch(() => {});
    return;
  }
  errCount++;
  toast(`Couldn't play "${t?.name || 'song'}"${errCount < 4 ? ', skipping…' : ''}`, true);
  if (errCount < 4) setTimeout(() => next(true), 900);
});

if (NATIVE && Native.MediaControls) {
  Native.MediaControls.addListener('action', d => {
    if (d.action === 'play') { if (audio.paused) togglePlay(); }
    else if (d.action === 'pause') { if (!audio.paused) togglePlay(); }
    else if (d.action === 'next') next();
    else if (d.action === 'prev') prev();
    else if (d.action === 'seek' && audio.getAttribute('src')) audio.currentTime = d.position;
  });
  audio.addEventListener('seeked', nativeMedia);
  audio.addEventListener('loadedmetadata', nativeMedia);
}
if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  ms.setActionHandler('play', togglePlay);
  ms.setActionHandler('pause', togglePlay);
  ms.setActionHandler('previoustrack', prev);
  ms.setActionHandler('nexttrack', () => next());
  try { ms.setActionHandler('seekto', d => { audio.currentTime = d.seekTime; }); } catch { /* old browsers */ }
}

// ------------------------------------------------------------- events: controls
$('#playBtn').onclick = togglePlay;
$('#nextBtn').onclick = () => next();
$('#prevBtn').onclick = prev;
$('#shuffleBtn').onclick = toggleShuffle;
$('#repeatBtn').onclick = cycleRepeat;
$('#muteBtn').onclick = () => { S.muted = !S.muted; if (!S.muted && S.volume === 0) S.volume = 0.5; applyVolume(); save(); };
$('#volBar').oninput = e => setVolume(e.target.value / 100);
$('#speedBtn').onclick = cycleSpeed;
$('#eqBtn').onclick = openEq;
$('#sleepBtn').onclick = openSleep;
$('#queueBtn').onclick = () => openRP('queue');
$('#lyricsBtn').onclick = () => openRP('lyrics');
$('#npBtn').onclick = () => openRP('playing');
$('#rpClose').onclick = () => { S.rpOpen = false; $('#app').classList.remove('rp-open'); renderRP(); save(); };
$$('.rp-tabs [data-tab]').forEach(b => b.onclick = () => { S.rpTab = b.dataset.tab; if (b.dataset.tab !== 'queue') loadLyrics(); renderRP(); save(); });
$('#fullBtn').onclick = openFull;
$('#fullClose').onclick = closeFull;
$('#pArt').onclick = () => isMobile() ? openFull() : openRP('playing');
$('#pTitle').onclick = () => isMobile() ? openFull() : (S.context?.href ? (location.hash = S.context.href) : openRP('playing'));
$('#pLeft').addEventListener('click', e => { if (isMobile() && !e.target.closest('button, a')) openFull(); });
$('#fullMore').onclick = e => { const r = e.currentTarget.getBoundingClientRect(); openCtx(current(), r.left - 200, r.bottom + 4, { queueIndex: null }); };
$('#newPlaylistBtn').onclick = () => newPlaylistFlow();
$('#winMin').onclick = () => { S.compact = !S.compact; save(); renderAvatar(); };
$('#winMax').onclick = () => { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); };
$('#winClose').onclick = () => { if (!audio.paused) { audio.pause(); toast('Playback stopped'); } closeFull(); };
$('#full').addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  ({
    play: togglePlay, next: () => next(), prev, shuffle: toggleShuffle, repeat: cycleRepeat,
    queue: openQueueModal, download: () => current() && download(current()), radio: () => current() && startRadio(current()),
  })[a]?.();
});

for (const id of ['seekBar', 'fullSeek']) {
  const r = $('#' + id);
  r.addEventListener('input', () => {
    seeking = true;
    r.style.setProperty('--p', r.value / 10 + '%');
    const t = r.value / 1000 * totalDuration();
    $('#curTime').textContent = $('#fullCur').textContent = fmt(t);
  });
  r.addEventListener('change', () => { seekTo(r.value / 1000); seeking = false; });
}

// search box
function goSearch(q) {
  const h = '#/search/' + encodeURIComponent(q);
  if (routeName === 'search') history.replaceState(null, '', h); else history.pushState(null, '', h);
  route();
}
const si = $('#searchInput'); let searchT;
si.addEventListener('input', () => {
  $('#searchBox').classList.toggle('has-text', !!si.value);
  clearTimeout(searchT);
  searchT = setTimeout(() => goSearch(si.value.trim()), 450);
});
si.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    clearTimeout(searchT);
    const q = si.value.trim(); addSearch(q);
    goSearch(q); si.blur();
  }
});
$('#clearSearch').onclick = e => { e.preventDefault(); si.value = ''; si.dispatchEvent(new Event('input')); si.focus(); };

// global click delegation
document.addEventListener('click', e => {
  const tgt = e.target;
  if (!tgt.closest('#ctx')) closeCtx();
  const act = tgt.closest('[data-act]');
  const a = act?.dataset.act;
  const item = tgt.closest('[data-id][data-list]');

  // lyrics line -> seek
  const lp = tgt.closest('.lyrics[data-sync] p');
  if (lp && audio.getAttribute('src')) { audio.currentTime = +lp.dataset.t; return; }

  if (a) {
    switch (a) {
      case 'like': { const tr = findTrack(act.dataset.like); if (tr) toggleLike(tr); return; }
      case 'more': { e.stopPropagation(); openCtx(findTrack(item.dataset.id), e.clientX, e.clientY, { list: item.dataset.list }); return; }
      case 'play-row': case 'play-card': if (item) playFromList(item.dataset.list, +item.dataset.i); return;
      case 'play-col': e.stopPropagation(); playCol(act.dataset.col); return;
      case 'shuffle-col': playCol(act.dataset.col, true); return;
      case 'radio-col': { const c = getCol(act.dataset.col); if (c?.tracks[0]) startRadio(c.tracks[0]); return; }
      case 'save-col': { const c = getCol(act.dataset.col); if (c) { const p = createPlaylist(c.label, c.tracks); toast(`Saved as "${p.name}"`); } return; }
      case 'dl-col': {
        const c = getCol(act.dataset.col); if (!c?.tracks.length) return;
        openModal(`<h3>Download ${c.tracks.length} songs?</h3><p style="color:var(--muted)">${NATIVE ? 'They will be saved in the app (and in Music/Dhun) for offline listening.' : 'Your browser may ask to allow multiple downloads.'}</p>
          <div class="btns"><button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="dlOk">Download</button></div>`, m => {
          $('#dlOk', m).onclick = () => { closeModal(); c.tracks.forEach((t, i) => setTimeout(() => download(t), NATIVE ? i * 150 : i * 1500)); };
        });
        return;
      }
      case 'new-pl': newPlaylistFlow(); return;
      case 'repeat-toggle': cycleRepeat(); act.classList.toggle('on', S.repeat !== 'off'); setIcon(act, S.repeat === 'one' ? 'repeatOne' : 'repeat'); return;
      case 'sort-menu': { e.stopPropagation(); const r = act.getBoundingClientRect(); openSortMenu(r.right - 220, r.bottom + 4); return; }
      case 'open-eq': openEq(); return;
      case 'open-sleep': openSleep(); return;
      case 'shortcuts': showShortcuts(); return;
      case 'export': exportData(); return;
      case 'import': $('#importFile').click(); return;
      case 'edit-name': promptText('Your name', S.profile.name, v => { S.profile.name = v || 'You'; save(); renderAvatar(); route(true); }); return;
      case 'reset-all':
        openModal(`<h3>Reset everything?</h3><p>All playlists, liked songs, history and settings will be deleted.</p>
          <div class="btns"><button class="btn ghost" data-close>Cancel</button><button class="btn danger" id="rsOk">Reset</button></div>`, m => {
          $('#rsOk', m).onclick = () => { localStorage.removeItem('tunewave'); location.hash = '#/songs'; location.reload(); };
        });
        return;
      case 'rename-pl': renamePlaylist(act.dataset.pid); return;
      case 'del-pl': deletePlaylist(act.dataset.pid); return;
      case 'pl-add': { const tr = findTrack(item.dataset.id); addToPlaylist(act.dataset.pid, tr); act.textContent = 'Added'; act.disabled = true; return; }
      case 'clear-history': S.history = []; save(); route(); renderLib(); toast('History cleared'); return;
      case 'clear-searches': S.searches = []; save(); route(); return;
      case 'rm-search': e.stopPropagation(); S.searches = S.searches.filter(s => s !== act.dataset.q); save(); route(); return;
      case 'q-play': {
        if (tgt.closest('[data-act="q-remove"], [data-act="q-more"]')) break;
        const i = +act.dataset.i;
        if (i === S.index) togglePlay(); else { S.index = i; loadTrack(true); }
        return;
      }
      case 'rp-tab': S.rpTab = act.dataset.tab; loadLyrics(); renderRP(); save(); return;
      case 'cur-radio': current() && startRadio(current()); return;
      case 'cur-download': current() && download(current()); return;
      case 'q-clear': S.queue = S.queue.slice(0, S.index + 1); if (S.unshuffled) S.unshuffled = S.queue.slice(); save(); renderRP(); toast('Queue cleared'); return;
    }
    if (a === 'q-remove') { removeFromQueue(+tgt.closest('.q-item').dataset.i); return; }
    if (a === 'q-more') { const q = tgt.closest('.q-item'); e.stopPropagation(); openCtx(findTrack(q.dataset.id), e.clientX, e.clientY, { queueIndex: +q.dataset.i }); return; }
  }
  if (tgt.closest('a[href]')) return;
  if (item && item.matches('.card, .top-card, .quick-item')) { playFromList(item.dataset.list, +item.dataset.i); return; }
  if (item && item.matches('.track') && isMobile()) { playFromList(item.dataset.list, +item.dataset.i); return; }
  if (item && item.matches('.track')) { $$('.track.selected').forEach(r => r !== item && r.classList.remove('selected')); item.classList.toggle('selected'); return; }
  const sh = tgt.closest('.tl-head [data-sort]');
  if (sh) { const k = sh.dataset.sort; S.sort = { key: k, dir: S.sort.key === k && S.sort.dir === 'asc' ? 'desc' : 'asc' }; save(); route(true); return; }
  const h = tgt.closest('[data-href]');
  if (h) { location.hash = h.dataset.href; if (isMobile()) closeFull(); }
});
document.addEventListener('change', e => {
  if (e.target.id === 'autoplayChk' || e.target.id === 'setAutoplay') { S.autoplay = e.target.checked; save(); toast(S.autoplay ? 'Autoplay on' : 'Autoplay off'); }
  if (e.target.id === 'setCompact') { S.compact = e.target.checked; save(); renderAvatar(); }
  if (e.target.id === 'setSpeed') { S.speed = +e.target.value; audio.defaultPlaybackRate = audio.playbackRate = S.speed; $('#speedLabel').textContent = S.speed + 'x'; $('#speedBtn').classList.toggle('on', S.speed !== 1); save(); }
});
document.addEventListener('dblclick', e => {
  const item = e.target.closest('.track[data-id][data-list]');
  if (item && !e.target.closest('button, a')) playFromList(item.dataset.list, +item.dataset.i);
});
document.addEventListener('contextmenu', e => {
  const item = e.target.closest('[data-id]');
  if (!item || e.target.closest('input')) return;
  e.preventDefault();
  const q = item.closest('.q-item');
  openCtx(findTrack(item.dataset.id), e.clientX, e.clientY, q ? { queueIndex: +q.dataset.i } : { list: item.dataset.list });
});
document.addEventListener('scroll', closeCtx, true);
window.addEventListener('resize', closeCtx);

// drag & drop: reorder queue / playlist, or drop a song onto a sidebar playlist
let drag = null;
document.addEventListener('dragstart', e => {
  const el = e.target.closest('[draggable="true"]');
  if (!el) return;
  drag = { type: el.dataset.drag, from: +el.dataset.i, id: el.dataset.id };
  el.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
  e.dataTransfer.setData('text/plain', el.dataset.id || '');
});
document.addEventListener('dragover', e => {
  if (!drag) return;
  const el = e.target.closest(`[data-drag="${drag.type}"], .lib-item[data-drop-col^="pl:"]`);
  if (!el) return;
  e.preventDefault();
  $$('.drop-above, .lib-item.active-drop').forEach(x => x.classList.remove('drop-above', 'active-drop'));
  el.classList.add(el.classList.contains('lib-item') ? 'active-drop' : 'drop-above');
});
document.addEventListener('drop', e => {
  if (!drag) return;
  const lib = e.target.closest('.lib-item[data-drop-col^="pl:"]');
  const el = e.target.closest(`[data-drag="${drag.type}"]`);
  e.preventDefault();
  if (lib) addToPlaylist(lib.dataset.dropCol.slice(3), findTrack(drag.id));
  else if (el) {
    const to = +el.dataset.i;
    if (drag.type === 'queue') {
      const cur = current();
      moveInArray(S.queue, drag.from, to);
      S.index = S.queue.findIndex(t => t.id === cur.id);
      save(); renderRP();
    } else if (drag.type === 'pl') {
      const p = S.playlists.find(p => p.id === routeArg);
      if (p) { moveInArray(p.tracks, drag.from, to); save(); route(true); }
    }
  }
  endDrag();
});
document.addEventListener('dragend', endDrag);
function endDrag() { drag = null; $$('.dragging, .drop-above, .active-drop').forEach(x => x.classList.remove('dragging', 'drop-above', 'active-drop')); }

// Android back button (called from MainActivity): close whatever is open on
// top first; returns false when there is nothing to close, so the app then
// goes to the previous page or, on the first page, to the background.
window.dhunBack = () => {
  if (ctx.classList.contains('open')) { closeCtx(); return true; }
  if ($('#modalWrap').classList.contains('open')) { closeModal(); return true; }
  if ($('#full').classList.contains('open')) { closeFull(); return true; }
  return false;
};

// keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { closeCtx(); closeModal(); closeFull(); return; }
  if (e.target.matches('input, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); togglePlay(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); e.shiftKey ? next() : audio.getAttribute('src') && (audio.currentTime = Math.min(audio.currentTime + 5, totalDuration())); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); e.shiftKey ? prev() : audio.getAttribute('src') && (audio.currentTime = Math.max(audio.currentTime - 5, 0)); }
  else if (e.key === 'ArrowUp') { e.preventDefault(); setVolume(S.volume + 0.05); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); setVolume(S.volume - 0.05); }
  else if (k === 'm') $('#muteBtn').click();
  else if (k === 'l') current() && toggleLike(current());
  else if (k === 's') toggleShuffle();
  else if (k === 'r') cycleRepeat();
  else if (k === 'q') openRP('queue');
  else if (k === 'f') $('#full').classList.contains('open') ? closeFull() : openFull();
  else if (k === '/') { e.preventDefault(); location.hash = '#/search'; setTimeout(() => si.focus(), 50); }
  else if (e.key === '?') showShortcuts();
});

// ------------------------------------------------------------- init
hydrateIcons();
renderAvatar();
applyVolume();
updateModes();
$('#speedLabel').textContent = S.speed + 'x';
$('#speedBtn').classList.toggle('on', S.speed !== 1);
$('#eqBtn').classList.toggle('on', S.eq.some(g => g !== 0));
if (S.index >= S.queue.length) S.index = S.queue.length - 1;
updateNowPlaying();
$('#app').classList.toggle('rp-open', S.rpOpen && !isNarrow());
if (S.rpOpen && S.rpTab !== 'queue') loadLyrics();
renderRP();
renderLib();
if (NATIVE) {
  document.documentElement.classList.add('native');
  Native.MediaControls?.askNotificationPermission?.().catch(() => {});
  refreshDownloads();
  if (!navigator.onLine && !location.hash.startsWith('#/downloads')) location.hash = '#/downloads';
}
route();
