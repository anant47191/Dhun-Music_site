'use strict';
/* =====================================================================
   Login + cloud sync, in the Android app and on the website.
   Google sign-in through Firebase; liked songs, playlists, play counts
   and profile are kept in Firestore at users/<uid>, so they come back
   on a new phone or browser after signing in.
   Firestore and the Firebase session use the Firebase JS SDK from the CDN
   (config in static/firebase-config.js), on the website and in the app.
   Website: Google popup. App: the native Google account picker
   (@capacitor-firebase/authentication, google-services.json), whose
   token then signs in the JS SDK. (The native Firestore plugin is not
   used: its protobuf clashes with NewPipeExtractor's.)
   ===================================================================== */
const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/12.19.0';

// signInWithGoogle() -> {user}, signOut(), getCurrentUser() -> {user},
// getDoc(path) -> data|null, setDoc(path, data)
async function loadFirebase(cfg, nativeAuth) {
  const [A, F, D] = await Promise.all([
    import(`${FIREBASE_SDK}/firebase-app.js`),
    import(`${FIREBASE_SDK}/firebase-auth.js`),
    import(`${FIREBASE_SDK}/firebase-firestore.js`),
  ]);
  const app = A.initializeApp(cfg);
  const auth = F.getAuth(app), db = D.getFirestore(app);
  return {
    async signInWithGoogle() {
      if (nativeAuth) {
        const r = await nativeAuth.signInWithGoogle();
        const token = r?.credential?.idToken;
        if (!token) throw new Error('No Google token received');
        return { user: (await F.signInWithCredential(auth, F.GoogleAuthProvider.credential(token))).user };
      }
      try {
        return { user: (await F.signInWithPopup(auth, new F.GoogleAuthProvider())).user };
      } catch (e) {
        if (/popup-closed|cancelled-popup/.test(e?.code || '')) throw new Error('cancelled');
        throw e;
      }
    },
    async signOut() {
      await F.signOut(auth);
      if (nativeAuth) await nativeAuth.signOut().catch(() => {});
    },
    getCurrentUser: () => new Promise(res => { const off = F.onAuthStateChanged(auth, u => { off(); res({ user: u }); }); }),
    getDoc: async path => { const s = await D.getDoc(D.doc(db, path)); return s.exists() ? s.data() : null; },
    setDoc: (path, data) => D.setDoc(D.doc(db, path), data),
  };
}

