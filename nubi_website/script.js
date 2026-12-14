(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const uid = () => Math.random().toString(36).slice(2, 9);

  /* ======================================================================
     PART 1 — page behaviour (desktop window, greeting, flow)
     ====================================================================== */
  const greeting = $('#greeting');
  const hr = new Date().getHours();
  greeting.textContent = (hr < 5 ? 'Good evening' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + '.';

  $$('#sideNav li').forEach(li => li.addEventListener('click', () => {
    $$('#sideNav li').forEach(x => x.classList.remove('active'));
    li.classList.add('active');
  }));

  const labels = {
    pending: 'Pending',
    progress: 'In progress…',
    done: () => 'Completed · ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  };
  const order = ['pending', 'progress', 'done'];
  function setState(item, st) {
    item.classList.remove('pending', 'progress', 'done');
    item.classList.add(st);
    item.dataset.state = st;
    const l = labels[st];
    $('small', item).textContent = typeof l === 'function' ? l() : l;
  }
  const bindItem = item => item.addEventListener('click', () =>
    setState(item, order[(order.indexOf(item.dataset.state) + 1) % order.length]));
  $$('#flow .item').forEach(bindItem);

  const form = $('#promptForm'), input = $('#promptInput');
  form.addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) { input.focus(); return; }
    const li = document.createElement('li');
    li.className = 'item pending fresh';
    li.dataset.state = 'pending';
    li.innerHTML = '<span class="node"></span><span class="chev"></span><div class="txt"><b></b><small>Pending</small></div><span class="status"></span>';
    $('b', li).textContent = text.charAt(0).toUpperCase() + text.slice(1);
    $('#flow').appendChild(li);
    bindItem(li);
    input.value = '';
    const items = $$('#flow .item');
    if (items.length > 5) items[0].remove();
  });

  const ideas = ['What do you want to do?', 'Summarize my meeting notes', 'Rename files in Downloads', 'Draft a reply to Sam'];
  let ix = 0;
  setInterval(() => {
    if (document.activeElement === input || input.value) return;
    ix = (ix + 1) % ideas.length;
    input.placeholder = ideas[ix];
  }, 3600);

  const hint = $('#scrollHint');
  hint.style.transition = 'opacity .3s, color .2s';
  addEventListener('scroll', () => hint.style.opacity = scrollY > 40 ? '0' : '1', { passive: true });

  /* ======================================================================
     PART 2 — phone: state, 3D pose, content blocks
     ====================================================================== */
  const KEY = 'nmp-studio-v1';
  const ICONS = {
    doc: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
    calendar: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M8 14h3"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="M4 7l8 6 8-6"/>',
    chat: '<path d="M4 5h16v11H9l-5 4z"/>',
    folder: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
    mic: '<rect x="9" y="3" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
    bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    camera: '<rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8.5 7l1.5-2.5h4L15.5 7"/>',
    search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'
  };
  const PRESETS = {
    showcase: { rx: 5, ry: -16, rz: 2, ps: 1, depth: 3, tx: 0, ty: 0 },
    flat:     { rx: 0, ry: 0, rz: 0, ps: 1, depth: 2, tx: 0, ty: 0 },
    float:    { rx: 14, ry: 20, rz: -5, ps: 1.05, depth: 2, tx: 0, ty: -1 },
    profile:  { rx: 0, ry: -52, rz: 0, ps: 1, depth: 3, tx: 0, ty: 0 }
  };
  const defaults = () => ({
    pose: { ...PRESETS.showcase },
    preset: 'showcase',
    parallax: true, wires: true, theme: 'light', frame: 'titanium',
    blocks: [
      { id: uid(), type: 'title', text: 'Your agent.\nOn the go.' },
      { id: uid(), type: 'input', text: 'What do you want to do?' },
      { id: uid(), type: 'card', icon: 'doc', text: 'Scan & organize\nmy documents' },
      { id: uid(), type: 'card', icon: 'calendar', text: 'Plan my day' },
      { id: uid(), type: 'card', icon: 'mail', text: 'Draft replies\nto my inbox' }
    ]
  });

  let state = defaults();
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && Array.isArray(saved.blocks)) state = { ...state, ...saved, pose: { ...state.pose, ...(saved.pose || {}) } };
  } catch (_) { /* storage unavailable */ }
  let editing = false;
  let saveT;
  const save = () => {
    clearTimeout(saveT);
    saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (_) {} }, 200);
  };

  const phone = $('#phone'), stage = $('#phoneStage'), body = $('#pBody');
  const shadow = $('.phone-shadow'), glare = $('.glare', phone), visual = $('.hero-visual');
  const offset = { rx: 0, ry: 0 };

  function applyPose() {
    const p = state.pose;
    const s = phone.style;
    s.setProperty('--rx', (p.rx + offset.rx).toFixed(2) + 'deg');
    s.setProperty('--ry', (p.ry + offset.ry).toFixed(2) + 'deg');
    s.setProperty('--rz', p.rz + 'deg');
    s.setProperty('--ps', p.ps);
    s.setProperty('--tx', p.tx + 'em');
    s.setProperty('--ty', p.ty + 'em');
    s.setProperty('--thick', (p.depth * 0.1065).toFixed(3) + 'em');
    const ry = editing ? 0 : p.ry + offset.ry, rx = editing ? 0 : p.rx + offset.rx;
    shadow.style.transform = `translate(${(12 - ry * 0.45).toFixed(1)}%, ${(9 + rx * 0.5).toFixed(1)}%) scale(.94)`;
    phone.style.setProperty('--gx', clamp(50 - ry * 2.4, -20, 120).toFixed(0) + '%');
  }
  function applyLook() {
    phone.dataset.theme = state.theme;
    phone.dataset.frame = state.frame;
    visual.classList.toggle('hide-wires', !state.wires);
  }

  /* ---- blocks ---- */
  function buildBlock(b) {
    const el = document.createElement('div');
    el.className = 'blk blk-' + b.type;
    el.dataset.id = b.id;
    if (b.type === 'title') el.innerHTML = '<h4 class="ed"></h4>';
    if (b.type === 'input') el.innerHTML = '<span class="ed"></span><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
    if (b.type === 'card') el.innerHTML = `<span class="ic"><svg viewBox="0 0 24 24">${ICONS[b.icon] || ICONS.doc}</svg></span><span class="ed"></span>`;
    el.insertAdjacentHTML('beforeend', '<span class="grip" title="Drag to reorder"></span><button class="del" type="button" aria-label="Remove">×</button>');
    const ed = $('.ed', el);
    ed.textContent = b.text;
    ed.addEventListener('input', () => {
      b.text = ed.innerText.replace(/\n+$/, '');
      save();
      const ta = $(`#st-rows [data-id="${b.id}"] [data-f="text"]`);
      if (ta && document.activeElement !== ta) ta.value = b.text;
    });
    ed.addEventListener('keydown', e => { if (e.key === 'Enter' && b.type !== 'title') { e.preventDefault(); ed.blur(); } });
    ed.addEventListener('paste', e => {
      e.preventDefault();
      document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain'));
    });
    $('.del', el).addEventListener('click', () => removeBlock(b.id));
    $('.grip', el).addEventListener('pointerdown', e => startDrag(e, el));
    return el;
  }
  function renderBody() {
    body.innerHTML = '';
    state.blocks.forEach(b => body.appendChild(buildBlock(b)));
    setEditable(editing);
  }
  function setEditable(on) {
    $$('.ed', body).forEach(n => {
      if (!on) { n.removeAttribute('contenteditable'); return; }
      n.contentEditable = 'plaintext-only';
      if (n.contentEditable !== 'plaintext-only') n.contentEditable = 'true';
    });
  }
  function removeBlock(id) {
    state.blocks = state.blocks.filter(b => b.id !== id);
    renderBody(); renderRows(); save();
  }
  function addBlock(type, icon) {
    if (state.blocks.length >= 7) return;
    const b = type === 'card' ? { id: uid(), type, icon, text: 'New action' }
      : type === 'input' ? { id: uid(), type, text: 'Ask anything' }
      : { id: uid(), type, text: 'New headline.' };
    state.blocks.push(b);
    renderBody(); renderRows(); save();
    body.scrollTo({ top: body.scrollHeight, behavior: 'smooth' });
  }
  function moveBlock(id, dir) {
    const i = state.blocks.findIndex(b => b.id === id), j = i + dir;
    if (i < 0 || j < 0 || j >= state.blocks.length) return;
    [state.blocks[i], state.blocks[j]] = [state.blocks[j], state.blocks[i]];
    renderBody(); renderRows(); save();
  }

  /* ---- drag to reorder on the phone ---- */
  function startDrag(e, el) {
    if (!editing) return;
    e.preventDefault();
    const grip = e.currentTarget;
    grip.setPointerCapture(e.pointerId);
    const rect = el.getBoundingClientRect();
    const grab = e.clientY - rect.top;
    el.classList.add('dragging');
    body.classList.add('sorting');
    const move = ev => {
      el.style.transform = 'none';
      const visTop = ev.clientY - grab;
      const center = visTop + rect.height / 2;
      const sibs = [...body.children].filter(n => n !== el);
      let idx = 0;
      sibs.forEach(s => { const r = s.getBoundingClientRect(); if (r.top + r.height / 2 < center) idx++; });
      if (idx !== [...body.children].indexOf(el)) body.insertBefore(el, sibs[idx] || null);
      const nat = el.getBoundingClientRect().top;
      el.style.transform = `translateY(${visTop - nat}px) scale(1.02)`;
    };
    const up = () => {
      grip.removeEventListener('pointermove', move);
      grip.removeEventListener('pointerup', up);
      grip.removeEventListener('pointercancel', up);
      el.classList.remove('dragging');
      body.classList.remove('sorting');
      el.style.transform = '';
      const ids = [...body.children].map(n => n.dataset.id);
      state.blocks.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
      renderRows(); save();
    };
    grip.addEventListener('pointermove', move);
    grip.addEventListener('pointerup', up);
    grip.addEventListener('pointercancel', up);
  }

  /* ---- orbit: drag the phone body to rotate it, double-click to reset ---- */
  let orbit = null;
  phone.addEventListener('pointerdown', e => {
    if (editing || e.target.closest('button,.grip')) return;
    orbit = { x: e.clientX, y: e.clientY, ry: state.pose.ry, rx: state.pose.rx, id: e.pointerId };
    phone.setPointerCapture(e.pointerId);
    phone.classList.add('grabbing');
  });
  phone.addEventListener('pointermove', e => {
    if (!orbit) return;
    state.pose.ry = clamp(orbit.ry + (e.clientX - orbit.x) * 0.45, -75, 75);
    state.pose.rx = clamp(orbit.rx - (e.clientY - orbit.y) * 0.35, -40, 40);
    state.preset = '';
    applyPose(); syncPoseUI();
  });
  const endOrbit = () => { if (!orbit) return; orbit = null; phone.classList.remove('grabbing'); save(); };
  phone.addEventListener('pointerup', endOrbit);
  phone.addEventListener('pointercancel', endOrbit);
  phone.addEventListener('dblclick', () => { if (!editing) setPreset('showcase'); });

  /* ---- cursor parallax ---- */
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  visual.addEventListener('pointermove', e => {
    if (!state.parallax || editing || orbit || reduce || e.pointerType === 'touch') return;
    const r = visual.getBoundingClientRect();
    const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
    offset.ry = nx * 9; offset.rx = -ny * 7;
    phone.classList.add('live');
    applyPose();
  });
  visual.addEventListener('pointerleave', () => {
    offset.rx = offset.ry = 0;
    phone.classList.remove('live');
    applyPose();
  });

  const clock = $('#clock');
  if (clock.hasAttribute('data-live')) {
    const tick = () => clock.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false });
    tick(); setInterval(tick, 30000);
  }

  /* ======================================================================
     PART 3 — Phone studio panel
     ====================================================================== */
  const SLIDERS = [
    ['rx', 'Tilt X', -40, 40, 1, '°'],
    ['ry', 'Turn Y', -75, 75, 1, '°'],
    ['rz', 'Roll', -30, 30, 1, '°'],
    ['ps', 'Scale', 0.7, 1.3, 0.01, '×'],
    ['depth', 'Thickness', 0, 4, 0.1, ''],
    ['tx', 'Move X', -14, 14, 0.5, ''],
    ['ty', 'Move Y', -14, 14, 0.5, '']
  ];
  const panel = document.createElement('aside');
  panel.className = 'studio';
  panel.id = 'studio';
  panel.setAttribute('aria-label', 'Phone studio');
  panel.innerHTML = `
    <div class="st-head">
      <div><b>Phone studio</b><small>Pose, content and look of the mobile preview</small></div>
      <button class="st-x" type="button" aria-label="Close panel">×</button>
    </div>
    <div class="st-scroll">
      <section class="st-sec">
        <h6>Pose</h6>
        <div class="seg" id="st-presets">
          <button type="button" data-p="showcase">Showcase</button>
          <button type="button" data-p="flat">Flat</button>
          <button type="button" data-p="float">Float</button>
          <button type="button" data-p="profile">Profile</button>
        </div>
        ${SLIDERS.map(([k, l, a, b, s, u]) => `
          <div class="rng"><label for="st-${k}">${l}</label>
            <input id="st-${k}" type="range" data-k="${k}" min="${a}" max="${b}" step="${s}">
            <output data-o="${k}" data-u="${u}"></output></div>`).join('')}
        <div class="tgl"><span>Follow the cursor</span><button type="button" data-t="parallax" aria-pressed="true" aria-label="Follow the cursor"></button></div>
        <div class="tgl"><span>Show connector lines</span><button type="button" data-t="wires" aria-pressed="true" aria-label="Show connector lines"></button></div>
        <p class="hint">Tip: drag the phone to rotate it, double-click to reset.</p>
      </section>
      <section class="st-sec">
        <h6>Content</h6>
        <div class="tgl"><span>Edit on the phone</span><button type="button" data-t="edit" aria-pressed="false" aria-label="Edit on the phone"></button></div>
        <p class="hint">While editing, the phone straightens. Drag the dotted handle to move an element, click text to rewrite it, use × to remove.</p>
        <div class="rows" id="st-rows"></div>
        <div class="add">
          <select id="st-add-type" aria-label="Element type">
            <option value="card">Card</option><option value="title">Headline</option><option value="input">Search field</option>
          </select>
          <button class="btn-s" type="button" id="st-add">Add</button>
        </div>
      </section>
      <section class="st-sec">
        <h6>Look</h6>
        <div class="seg" id="st-theme">
          <button type="button" data-v="light">Light screen</button>
          <button type="button" data-v="dark">Dark screen</button>
        </div>
        <div class="seg" id="st-frame">
          <button type="button" data-v="titanium">Titanium</button>
          <button type="button" data-v="graphite">Graphite</button>
          <button type="button" data-v="sand">Sand</button>
          <button type="button" data-v="black">Black</button>
        </div>
      </section>
    </div>
    <div class="st-foot">
      <button class="btn-s ghost" type="button" id="st-reset">Reset all</button>
      <button class="btn-s" type="button" id="st-copy">Copy settings</button>
    </div>`;
  document.body.appendChild(panel);

  const toggle = $('#studioToggle');
  function openPanel(open) {
    panel.classList.toggle('open', open);
    document.body.classList.toggle('studio-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) $('.st-x', panel).focus({ preventScroll: true });
    else { if (editing) setEditing(false); toggle.focus({ preventScroll: true }); }
  }
  toggle.addEventListener('click', () => openPanel(true));
  $('.st-x', panel).addEventListener('click', () => openPanel(false));
  addEventListener('keydown', e => { if (e.key === 'Escape' && panel.classList.contains('open')) openPanel(false); });

  /* pose controls */
  function syncPoseUI() {
    SLIDERS.forEach(([k,, , , , u]) => {
      const inp = $(`[data-k="${k}"]`, panel), out = $(`[data-o="${k}"]`, panel);
      inp.value = state.pose[k];
      const v = +state.pose[k];
      out.textContent = (k === 'ps' ? v.toFixed(2) : Number.isInteger(v) ? v : v.toFixed(1)) + u;
    });
    $$('#st-presets button', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === state.preset)));
  }
  function setPreset(name) {
    state.pose = { ...PRESETS[name] };
    state.preset = name;
    applyPose(); syncPoseUI(); save();
  }
  $('#st-presets', panel).addEventListener('click', e => { const b = e.target.closest('button'); if (b) setPreset(b.dataset.p); });
  panel.addEventListener('input', e => {
    const k = e.target.dataset.k;
    if (!k) return;
    state.pose[k] = parseFloat(e.target.value);
    state.preset = '';
    applyPose(); syncPoseUI(); save();
  });

  /* toggles */
  function setToggle(name, on) {
    const b = $(`[data-t="${name}"]`, panel);
    if (b) b.setAttribute('aria-pressed', String(on));
  }
  function setEditing(on) {
    editing = on;
    phone.classList.toggle('editing', on);
    setEditable(on);
    setToggle('edit', on);
    offset.rx = offset.ry = 0;
    applyPose();
  }
  panel.addEventListener('click', e => {
    const t = e.target.closest('[data-t]');
    if (!t) return;
    const name = t.dataset.t;
    if (name === 'edit') { setEditing(!editing); return; }
    state[name] = !state[name];
    setToggle(name, state[name]);
    if (name === 'wires') applyLook();
    if (name === 'parallax') { offset.rx = offset.ry = 0; applyPose(); }
    save();
  });

  /* look */
  function syncLookUI() {
    $$('#st-theme button', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === state.theme)));
    $$('#st-frame button', panel).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === state.frame)));
    setToggle('parallax', state.parallax);
    setToggle('wires', state.wires);
  }
  $('#st-theme', panel).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.theme = b.dataset.v; applyLook(); syncLookUI(); save(); });
  $('#st-frame', panel).addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; state.frame = b.dataset.v; applyLook(); syncLookUI(); save(); });

  /* content rows */
  const TYPE_LABEL = { title: 'Headline', input: 'Search field', card: 'Card' };
  function renderRows() {
    const wrap = $('#st-rows', panel);
    wrap.innerHTML = '';
    state.blocks.forEach((b, i) => {
      const row = document.createElement('div');
      row.className = 'row';
      row.dataset.id = b.id;
      row.innerHTML = `
        <div class="tag"><span>${TYPE_LABEL[b.type]}</span>
          <div><button type="button" data-a="up" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>↑</button>
          <button type="button" data-a="down" aria-label="Move down" ${i === state.blocks.length - 1 ? 'disabled' : ''}>↓</button>
          <button type="button" data-a="del" aria-label="Remove">×</button></div></div>
        ${b.type === 'card' ? `<select data-f="icon" aria-label="Icon">${Object.keys(ICONS).map(k => `<option value="${k}" ${k === b.icon ? 'selected' : ''}>${k}</option>`).join('')}</select>` : ''}
        ${b.type === 'input' ? '<input type="text" data-f="text" aria-label="Text">' : '<textarea rows="2" data-f="text" aria-label="Text"></textarea>'}`;
      $('[data-f="text"]', row).value = b.text;
      wrap.appendChild(row);
    });
    $('#st-add', panel).disabled = state.blocks.length >= 7;
  }
  $('#st-rows', panel).addEventListener('input', e => {
    const f = e.target.dataset.f, row = e.target.closest('.row');
    if (!f || !row) return;
    const b = state.blocks.find(x => x.id === row.dataset.id);
    if (!b) return;
    b[f] = e.target.value;
    const el = $(`.blk[data-id="${b.id}"]`, body);
    if (f === 'text') $('.ed', el).textContent = b.text;
    if (f === 'icon') $('.ic svg', el).innerHTML = ICONS[b.icon];
    save();
  });
  $('#st-rows', panel).addEventListener('click', e => {
    const a = e.target.closest('[data-a]');
    if (!a) return;
    const id = a.closest('.row').dataset.id;
    if (a.dataset.a === 'del') removeBlock(id);
    else moveBlock(id, a.dataset.a === 'up' ? -1 : 1);
  });
  $('#st-add', panel).addEventListener('click', () => addBlock($('#st-add-type', panel).value, 'bolt'));

  /* footer */
  $('#st-reset', panel).addEventListener('click', () => {
    state = defaults();
    setEditing(false);
    renderBody(); renderRows(); applyLook(); applyPose(); syncPoseUI(); syncLookUI(); save();
  });
  $('#st-copy', panel).addEventListener('click', async e => {
    const btn = e.currentTarget, txt = JSON.stringify(state, null, 2);
    try { await navigator.clipboard.writeText(txt); }
    catch (_) {
      const ta = Object.assign(document.createElement('textarea'), { value: txt });
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    const old = btn.textContent; btn.textContent = 'Copied';
    setTimeout(() => btn.textContent = old, 1400);
  });

  /* init */
  renderBody(); renderRows(); applyLook(); applyPose(); syncPoseUI(); syncLookUI();
})();
