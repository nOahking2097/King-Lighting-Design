/* Kings Lighting Design: the "Ask us" assistant in the bottom corner.
   It answers common questions from what is on this site, and passes anything else
   (or a message from the visitor) to the studio by email through FormSubmit.
   It runs entirely in the browser: no outside AI service and no keys. */
(function () {
  'use strict';
  if (window.KLD_ASSIST) return;
  const TO = 'noahking110@gmail.com', PHONE = '(609) 703-2604', TEL = '+16097032604';
  const root = document.documentElement;
  if (root.classList.contains('embed')) return;

  // ---- What the assistant knows: each topic has words that point to it and an answer. ----
  const go = (hash, label) => ({ label, hash });
  const TOPICS = [
    { id: 'hello', words: ['hi', 'hello', 'hey', 'good morning', 'good afternoon', 'yo', 'sup'],
      text: 'Hi! Ask me anything about Kings Lighting Design: what we do, prices, how long a show takes, or how to reach us.' },
    { id: 'services', words: ['service', 'services', 'what do you do', 'offer', 'help with', 'provide', 'design'],
      text: 'We design lighting for plays, musicals, church services and events. That covers 3D previsualization of your room, the light plot and paperwork, programming the cues offline on ETC Eos or grandMA3, and adapting a design for tours.',
      links: [go('#services', 'See our services')] },
    { id: 'previs', words: ['previs', '3d', 'visualization', 'visualisation', 'model', 'capture', 'wysiwyg', 'vectorworks'],
      text: 'We build a live 3D model of your venue and set, focus every light in it, and play the cues back for the director before load-in. Nothing gets hung until the looks are agreed.',
      links: [go('#services', 'Stage previsualization')] },
    { id: 'price', words: ['price', 'cost', 'how much', 'quote', 'estimate', 'budget', 'rate', 'rates', 'charge', 'pay', 'afford', 'expensive', 'cheap', 'fee'],
      text: 'Every room is different, so the price depends on the venue size and how much you need: a design and plot only, an upgrade with new fixtures and training, or a full system. Tell us about your room and we will reply with a price, usually within two working days.',
      contact: true },
    { id: 'time', words: ['how long', 'timeline', 'weeks', 'schedule', 'when can', 'lead time', 'deadline', 'soon', 'turnaround'],
      text: 'A school musical or mid-size play usually takes ten to twelve weeks from the first meeting to opening night. The earlier we see the set drawings, the better. Shorter timelines are often possible, so ask.',
      links: [go('#process', 'How a show comes together')] },
    { id: 'church', words: ['church', 'churches', 'church lighting', 'worship', 'sunday', 'service lighting', 'pastor', 'ministry', 'sanctuary', 'volunteer', 'volunteers'],
      text: 'Yes, we light churches. We design for worship, set up the console so a volunteer can run a whole Sunday with the Go button, and train your team. Night to Shine at Fresh Start Church is one of ours.',
      links: [go('#work', 'See our work')] },
    { id: 'theater', words: ['theater', 'theatre', 'play', 'musical', 'school', 'drama', 'auditorium', 'high school'],
      text: 'Plays and musicals are where we started. We lit Frozen at Egg Harbor Township High School in 2026. We work with the director and set designer from the first read-through to opening night.',
      links: [go('#work', 'See our work'), go('#process', 'Our process')] },
    { id: 'event', words: ['event', 'concert', 'wedding', 'party', 'gala', 'prom', 'conference', 'festival', 'dance'],
      text: 'We light events and concerts too. Tell us the date, the venue and the feel you want, and we will come back with ideas and a price.',
      contact: true },
    { id: 'work', words: ['portfolio', 'past', 'previous', 'examples', 'shows you', 'worked on', 'work', 'experience', 'frozen', 'night to shine'],
      text: 'Recent shows include Frozen at Egg Harbor Township High School (2026) and Night to Shine at Fresh Start Church.',
      links: [go('#work', 'Recent shows')] },
    { id: 'photos', words: ['photo', 'photos', 'pictures', 'pics', 'gallery', 'images', 'see the show'],
      text: 'Under Recent shows, each show has a See photos button. Click it (or the show picture) to flick through photos from that event.',
      links: [go('#work', 'Recent shows')] },
    { id: 'paper', words: ['paperwork', 'plot', 'drawing', 'hookup', 'lightwright', 'magic sheet', 'focus chart', 'deliver', 'get from', 'files', 'show file'],
      text: 'Your crew gets the light plot and section (VWX, DWG, PDF), the channel hookup and instrument schedule, focus charts with photos from the model, a magic sheet, the show file with cues (Eos or grandMA3), and renders and a cue video for the director.',
      links: [go('#deliverables', 'Show paperwork')] },
    { id: 'console', words: ['console', 'board', 'eos', 'grandma', 'grand ma', 'ma3', 'etc', 'program', 'programming', 'cues', 'timecode', 'midi', 'dmx'],
      text: 'We program ETC Eos and grandMA3, offline against the 3D model, so your board operator starts tech with groups, palettes and a first cue stack already written. Timecode shows are fine too.' },
    { id: 'tour', words: ['tour', 'touring', 'transfer', 'remount', 'move', 'new venue'],
      text: 'For tours and transfers we adapt the design to each venue\'s rig and trim heights in the model, so the re-light is planned before the truck arrives.' },
    { id: 'train', words: ['train', 'training', 'teach', 'learn', 'lesson'],
      text: 'Training is part of our upgrade and full-system packages: we teach your volunteers or students to run the show, change looks and save cues.' },
    { id: 'gear', words: ['equipment', 'fixtures', 'buy', 'install', 'installation', 'rent', 'rental', 'hang', 'rig', 'led', 'lights for sale'],
      text: 'We can design only (you buy and install), upgrade your rig with new LED fixtures, programming and training, or do a full system with design, fixtures, console, installation and training.',
      contact: true },
    { id: 'where', words: ['where', 'location', 'located', 'area', 'near', 'travel', 'new jersey', 'nj', 'south jersey', 'atlantic', 'address', 'come to'],
      text: 'We are based in Egg Harbor Township, New Jersey. Tell us where your venue is and we will let you know about travel.',
      contact: true },
    { id: 'contact', words: ['contact', 'email', 'phone', 'call', 'reach', 'talk', 'speak', 'number', 'message', 'get in touch', 'human', 'person', 'owner', 'book', 'hire', 'booking', 'available', 'availability'],
      text: 'You can call or text ' + PHONE + ', email ' + TO + ', or leave a message right here and it goes straight to our inbox.',
      contact: true, call: true },
    { id: 'client', words: ['client login', 'login', 'log in', 'sign in', 'portal', 'documents', 'upload', 'my files', 'account', 'password'],
      text: 'Clients have their own login to see the documents we send and to upload paperwork for us. Use "Client login" at the top of the page. If you forgot your password, the sign-in page can send a reset email.',
      links: [go('#clients', 'Client login')] },
    { id: 'demo', words: ['demo', 'try', '3d console', 'simulator', 'virtual'],
      text: 'Our 3D lighting console is a studio tool for our team and clients. If you would like to see your room in it, ask us for a previs session.',
      contact: true },
    { id: 'thanks', words: ['thanks', 'thank you', 'thx', 'ty', 'great', 'awesome', 'cool', 'perfect', 'ok', 'okay'],
      text: 'You are welcome! Anything else, just ask.' }
  ];
  const SUGGEST = ['What do you do?', 'How much does it cost?', 'How long does a show take?', 'Do you light churches?', 'Contact the studio'];

  const norm = s => ' ' + String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
  function answer(q) {
    const t = norm(q);
    let best = null, bestScore = 0;
    TOPICS.forEach(T => {
      let sc = 0;
      T.words.forEach(w => { if (t.includes(' ' + w + ' ') || (w.length > 4 && t.includes(w))) sc += w.split(' ').length + (w.length > 6 ? 1 : 0); });
      // Small talk only wins when nothing real was asked.
      if (T.id === 'hello' || T.id === 'thanks') sc *= 0.5;
      if (sc > bestScore) { bestScore = sc; best = T; }
    });
    return bestScore > 0 ? best : null;
  }

  // ---- Styles ----
  const css = `
  .ka-btn { position: fixed; right: 18px; bottom: 18px; z-index: 58; display: flex; align-items: center; gap: 8px; padding: 12px 16px 12px 14px;
    border: 0; border-radius: 999px; background: var(--accent, #B23A1E); color: var(--accent-ink, #fff); font: 600 15px var(--f-body, system-ui);
    box-shadow: 0 8px 24px rgba(0,0,0,.28); cursor: pointer; }
  .ka-btn svg { width: 20px; height: 20px; }
  .ka-btn:hover { transform: translateY(-1px); }
  .ka { position: fixed; right: 18px; bottom: 18px; z-index: 59; width: min(370px, calc(100vw - 24px)); height: min(560px, calc(100dvh - 36px));
    display: flex; flex-direction: column; background: var(--bg, #F2ECE0); color: var(--fg, #1F1B16); border: 1px solid var(--line, #CFC4B1);
    border-radius: 12px; box-shadow: 0 20px 50px rgba(0,0,0,.32); font: 15px/1.5 var(--f-body, system-ui); overflow: hidden; }
  .ka[hidden], .ka-btn[hidden] { display: none; }
  .ka-top { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: var(--stage, #0A0C10); color: var(--stage-fg, #E9EBEF); }
  .ka-top b { font: 600 15px var(--f-body, system-ui); display: block; }
  .ka-top small { color: var(--stage-muted, #8A91A0); font-size: 12px; }
  .ka-top .ka-dot { width: 32px; height: 32px; border-radius: 50%; background: var(--accent, #B23A1E); display: grid; place-items: center; flex: none; }
  .ka-top .ka-dot svg { width: 18px; height: 18px; color: #fff; }
  .ka-x { margin-left: auto; background: none; border: 0; color: inherit; font-size: 22px; line-height: 1; cursor: pointer; padding: 4px 6px; }
  .ka-log { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 10px; }
  .ka-m { max-width: 88%; padding: 9px 12px; border-radius: 12px; white-space: pre-wrap; overflow-wrap: anywhere; }
  .ka-m.bot { background: var(--surface, #E8DFCF); border-bottom-left-radius: 4px; align-self: flex-start; }
  .ka-m.me { background: var(--accent, #B23A1E); color: var(--accent-ink, #fff); border-bottom-right-radius: 4px; align-self: flex-end; }
  .ka-m a { color: inherit; font-weight: 600; }
  .ka-chips { display: flex; flex-wrap: wrap; gap: 6px; }
  .ka-chip { border: 1px solid var(--line, #CFC4B1); background: transparent; color: var(--fg, #1F1B16); border-radius: 999px; padding: 5px 11px;
    font: 13.5px var(--f-body, system-ui); cursor: pointer; }
  .ka-chip:hover, .ka-chip.pri { border-color: var(--accent, #B23A1E); color: var(--accent, #B23A1E); }
  .ka-form { display: grid; gap: 8px; background: var(--surface, #E8DFCF); padding: 12px; border-radius: 10px; }
  .ka-form label { font-size: 12.5px; color: var(--muted, #655C50); display: grid; gap: 3px; }
  .ka-form input, .ka-form textarea, .ka-in input { font: 15px var(--f-body, system-ui); padding: 8px 10px; border: 1px solid var(--line, #CFC4B1);
    border-radius: 6px; background: var(--bg, #F2ECE0); color: var(--fg, #1F1B16); width: 100%; }
  .ka-form textarea { min-height: 80px; resize: vertical; }
  .ka-form .ka-hp { position: absolute; left: -9999px; width: 1px; height: 1px; }
  .ka-form .ka-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
  .ka-send { border: 0; border-radius: 6px; background: var(--accent, #B23A1E); color: var(--accent-ink, #fff); padding: 8px 14px; font: 600 14px var(--f-body, system-ui); cursor: pointer; }
  .ka-send:disabled { opacity: .6; cursor: wait; }
  .ka-err { color: var(--accent, #B23A1E); font-size: 13px; }
  .ka-in { display: flex; gap: 8px; padding: 10px; border-top: 1px solid var(--line, #CFC4B1); }
  .ka-in input { flex: 1; }
  .ka-foot { font-size: 11.5px; color: var(--muted, #655C50); text-align: center; padding: 0 10px 8px; }
  .ka-typing { align-self: flex-start; color: var(--muted, #655C50); font-size: 13px; }
  /* Out of the way while the console training coach is on screen, and in the console's full screen. */
  html.is-training .ka-btn, html.is-training .ka, html.is-admin.ka-on-console .ka-btn, :fullscreen .ka-btn { display: none !important; }
  @media (max-width: 560px) { .ka { right: 8px; left: 8px; bottom: 8px; width: auto; height: calc(100dvh - 16px); } .ka-btn { right: 12px; bottom: 12px; } }
  @media print { .ka, .ka-btn { display: none !important; } }`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>';
  const BULB = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>';

  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'ka-btn'; btn.setAttribute('aria-label', 'Ask us a question'); btn.innerHTML = ICON + '<span>Ask us</span>';
  const box = document.createElement('div');
  box.className = 'ka'; box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Kings Lighting Design assistant');
  box.innerHTML = '<div class="ka-top"><span class="ka-dot">' + BULB + '</span><div><b>Kings Lighting assistant</b><small>Answers right away · messages go to our inbox</small></div><button type="button" class="ka-x" aria-label="Close">×</button></div>' +
    '<div class="ka-log" aria-live="polite"></div>' +
    '<form class="ka-in"><input type="text" maxlength="400" placeholder="Ask a question…" aria-label="Your question" autocomplete="off"><button type="submit" class="ka-send">Send</button></form>' +
    '<div class="ka-foot">Automatic answers from this site. Messages go to our inbox: see our <a href="/privacy.html" target="_blank" rel="noopener">privacy policy</a>.</div>';
  document.body.appendChild(btn); document.body.appendChild(box);
  const log = box.querySelector('.ka-log'), inp = box.querySelector('.ka-in input');

  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const scrollEnd = () => { log.scrollTop = log.scrollHeight; };
  function say(text, who) {
    const m = document.createElement('div'); m.className = 'ka-m ' + (who || 'bot');
    m.innerHTML = esc(text).replace(/\(609\) 703-2604/g, '<a href="tel:' + TEL + '">' + PHONE + '</a>').replace(new RegExp(TO.replace(/[.@]/g, '\\$&'), 'g'), '<a href="mailto:' + TO + '">' + TO + '</a>');
    log.appendChild(m); scrollEnd(); return m;
  }
  function chips(list) {
    const row = document.createElement('div'); row.className = 'ka-chips';
    list.forEach(c => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ka-chip' + (c.pri ? ' pri' : ''); b.textContent = c.label;
      b.addEventListener('click', c.run); row.appendChild(b);
    });
    log.appendChild(row); scrollEnd();
  }
  function jump(hash) {
    const el = document.querySelector(hash);
    if (el && el.hidden) return false;
    location.hash = hash;
    if (window.innerWidth <= 560) close();
    return true;
  }
  const asked = [];
  function reply(q) {
    const T = answer(q);
    asked.push(q);
    const typing = document.createElement('div'); typing.className = 'ka-typing'; typing.textContent = 'Typing…'; log.appendChild(typing); scrollEnd();
    setTimeout(() => {
      typing.remove();
      if (!T) {
        say('I am not sure about that one, but the team can answer it. Want to send your question to our inbox? We usually reply within two working days.');
        chips([{ label: 'Send my question', pri: true, run: () => contactForm(q) }, { label: 'Call ' + PHONE, run: () => { location.href = 'tel:' + TEL; } }]);
        return;
      }
      say(T.text);
      const c = [];
      (T.links || []).forEach(l => { if (document.querySelector(l.hash) && !document.querySelector(l.hash).hidden) c.push({ label: l.label + ' ↓', run: () => jump(l.hash) }); });
      if (T.contact) c.push({ label: 'Message the studio', pri: true, run: () => contactForm(T.id === 'contact' ? '' : q) });
      if (T.call) c.push({ label: 'Call ' + PHONE, run: () => { location.href = 'tel:' + TEL; } });
      if (!T.contact && T.id !== 'hello' && T.id !== 'thanks') c.push({ label: 'Ask the team', run: () => contactForm(q) });
      if (c.length) chips(c);
    }, 350);
  }

  let formOpen = null;
  function contactForm(question) {
    if (formOpen && formOpen.isConnected) { formOpen.querySelector('input').focus(); return; }
    say('Leave your details and a message. It goes straight to our inbox and we will get back to you.');
    const f = document.createElement('form'); f.className = 'ka-form'; f.noValidate = true;
    f.innerHTML = '<label>Your name<input name="name" autocomplete="name" maxlength="80" required></label>' +
      '<label>Email<input name="email" type="email" autocomplete="email" maxlength="120" required></label>' +
      '<label>Phone (optional)<input name="phone" type="tel" autocomplete="tel" maxlength="40"></label>' +
      '<label>Message<textarea name="msg" maxlength="2000" required></textarea></label>' +
      '<input class="ka-hp" name="hp" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<div class="ka-row"><button type="submit" class="ka-send">Send message</button><span class="ka-err" aria-live="polite"></span></div>';
    f.elements.msg.value = question || '';
    try { const saved = JSON.parse(localStorage.getItem('kld-assist-me') || 'null'); if (saved) { f.elements.name.value = saved.n || ''; f.elements.email.value = saved.e || ''; } } catch (e) {}
    log.appendChild(f); scrollEnd(); formOpen = f;
    (f.elements.name.value ? f.elements.msg : f.elements.name).focus();
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const err = f.querySelector('.ka-err'), send = f.querySelector('.ka-send');
      const name = f.elements.name.value.trim(), email = f.elements.email.value.trim(), msg = f.elements.msg.value.trim(), phone = f.elements.phone.value.trim();
      if (f.elements.hp.value) return;
      if (!name) { err.textContent = 'Add your name.'; f.elements.name.focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { err.textContent = 'Add an email we can reply to.'; f.elements.email.focus(); return; }
      if (!msg) { err.textContent = 'Write a short message.'; f.elements.msg.focus(); return; }
      err.textContent = ''; send.disabled = true; send.textContent = 'Sending…';
      try {
        const r = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(TO), {
          method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ _subject: 'Website assistant: message from ' + name, _template: 'table', _captcha: 'false', _replyto: email,
            Name: name, Email: email, Phone: phone || '(not given)', Message: msg,
            'Questions asked': asked.slice(-6).join(' | ') || '(none)', Page: location.href.split('#')[0] })
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok || String(d.success) === 'false') throw new Error(d.message || 'failed');
        try { localStorage.setItem('kld-assist-me', JSON.stringify({ n: name, e: email })); } catch (e2) {}
        f.remove(); formOpen = null;
        say('Thanks, ' + name.split(' ')[0] + '! Your message is on its way. We usually reply within two working days, at ' + email + '.');
        if (typeof window.kldTrack === 'function') window.kldTrack('assistant/message-sent');
      } catch (e2) {
        send.disabled = false; send.textContent = 'Send message';
        err.textContent = 'It did not send. Please email ' + TO + ' or call ' + PHONE + '.';
      }
    });
  }

  let started = false;
  function open() {
    box.hidden = false; btn.hidden = true;
    if (!started) {
      started = true;
      say('Hi! I am the Kings Lighting Design assistant. Ask me about our lighting design work, prices and timelines, or send the team a message.');
      chips(SUGGEST.map(s => ({ label: s, pri: s === 'Contact the studio', run: () => { say(s, 'me'); reply(s); } })));
    }
    setTimeout(() => inp.focus(), 50);
    if (typeof window.kldTrack === 'function') window.kldTrack('assistant/open');
  }
  function close() { box.hidden = true; btn.hidden = false; }
  btn.addEventListener('click', open);
  box.querySelector('.ka-x').addEventListener('click', close);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !box.hidden) close(); });
  box.querySelector('.ka-in').addEventListener('submit', e => {
    e.preventDefault();
    const q = inp.value.trim(); if (!q) return;
    inp.value = ''; say(q, 'me'); reply(q);
  });
  // Admins working the 3D console get the whole screen: the button steps aside while the console fills the view.
  const con = document.getElementById('console');
  if (con && 'IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(en => root.classList.toggle('ka-on-console', en.intersectionRatio > 0.35)), { threshold: [0, 0.35, 0.6] }).observe(con);
  window.KLD_ASSIST = { open, close, answer };
})();
