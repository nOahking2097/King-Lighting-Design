/* Kings Lighting Design · client portal
   Clients sign in with their own email and password (Firebase Authentication), see the documents
   the studio sends them and send their paperwork back. Files are kept in the Firestore database,
   split into pieces of under 1 MB, so the project runs on Firebase's free plan (no Storage bucket).
   Who can read what is enforced by firestore.rules, not by this page. */
(function () {
  'use strict';
  const CONFIG = {
    apiKey: 'AIzaSyAe0pkF9upr9GCqQPUxC68GLFD7Nbbb9dg',
    authDomain: 'kings-lighting-design.firebaseapp.com',
    projectId: 'kings-lighting-design',
    storageBucket: 'kings-lighting-design.firebasestorage.app',
    messagingSenderId: '693735040922',
    appId: '1:693735040922:web:3f65493369cd28b43e7c23'
  };
  const OWNER = 'noahking110@gmail.com';
  const SDK = 'https://cdn.jsdelivr.net/npm/firebase@13.4.0/';
  const PIECE = 900 * 1024, MAX_FILE = 10 * 1024 * 1024;
  const $ = id => document.getElementById(id);
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const size = n => n < 1024 ? n + ' B' : n < 1048576 ? Math.round(n / 1024) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
  const when = t => { const d = t && t.toDate ? t.toDate() : t ? new Date(t) : null; return d ? d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'just now'; };
  const notify = (subject, fields) => { try { const r = window.KLD_NOTIFY && window.KLD_NOTIFY(subject, fields); if (r && r.catch) r.catch(() => {}); } catch (e) {} };

  // ---------- Firebase, loaded only when someone opens the portal ----------
  let ready = null, fb = null, auth = null, db = null;
  function loadScript(src) {
    return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('load')); document.head.appendChild(s); });
  }
  function ensure() {
    if (ready) return ready;
    ready = (async () => {
      if (!window.firebase) {
        await loadScript(SDK + 'firebase-app-compat.js');
        await Promise.all([loadScript(SDK + 'firebase-auth-compat.js'), loadScript(SDK + 'firebase-firestore-compat.js')]);
      }
      fb = window.firebase;
      const app = fb.apps.length ? fb.app() : fb.initializeApp(CONFIG);
      auth = app.auth(); db = app.firestore();
      const emu = window.KLD_FB_EMU; // only set by the test setup
      if (emu) { auth.useEmulator(emu.auth); db.useEmulator(emu.host, emu.port); }
      return true;
    })();
    ready.catch(() => { ready = null; });
    return ready;
  }
  function errText(e) {
    const c = (e && e.code) || '';
    const map = {
      'auth/invalid-email': 'That email does not look right.',
      'auth/missing-password': 'Type your password.',
      'auth/weak-password': 'Use a password of at least 8 characters.',
      'auth/email-already-in-use': 'There is already an account with that email. Sign in instead, or use "Forgot password".',
      'auth/invalid-credential': 'That email and password do not match. Try again or use "Forgot password".',
      'auth/invalid-login-credentials': 'That email and password do not match. Try again or use "Forgot password".',
      'auth/wrong-password': 'That email and password do not match. Try again or use "Forgot password".',
      'auth/user-not-found': 'That email and password do not match. Try again or use "Forgot password".',
      'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
      'auth/network-request-failed': 'No connection. Check your internet and try again.',
      'auth/configuration-not-found': 'The client portal is not switched on yet. Please call or email Kings Lighting Design.',
      'auth/operation-not-allowed': 'The client portal is not switched on yet. Please call or email Kings Lighting Design.',
      'permission-denied': 'You do not have access to that.',
      'unavailable': 'No connection. Check your internet and try again.'
    };
    if (map[c]) return map[c];
    if (e && e.message === 'load') return 'The client portal could not load. Check your internet and reload the page.';
    return 'Something went wrong' + (c ? ' (' + c + ')' : '') + '. Please try again.';
  }
  async function isAdminUser(u) {
    if (!u || !u.email) return false;
    const em = u.email.toLowerCase();
    if (em === OWNER) return true;
    try { return (await db.collection('admins').doc(em).get()).exists; } catch (e) { return false; }
  }

  // ---------- Files: stored as pieces under clients/{uid}/files/{id}/chunks ----------
  async function putFile(uid, file, dir, by, byName, onProgress) {
    if (file.size > MAX_FILE) throw Object.assign(new Error('big'), { code: 'kld/too-big' });
    const buf = new Uint8Array(await file.arrayBuffer());
    const pieces = Math.max(1, Math.ceil(buf.length / PIECE));
    const ref = db.collection('clients').doc(uid).collection('files').doc();
    await ref.set({ name: String(file.name).slice(0, 200), size: file.size, type: String(file.type || '').slice(0, 100), dir, by, byName: String(byName || '').slice(0, 80),
      at: fb.firestore.FieldValue.serverTimestamp(), chunks: pieces, seen: false, done: false });
    for (let i = 0; i < pieces; i++) {
      await ref.collection('chunks').doc(String(i).padStart(3, '0')).set({ d: fb.firestore.Blob.fromUint8Array(buf.subarray(i * PIECE, (i + 1) * PIECE)) });
      if (onProgress) onProgress((i + 1) / pieces);
    }
    await ref.update({ done: true });
    return ref.id;
  }
  async function getFile(uid, f) {
    const snap = await db.collection('clients').doc(uid).collection('files').doc(f.id).collection('chunks').get();
    const parts = snap.docs.sort((a, b) => a.id.localeCompare(b.id)).map(d => d.data().d.toUint8Array());
    const blob = new Blob(parts, { type: f.type || 'application/octet-stream' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = f.name || 'document';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  }
  async function delFile(uid, f) {
    const ref = db.collection('clients').doc(uid).collection('files').doc(f.id);
    const snap = await ref.collection('chunks').get();
    for (const d of snap.docs) await d.ref.delete();
    await ref.delete();
  }
  async function listFiles(uid) {
    const snap = await db.collection('clients').doc(uid).collection('files').get();
    return snap.docs.map(d => Object.assign({ id: d.id }, d.data())).filter(f => f.done !== false)
      .sort((a, b) => ((b.at && b.at.toMillis ? b.at.toMillis() : Date.now()) - (a.at && a.at.toMillis ? a.at.toMillis() : Date.now())));
  }
  function fileRows(list, empty, opts) {
    if (!list.length) return '<li class="cp-empty">' + esc(empty) + '</li>';
    return list.map(f => '<li data-id="' + esc(f.id) + '"><span class="cp-fn">' + esc(f.name) + (opts.newMark && f.dir === 'in' && !f.seen ? ' <em class="cp-new">new</em>' : '') + '</span>' +
      '<span class="cp-meta">' + esc(size(f.size || 0)) + ' · ' + esc(when(f.at)) + (opts.showBy && f.byName ? ' · ' + esc(f.byName) : '') + '</span>' +
      '<span class="cp-act"><button type="button" data-act="get">Download</button>' + (opts.canDelete(f) ? '<button type="button" data-act="del">Delete</button>' : '') + '</span></li>').join('');
  }
  function bindRows(ul, list, uid, refresh, say) {
    ul.querySelectorAll('li[data-id]').forEach(li => {
      const f = list.find(x => x.id === li.dataset.id); if (!f) return;
      li.querySelectorAll('button[data-act]').forEach(b => b.addEventListener('click', async () => {
        b.disabled = true;
        try {
          if (b.dataset.act === 'get') { b.textContent = 'Getting…'; await getFile(uid, f); b.textContent = 'Download'; }
          else {
            if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Click again to delete'; b.disabled = false; setTimeout(() => { if (b.isConnected) { b.dataset.armed = ''; b.textContent = 'Delete'; } }, 4000); return; }
            b.textContent = 'Deleting…'; await delFile(uid, f); say(f.name + ' deleted.'); await refresh();
          }
        } catch (e) { say(errText(e), true); }
        b.disabled = false;
      }));
    });
  }
  // Upload a list of files one by one with a progress line.
  async function uploadAll(files, uid, dir, me, say) {
    let n = 0;
    for (const file of files) {
      if (file.size > MAX_FILE) { say(file.name + ' is ' + size(file.size) + '. Files can be up to 10 MB; email bigger ones instead.', true); continue; }
      say('Uploading ' + file.name + '…');
      await putFile(uid, file, dir, me.uid, me.name, p => say('Uploading ' + file.name + '… ' + Math.round(p * 100) + '%'));
      n++;
    }
    return n;
  }

  // ---------- Public client page (#clients) ----------
  let clientMe = null;
  function cpSay(t, bad) { const m = $('cp-msg'); if (!m) return; m.textContent = t || ''; m.classList.toggle('bad', !!bad); }
  function cpShow(which) {
    ['cp-signin', 'cp-pending', 'cp-home', 'cp-admin'].forEach(id => { if ($(id)) $(id).hidden = id !== which; });
    if ($('clients')) $('clients').classList.toggle('cp-wide', which === 'cp-home');  // documents get the full width
    const sec = document.querySelector('.cp-secure'); if (sec) sec.hidden = which !== 'cp-signin';
  }
  function cpMode(create) {
    $('cp-form').dataset.mode = create ? 'create' : 'signin';
    $('cp-name-f').hidden = !create; $('cp-pass2-f').hidden = !create;
    $('cp-go').textContent = create ? 'Create my account' : 'Sign in';
    $('cp-tab-in').setAttribute('aria-pressed', String(!create)); $('cp-tab-new').setAttribute('aria-pressed', String(!!create));
    $('cp-pass').autocomplete = create ? 'new-password' : 'current-password';
    cpSay('');
  }
  async function cpRefresh() {
    const u = auth.currentUser;
    if (!u) { clientMe = null; cpShow('cp-signin'); return; }
    if (await isAdminUser(u)) { cpShow('cp-admin'); return; }
    let doc = null;
    try { doc = await db.collection('clients').doc(u.uid).get(); } catch (e) { cpSay(errText(e), true); return; }
    if (!doc.exists) {
      // Signed in but no client record yet (e.g. the record failed to save last time): make it now.
      const name = (sessionStorage.getItem('kld-cp-name') || u.email.split('@')[0]).slice(0, 80);
      await db.collection('clients').doc(u.uid).set({ name, email: u.email.toLowerCase(), approved: false, created: fb.firestore.FieldValue.serverTimestamp(), newIn: 0 });
      doc = await db.collection('clients').doc(u.uid).get();
      notify('New client account: ' + name, { Name: name, Email: u.email, Next: 'Approve them in the console: Clients tab' });
    }
    const c = doc.data();
    clientMe = { uid: u.uid, name: c.name, email: c.email };
    document.querySelectorAll('.cp-hi').forEach(el => { el.textContent = c.name || c.email; });
    if (!c.approved) { cpShow('cp-pending'); return; }
    cpShow('cp-home');
    await cpLists();
  }
  async function cpLists() {
    if (!clientMe) return;
    let list = [];
    try { list = await listFiles(clientMe.uid); } catch (e) { cpSay(errText(e), true); return; }
    const out = list.filter(f => f.dir === 'out'), inn = list.filter(f => f.dir === 'in');
    $('cp-out').innerHTML = fileRows(out, 'Nothing yet. Documents we send you will show up here.', { canDelete: () => false });
    $('cp-in').innerHTML = fileRows(inn, 'You have not sent anything yet.', { canDelete: f => f.by === clientMe.uid });
    bindRows($('cp-out'), out, clientMe.uid, cpLists, cpSay);
    bindRows($('cp-in'), inn, clientMe.uid, cpLists, cpSay);
  }
  function initClientPage() {
    if (!$('clients') || $('clients').dataset.ready) return;
    $('clients').dataset.ready = '1';
    cpSay('Loading…');
    ensure().then(() => {
      cpSay('');
      auth.onAuthStateChanged(() => { cpRefresh().catch(e => cpSay(errText(e), true)); });
    }).catch(e => cpSay(errText(e), true));
    $('cp-tab-in').addEventListener('click', () => cpMode(false));
    $('cp-tab-new').addEventListener('click', () => cpMode(true));
    $('cp-form').addEventListener('submit', async e => {
      e.preventDefault();
      const create = $('cp-form').dataset.mode === 'create';
      const email = $('cp-email').value.trim().toLowerCase(), pass = $('cp-pass').value, name = $('cp-name').value.trim();
      if (create && !name) { cpSay('Type your name so we know who you are.', true); return; }
      if (create && pass.length < 8) { cpSay('Use a password of at least 8 characters.', true); return; }
      if (create && pass !== $('cp-pass2').value) { cpSay('The two passwords are different.', true); return; }
      $('cp-go').disabled = true; cpSay(create ? 'Creating your account…' : 'Signing in…');
      try {
        await ensure();
        if (create) {
          sessionStorage.setItem('kld-cp-name', name);
          const cr = await auth.createUserWithEmailAndPassword(email, pass);
          await db.collection('clients').doc(cr.user.uid).set({ name: name.slice(0, 80), email, approved: false, created: fb.firestore.FieldValue.serverTimestamp(), newIn: 0 });
          notify('New client account: ' + name, { Name: name, Email: email, Next: 'Approve them in the console: Clients tab' });
        } else await auth.signInWithEmailAndPassword(email, pass);
        $('cp-pass').value = ''; $('cp-pass2').value = ''; cpSay('');
        await cpRefresh();
      } catch (err) { cpSay(errText(err), true); }
      $('cp-go').disabled = false;
    });
    $('cp-forgot').addEventListener('click', async () => {
      const email = $('cp-email').value.trim();
      if (!email) { cpSay('Type your email above, then press "Forgot password" again.', true); $('cp-email').focus(); return; }
      try { await ensure(); await auth.sendPasswordResetEmail(email); cpSay('If there is an account for ' + email + ', a password reset email is on its way. Check your spam folder too.'); }
      catch (err) { cpSay(errText(err), true); }
    });
    document.querySelectorAll('.cp-out-btn').forEach(b => b.addEventListener('click', async () => { await auth.signOut(); cpSay('You are signed out.'); }));
    $('cp-check').addEventListener('click', () => { cpSay(''); cpRefresh().catch(e => cpSay(errText(e), true)); });
    const send = async files => {
      if (!clientMe || !files.length) return;
      $('cp-file').disabled = true;
      try {
        const n = await uploadAll(files, clientMe.uid, 'in', clientMe, cpSay);
        if (n) {
          await db.collection('clients').doc(clientMe.uid).update({ newIn: fb.firestore.FieldValue.increment(n) });
          cpSay(n === 1 ? 'Sent. Kings Lighting Design can see it now.' : n + ' files sent. Kings Lighting Design can see them now.');
          notify('New paperwork from ' + clientMe.name, { Client: clientMe.name, Email: clientMe.email, Files: [...files].map(f => f.name).join(', ') });
        }
      } catch (err) { cpSay(errText(err), true); }
      $('cp-file').disabled = false; $('cp-file').value = '';
      await cpLists();
    };
    $('cp-file').addEventListener('change', () => send([...$('cp-file').files]));
    const drop = $('cp-drop');
    ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('over')));
    drop.addEventListener('drop', e => { e.preventDefault(); send([...e.dataTransfer.files]); });
  }

  // ---------- Admin: Clients tab in the console ----------
  let adminCreds = null, adminOn = false, openUid = null, clients = [];
  function clSay(t, bad) { const m = $('cl-msg'); if (!m) return; m.textContent = t || ''; m.classList.toggle('bad', !!bad); }
  const pendingAdmins = () => { try { return JSON.parse(localStorage.getItem('kld-cp-admins') || '{}'); } catch (e) { return {}; } };
  const savePending = o => { try { localStorage.setItem('kld-cp-admins', JSON.stringify(o)); } catch (e) {} };
  async function flushAdmins() {
    const p = pendingAdmins(), keys = Object.keys(p); if (!keys.length || !adminOn) return;
    for (const em of keys) {
      try {
        if (p[em]) await db.collection('admins').doc(em).set({ by: auth.currentUser.email, at: fb.firestore.FieldValue.serverTimestamp() });
        else await db.collection('admins').doc(em).delete();
        delete p[em];
      } catch (e) {}
    }
    savePending(p);
  }
  // Called by the console when someone is approved or removed as an admin.
  function setAdmin(email, on) {
    email = String(email || '').trim().toLowerCase(); if (!email || email === OWNER) return;
    const p = pendingAdmins(); p[email] = !!on; savePending(p);
    if (adminOn) flushAdmins();
  }
  async function adminConnect(email, pass) {
    await ensure();
    let u = null, made = false;
    // The password is always checked, even if this device already has a session for the email.
    {
      try { u = (await auth.signInWithEmailAndPassword(email, pass)).user; }
      catch (e) {
        if (!/invalid-credential|invalid-login-credentials|user-not-found/.test(e.code || '')) throw e;
        // First time: make the portal account with the same email and password as the console sign-in.
        try { u = (await auth.createUserWithEmailAndPassword(email, pass)).user; made = true; }
        catch (e2) { if (e2.code === 'auth/email-already-in-use') throw Object.assign(new Error('pw'), { code: 'kld/other-password' }); throw e2; }
      }
    }
    // Only approved emails get an admin login; an account made just now for anyone else is removed again.
    if (!(await isAdminUser(u))) {
      if (made) { try { await u.delete(); } catch (e) {} }
      await auth.signOut();
      throw Object.assign(new Error('notadmin'), { code: 'kld/not-admin' });
    }
    // Admin emails must be verified once (the security rules check it), so nobody can pose as an admin's email.
    if (!u.emailVerified) {
      await u.reload(); u = auth.currentUser;
      if (!u.emailVerified) {
        if (!sessionStorage.getItem('kld-cp-verify-sent')) { await u.sendEmailVerification(); sessionStorage.setItem('kld-cp-verify-sent', '1'); }
        await auth.signOut();  // no half-finished session stays behind
        throw Object.assign(new Error('verify'), { code: 'kld/verify' });
      }
      await u.getIdToken(true);
    }
    if (!(await isAdminUser(u))) throw Object.assign(new Error('notadmin'), { code: 'kld/not-admin' });
    adminOn = true;
    await flushAdmins();
  }
  function adminErr(e) {
    const c = (e && e.code) || '';
    if (c === 'kld/verify') return 'One-time step: we sent a verification link to ' + ((auth && auth.currentUser && auth.currentUser.email) || 'your email') + '. Open it (check spam too), then type your password and press Connect again.';
    if (c === 'kld/other-password') return 'Your client-portal password is different from your console password. Type it below, or use "Forgot password" to reset it.';
    if (c === 'kld/not-admin') return 'This account is not a client-portal admin yet. Ask the main admin to approve your email again in Access (they need to have the Clients tab open once after approving).';
    if (c === 'permission-denied' || c === 'failed-precondition' || c === 'not-found') return 'The database is not ready. Check that Firestore is created and the security rules are published (see the setup steps).';
    return errText(e);
  }
  async function clRender() {
    if (!$('cl-list')) return;
    $('cl-auth').hidden = adminOn; $('cl-body').hidden = !adminOn;
    if (!adminOn) {
      const u = auth && auth.currentUser;
      if (adminCreds) { const c = adminCreds; adminCreds = null; clSay('Connecting to the client portal…'); try { await adminConnect(c.email, c.pass); clSay(''); return clRender(); } catch (e) { clSay(adminErr(e), true); $('cl-email').value = c.email; } }
      else if (u) { try { if (await isAdminUser(u)) { adminOn = true; await flushAdmins(); return clRender(); } } catch (e) {} }
      return;
    }
    $('cl-who').textContent = 'Connected as ' + auth.currentUser.email;
    $('cl-link').value = location.origin + location.pathname + '#clients';
    try {
      const snap = await db.collection('clients').get();
      clients = snap.docs.map(d => Object.assign({ uid: d.id }, d.data())).sort((a, b) => (a.approved - b.approved) || String(a.name).localeCompare(String(b.name)));
    } catch (e) { clSay(adminErr(e), true); return; }
    const waiting = clients.filter(c => !c.approved).length, fresh = clients.reduce((n, c) => n + (c.newIn || 0), 0);
    const tab = document.querySelector('.ap-tabs [data-tab="clients"]');
    if (tab) tab.innerHTML = 'Clients' + (waiting + fresh ? ' <span class="dot" aria-label="needs attention"></span>' : '');
    $('cl-list').innerHTML = clients.length ? clients.map(c => '<div class="ac-row" data-uid="' + esc(c.uid) + '"><b>' + esc(c.name || 'No name') + '</b><span>' + esc(c.email) + '</span>' +
      (c.approved ? '' : '<span class="ac-pill owner">Waiting for you</span>') + (c.newIn ? '<span class="ac-pill owner">' + c.newIn + ' new</span>' : '') +
      '<span class="cl-btns">' + (c.approved ? '<button type="button" data-act="open">Open</button>' : '<button type="button" data-act="ok">Approve</button>') + '<button type="button" data-act="rm">Remove</button></span></div>').join('')
      : '<span class="ap-note">No clients yet. Send them the link below; they make their own account and show up here for you to approve.</span>';
    $('cl-list').querySelectorAll('.ac-row').forEach(row => row.querySelectorAll('button').forEach(b => b.addEventListener('click', async () => {
      const c = clients.find(x => x.uid === row.dataset.uid); if (!c) return;
      try {
        if (b.dataset.act === 'ok') { await db.collection('clients').doc(c.uid).update({ approved: true }); clSay(c.name + ' is approved and can see their documents now.'); }
        else if (b.dataset.act === 'open') { openUid = c.uid; }
        else {
          if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Click again to remove'; setTimeout(() => { if (b.isConnected) { b.dataset.armed = ''; b.textContent = 'Remove'; } }, 4000); return; }
          const files = await listFiles(c.uid); for (const f of files) await delFile(c.uid, f);
          await db.collection('clients').doc(c.uid).delete(); if (openUid === c.uid) openUid = null;
          clSay(c.name + ' is removed, with their files. Their login still exists, but it no longer opens anything.');
        }
      } catch (e) { clSay(adminErr(e), true); }
      clRender();
    })));
    await clOpen();
  }
  async function clOpen() {
    const c = clients.find(x => x.uid === openUid);
    $('cl-open').hidden = !c; if (!c) return;
    $('cl-name').textContent = c.name + ' · ' + c.email;
    let list = [];
    try { list = await listFiles(c.uid); } catch (e) { clSay(adminErr(e), true); return; }
    const out = list.filter(f => f.dir === 'out'), inn = list.filter(f => f.dir === 'in');
    $('cl-out').innerHTML = fileRows(out, 'Nothing sent yet.', { canDelete: () => true, showBy: true });
    $('cl-in').innerHTML = fileRows(inn, 'Nothing from them yet.', { canDelete: () => true, newMark: true });
    bindRows($('cl-out'), out, c.uid, clOpen, clSay); bindRows($('cl-in'), inn, c.uid, clOpen, clSay);
    // Opening a client marks their paperwork as seen.
    const unseen = inn.filter(f => !f.seen);
    if (unseen.length || c.newIn) {
      try { for (const f of unseen) await db.collection('clients').doc(c.uid).collection('files').doc(f.id).update({ seen: true }); await db.collection('clients').doc(c.uid).update({ newIn: 0 }); c.newIn = 0; } catch (e) {}
    }
  }
  function initAdminTab() {
    if (!$('cl-list') || $('cl-list').dataset.ready) return;
    $('cl-list').dataset.ready = '1';
    $('cl-connect').addEventListener('click', async () => {
      const email = $('cl-email').value.trim().toLowerCase(), pass = $('cl-pass').value;
      if (!email || !pass) { clSay('Type your email and client-portal password.', true); return; }
      $('cl-connect').disabled = true; clSay('Connecting…');
      try { await adminConnect(email, pass); $('cl-pass').value = ''; clSay(''); await clRender(); } catch (e) { clSay(adminErr(e), true); }
      $('cl-connect').disabled = false;
    });
    $('cl-forgot').addEventListener('click', async () => {
      const email = $('cl-email').value.trim(); if (!email) { clSay('Type your email first.', true); return; }
      try { await ensure(); await auth.sendPasswordResetEmail(email); clSay('A password reset email is on its way to ' + email + '.'); } catch (e) { clSay(errText(e), true); }
    });
    $('cl-file').addEventListener('change', async () => {
      const c = clients.find(x => x.uid === openUid); const files = [...$('cl-file').files]; if (!c || !files.length) return;
      $('cl-file').disabled = true;
      try { const n = await uploadAll(files, c.uid, 'out', { uid: auth.currentUser.uid, name: 'Kings Lighting Design' }, clSay); if (n) clSay((n === 1 ? 'Sent to ' : n + ' files sent to ') + c.name + '. They see it next time they sign in.'); }
      catch (e) { clSay(adminErr(e), true); }
      $('cl-file').disabled = false; $('cl-file').value = ''; await clOpen();
    });
    $('cl-refresh').addEventListener('click', () => { clSay(''); clRender(); });
    $('cl-signout').addEventListener('click', async () => { await auth.signOut(); adminOn = false; openUid = null; clSay('Disconnected from the client portal.'); clRender(); });
    $('cl-link-copy').addEventListener('click', () => { $('cl-link').select(); try { navigator.clipboard.writeText($('cl-link').value); } catch (e) { document.execCommand('copy'); } clSay('Link copied. Send it to your client.'); });
  }
  async function openAdmin() {
    initAdminTab();
    clSay('Loading…');
    try { await ensure(); clSay(''); await clRender(); } catch (e) { clSay(adminErr(e), true); }
  }

  // ---------- Phone remote relay: remotes/{code} holds the cue text, remotes/{code}/cmds the taps ----------
  // The code is a long random secret; firestore.rules only lets someone who knows it read or write it.
  function remote(code, onCmd, onState) {
    let off = null, closed = false, last = null, beat = null;
    const ref = () => db.collection('remotes').doc(code);
    ensure().then(() => {
      if (closed) return;
      let first = true;
      off = ref().collection('cmds').orderBy('at').onSnapshot(snap => {
        onState('ok');
        snap.docChanges().forEach(ch => {
          if (ch.type !== 'added') return;
          // Taps left over from before the console was listening are cleared, not run.
          if (!first) onCmd(String(ch.doc.data().m || ''));
          ch.doc.ref.delete().catch(() => {});
        });
        first = false;
      }, e => onState('error', e && e.code));
      if (last != null) put(last);
      // A heartbeat lets the phone tell a console that is open from one that was closed.
      beat = setInterval(() => { if (last != null) put(last); }, 60000);
    }).catch(e => onState('error', (e && e.code) || 'load'));
    function put(m) {
      if (!db) return;
      ref().set({ m: String(m).slice(0, 200), at: firebase.firestore.FieldValue.serverTimestamp() }).catch(e => onState('error', e && e.code));
    }
    return {
      status(m) { last = m; put(m); },
      close() { closed = true; if (off) off(); if (beat) clearInterval(beat); if (db) ref().set({ m: 'The console turned the phone remote off.', at: firebase.firestore.FieldValue.serverTimestamp() }).catch(() => {}); }
    };
  }

  // ---------- Console sign-in: the console and Effects page are for admins only, checked by Firebase ----------
  // Admins are the main admin plus the emails in /admins, each with a verified email.
  const roleOf = u => u.email.toLowerCase() === OWNER ? 'owner' : 'team';
  async function consoleLogin(email, pass) {
    email = String(email || '').trim().toLowerCase();
    try { await adminConnect(email, pass); return roleOf(auth.currentUser); }
    catch (e) {
      const c = (e && e.code) || '';
      const text = c === 'kld/verify' ? 'One-time step: we sent a verification link to ' + email + '. Open it (check Spam too), then sign in again.'
        : c === 'kld/not-admin' ? 'That account is not an approved admin. Ask Kings Lighting Design to add your email in Access.'
        : c === 'kld/other-password' ? 'That email and password do not match. Try again or press "Forgot password".'
        : adminErr(e);
      throw Object.assign(new Error(text), { code: c, text });
    }
  }
  // Is someone already signed in on this device as an admin? Resolves 'owner', 'team' or null.
  async function consoleSession() {
    await ensure();
    const u = await new Promise(res => { const off = auth.onAuthStateChanged(x => { off(); res(x); }); });
    if (!u || !u.emailVerified || !(await isAdminUser(u))) return null;
    adminOn = true; flushAdmins();
    return roleOf(u);
  }
  async function resetPassword(email) { await ensure(); await auth.sendPasswordResetEmail(String(email || '').trim()); }
  async function listAdmins() {
    await ensure();
    const snap = await db.collection('admins').get();
    return snap.docs.map(d => Object.assign({ email: d.id }, d.data()));
  }
  async function addAdmin(email, name) {
    email = String(email || '').trim().toLowerCase(); await ensure();
    await db.collection('admins').doc(email).set({ name: String(name || '').slice(0, 60), by: auth.currentUser ? auth.currentUser.email : '', at: fb.firestore.FieldValue.serverTimestamp() });
    return inviteAdmin(email);
  }
  // Sets up the new admin's Firebase account straight away and emails them a link to choose their password.
  // A second, short-lived Firebase app does it, so the admin doing the inviting stays signed in.
  // Returns 'invited' (new account, email sent), 'existing' (they already have an account: same password works) or 'manual'.
  async function inviteAdmin(email) {
    let app2 = null;
    try {
      app2 = fb.initializeApp(CONFIG, 'kld-invite-' + Date.now());
      const a2 = app2.auth();
      const emu = window.KLD_FB_EMU; if (emu) a2.useEmulator(emu.auth);
      const rnd = new Uint8Array(24); crypto.getRandomValues(rnd);
      const temp = Array.from(rnd, b => b.toString(16).padStart(2, '0')).join('') + 'Aa1!';
      try { await a2.createUserWithEmailAndPassword(email, temp); }
      catch (e) { if (e.code === 'auth/email-already-in-use') return 'existing'; throw e; }
      await a2.signOut();
      const back = { url: location.origin + location.pathname.replace(/[^/]*$/, '') + '#console' };
      try { await a2.sendPasswordResetEmail(email, back); } catch (e) { await a2.sendPasswordResetEmail(email); }
      return 'invited';
    } catch (e) { return 'manual'; }
    finally { if (app2) app2.delete().catch(() => {}); }
  }
  // ---- Show photos for the Recent shows cards: anyone can look, admins add and remove them ----
  // Each photo is a small thumbnail in gallery/{id} and the full picture in gallery/{id}/full/img,
  // so opening a show loads only thumbnails until someone clicks a photo.
  async function galleryList(show) {
    await ensure();
    const snap = await db.collection('gallery').where('show', '==', show).get();
    return snap.docs.map(d => Object.assign({ id: d.id }, d.data())).sort((a, b) => (a.n || 0) - (b.n || 0));
  }
  async function galleryFull(id) {
    await ensure();
    const d = await db.collection('gallery').doc(id).collection('full').doc('img').get();
    return d.exists ? d.data().d : null;
  }
  async function galleryAdd(show, full, thumb, w, h, cap, n) {
    await ensure();
    if (!auth.currentUser) throw Object.assign(new Error('signin'), { code: 'kld/signin' });
    const ref = db.collection('gallery').doc();
    await ref.collection('full').doc('img').set({ d: full });
    await ref.set({ show, th: thumb, w, h, cap: String(cap || '').slice(0, 140), n: n || Date.now(), at: fb.firestore.FieldValue.serverTimestamp(), by: auth.currentUser.email });
    return ref.id;
  }
  async function galleryCaption(id, cap) { await ensure(); await db.collection('gallery').doc(id).update({ cap: String(cap || '').slice(0, 140) }); }
  async function galleryRemove(id) {
    await ensure();
    await db.collection('gallery').doc(id).collection('full').doc('img').delete();
    await db.collection('gallery').doc(id).delete();
  }
  async function removeAdmin(email) { await ensure(); await db.collection('admins').doc(String(email).toLowerCase()).delete(); }

  window.KLD_PORTAL = {
    consoleLogin, consoleSession, resetPassword, listAdmins, addAdmin, removeAdmin,
    remote,
    galleryList, galleryFull, galleryAdd, galleryCaption, galleryRemove,
    openClientPage: initClientPage,
    openAdmin,
    // The console passes the admin's sign-in here so the Clients tab can connect without asking again (kept in memory only).
    adminSignedIn(email, pass) { adminCreds = { email: String(email).trim().toLowerCase(), pass }; },
    adminSignedOut() { adminCreds = null; if (adminOn && auth) { auth.signOut(); adminOn = false; } },
    setAdmin
  };
})();