(async () => {
  const cfg = window.FIREBASE_CONFIG;
  const nativeAuth = NATIVE ? Native.FirebaseAuthentication : null;
  if (!cfg || (NATIVE && !nativeAuth)) return;
  let Auth;
  try { Auth = await loadFirebase(cfg, nativeAuth); }
  catch (e) { console.warn('Firebase failed to load', e); return; }

  const SKIP_KEY = 'dhun-login-skipped';
  let user = null, pushTimer = null, synced = false;

  // ------------------------------------------------------------ login screen
  const gate = document.createElement('div');
  gate.id = 'loginGate';
  gate.innerHTML = `
    <div class="lg-card">
      <div class="lg-logo"><span class="logo-m"></span></div>
      <h1>Dhun By Anant</h1>
      <p>Ad-free music. Search any song, play it in the background and download it to listen offline.</p>
      <button class="lg-google" id="lgGoogle">
        <svg viewBox="0 0 48 48" width="20" height="20"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
        <span>Continue with Google</span>
      </button>
      <small>Your liked songs and playlists are saved to your account.</small>
      <button class="lg-skip" id="lgSkip">Continue without account</button>
    </div>`;
  document.body.appendChild(gate);
  const showGate = () => gate.classList.add('open');
  const hideGate = () => gate.classList.remove('open');

  async function signIn(btn) {
    if (btn) btn.disabled = true;
    try {
      const r = await Auth.signInWithGoogle();
      localStorage.removeItem(SKIP_KEY);
      hideGate();
      await onUser(r.user);
      toast(`Signed in as ${r.user?.displayName || r.user?.email || 'you'} ✓`);
    } catch (e) {
      const msg = String(e?.message || e);
      if (!/cancel/i.test(msg)) toast('Login failed: ' + msg, true);
    } finally {
      if (btn) btn.disabled = false;
    }
  }
  async function signOut() {
    clearTimeout(pushTimer);
    if (user && synced) await push().catch(() => {});
    await Auth.signOut().catch(() => {});
    user = null; synced = false;
    toast('Signed out');
    route(true);
    showGate();
  }
  $('#lgGoogle').onclick = e => signIn(e.currentTarget);
  $('#lgSkip').onclick = () => { localStorage.setItem(SKIP_KEY, '1'); hideGate(); };

  // ------------------------------------------------------------ sync
  const slim = t => ({ id: t.id, title: t.title || t.name || '', artist: t.artist || '', duration: t.duration || 0 });
  function payload() {
    return {
      liked: S.liked.map(slim),
      playlists: S.playlists.map(p => ({ ...p, tracks: p.tracks.map(slim) })),
      history: S.history.slice(0, 50).map(slim),
      searches: S.searches.slice(0, 20),
      plays: S.plays,
      profile: S.profile,
      updated: Date.now(),
    };
  }
  const ref = () => `users/${user.uid}`;
  async function push() {
    if (!user || !synced) return;
    await Auth.setDoc(ref(), JSON.parse(JSON.stringify(payload())));
  }
  function schedulePush() {
    if (!user || !synced) return;
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => push().catch(() => {}), 3000);
  }
  function unionById(...lists) {
    const m = new Map();
    lists.flat().forEach(t => { if (t && t.id && !m.has(t.id)) m.set(t.id, t); });
    return [...m.values()];
  }
  function merge(d) {
    S.liked = unionById(d.liked || [], S.liked).map(norm);
    const pls = new Map();
    (d.playlists || []).forEach(p => pls.set(p.id, { ...p, tracks: (p.tracks || []).map(norm) }));
    S.playlists.forEach(p => {
      const r = pls.get(p.id);
      pls.set(p.id, r ? { ...r, tracks: unionById(r.tracks, p.tracks).map(norm) } : p);
    });
    S.playlists = [...pls.values()];
    S.history = unionById(S.history, (d.history || []).map(norm)).slice(0, 200);
    S.searches = [...new Set([...S.searches, ...(d.searches || [])])].slice(0, 20);
    for (const [id, n] of Object.entries(d.plays || {})) S.plays[id] = Math.max(S.plays[id] || 0, n);
    if (d.profile?.name && (!S.profile.name || S.profile.name === 'You')) S.profile = { ...S.profile, ...d.profile };
  }
  async function onUser(u) {
    user = u || null;
    if (!user) return;
    if ((!S.profile.name || S.profile.name === 'You') && user.displayName) S.profile.name = user.displayName.split(' ')[0];
    try {
      const data = await Auth.getDoc(ref());
      if (data) merge(data);
      synced = true;
      save();
      await push();
    } catch (e) {
      synced = true;   // still save from now on
      toast("Couldn't load your library from the cloud", true);
    }
    renderAvatar(); renderLib(); route(true);
  }

  // every local save also goes to the cloud (debounced)
  const localSave = save;
  save = function () { localSave(); schedulePush(); };   // eslint-disable-line no-global-assign

  // ------------------------------------------------------------ account page
  const accountView = ROUTES.account;
  ROUTES.account = (...a) => {
    accountView(...a);
    const box = user
      ? `<div class="panel-box cloud-box"><h3>Account</h3>
          <div class="set-row"><div>${esc(user.displayName || 'Signed in')}<small>${esc(user.email || '')} · library synced to cloud</small></div>
          <button class="pill-btn" data-cloud="out">${icon('close')}Sign out</button></div></div>`
      : `<div class="panel-box cloud-box"><h3>Account</h3>
          <div class="set-row"><div>Not signed in<small>Sign in to back up liked songs and playlists</small></div>
          <button class="pill-btn" data-cloud="in">${icon('user')}Sign in with Google</button></div></div>`;
    const head = $('#view').firstElementChild;
    head ? head.insertAdjacentHTML('afterend', box) : $('#view').insertAdjacentHTML('afterbegin', box);
  };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-cloud]');
    if (!b) return;
    b.dataset.cloud === 'in' ? signIn(b) : signOut();
  });
  window.addEventListener('pagehide', () => { if (user && synced) push().catch(() => {}); });

  // ------------------------------------------------------------ start
  Auth.getCurrentUser().then(r => {
    if (r?.user) onUser(r.user);
    else if (!localStorage.getItem(SKIP_KEY)) showGate();
  }).catch(() => { if (!localStorage.getItem(SKIP_KEY)) showGate(); });
})();
