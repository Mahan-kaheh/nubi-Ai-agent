const $ = (selector, parent = document) => parent.querySelector(selector);
const $$ = (selector, parent = document) => [...parent.querySelectorAll(selector)];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (from, to, amount) => from + (to - from) * amount;
const segment = (value, start, end) => clamp((value - start) / (end - start), 0, 1);
const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrowScreen = matchMedia('(max-width:1200px)');
const hasObserver = 'IntersectionObserver' in window;

document.documentElement.classList.add('js');

let language = 'en';
const languageListeners = [];

const isRtl = () => language === 'fa';
const direction = () => (isRtl() ? -1 : 1);
const locale = () => (isRtl() ? 'fa-IR' : 'en-US');
const formatNumber = number => new Intl.NumberFormat(locale(), { useGrouping: false }).format(number);
const formatTime = date => date.toLocaleTimeString(locale(), { hour: 'numeric', minute: '2-digit' });
const onLanguageChange = listener => languageListeners.push(listener);

function t(path, values) {
  const text = path.split('.').reduce((node, key) => node && node[key], translations[language]);
  if (!values || typeof text !== 'string') return text;
  return text.replace(/\{(\w+)\}/g, (match, name) => values[name]);
}

function getSavedLanguage() {
  try {
    const saved = localStorage.getItem('nmp-language');
    if (translations[saved]) return saved;
  } catch (error) {}
  return (navigator.language || '').startsWith('fa') ? 'fa' : 'en';
}

function setLanguage(next) {
  language = next;
  const root = document.documentElement;
  root.lang = next;
  root.dir = isRtl() ? 'rtl' : 'ltr';

  document.title = t('meta.title');
  $('meta[name="description"]').content = t('meta.description');
  $$('[data-i18n]').forEach(el => { el.innerHTML = t(el.dataset.i18n); });
  $$('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  $$('[data-i18n-label]').forEach(el => el.setAttribute('aria-label', t(el.dataset.i18nLabel)));

  const switcher = $('#langBtn');
  switcher.innerHTML = '<span class="lang-txt"></span>';
  $('.lang-txt', switcher).textContent = t('language.switchTo');
  if (switcher.dataset.ready) {
    switcher.classList.remove('flip');
    void switcher.offsetWidth;
    switcher.classList.add('flip');
  }
  switcher.dataset.ready = '1';
  switcher.lang = isRtl() ? 'en' : 'fa';
  switcher.setAttribute('aria-label', t('language.switchLabel'));

  try {
    localStorage.setItem('nmp-language', next);
  } catch (error) {}

  languageListeners.forEach(listener => listener());
}

function initLanguageSwitch() {
  let busy = false;
  $('#langBtn').addEventListener('click', () => {
    if (busy) return;
    const next = isRtl() ? 'en' : 'fa';
    if (reducedMotion) { setLanguage(next); return; }
    busy = true;
    const root = document.documentElement;
    root.classList.add('lang-out');
    setTimeout(() => {
      setLanguage(next);
      root.classList.remove('lang-out');
      root.classList.add('lang-in');
      setTimeout(() => { root.classList.remove('lang-in'); busy = false; }, 460);
    }, 200);
  });
}

const flow = $('#flow');
const promptForm = $('#promptForm');
const promptInput = $('#promptInput');
const taskStates = ['pending', 'progress', 'done'];
let ideaIndex = 0;

function showGreeting() {
  const hour = new Date().getHours();
  const period = hour < 5 ? 'evening' : hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
  $('#greeting').textContent = t('window.greeting.' + period) + '.';
}

function stateLabel(item) {
  const state = item.dataset.state;
  if (state !== 'done') return t('window.states.' + state);
  return t('window.states.done') + ' · ' + formatTime(new Date(Number(item.dataset.doneAt)));
}

function setState(item, state) {
  item.classList.remove(...taskStates);
  item.classList.add(state);
  item.dataset.state = state;
  if (state === 'done') item.dataset.doneAt = Date.now();
  $('small', item).textContent = stateLabel(item);
}

function nextState(item) {
  const next = taskStates[(taskStates.indexOf(item.dataset.state) + 1) % taskStates.length];
  setState(item, next);
}

function addTask(text) {
  const item = document.createElement('li');
  item.className = 'item pending fresh';
  item.dataset.state = 'pending';
  item.innerHTML = `
    <span class="node"></span>
    <span class="chev"></span>
    <div class="txt"><b></b><small></small></div>
    <span class="status"></span>`;
  $('b', item).textContent = text.charAt(0).toUpperCase() + text.slice(1);
  $('small', item).textContent = stateLabel(item);
  item.addEventListener('click', () => nextState(item));
  flow.appendChild(item);

  const items = $$('.item', flow);
  if (items.length > 5) items[0].remove();
}

function initWindow() {
  $$('#sideNav li').forEach(li => li.addEventListener('click', () => {
    $$('#sideNav li').forEach(other => other.classList.remove('active'));
    li.classList.add('active');
  }));

  const firstDone = $('.item.done', flow);
  firstDone.dataset.doneAt = new Date().setHours(9, 24, 0, 0);
  $$('.item', flow).forEach(item => item.addEventListener('click', () => nextState(item)));

  promptForm.addEventListener('submit', event => {
    event.preventDefault();
    const text = promptInput.value.trim();
    if (!text) {
      promptInput.focus();
      return;
    }
    addTask(text);
    promptInput.value = '';
  });

  setInterval(() => {
    if (document.activeElement === promptInput || promptInput.value) return;
    const ideas = t('window.ideas');
    ideaIndex = (ideaIndex + 1) % ideas.length;
    promptInput.placeholder = ideas[ideaIndex];
  }, 3600);

  onLanguageChange(() => {
    ideaIndex = 0;
    showGreeting();
    $$('.item', flow).forEach(item => { $('small', item).textContent = stateLabel(item); });
  });
}

const story = $('#product');
const pin = $('.pin', story);
const nav = $('.nav');
const heroVisual = $('.hero-visual');
const aboutCopy = $('#about');
const phone = $('#phone');
const phoneShadow = $('.phone-shadow');
const scrollHint = $('#scrollHint');

const startPose = { rx: 5, ry: -16, rz: 2, scale: 1, x: 0, y: 0 };
const aboutPose = { rx: 2, ry: -9, rz: 0, scale: 1.18, x: -18, y: 0 };

const progress = { intro: 0, about: 0, chips: 0 };
const tilt = { x: 0, y: 0 };
const mouse = { x: 0, y: 0 };
let frameId = 0;

const counters = $$('[data-n]').map(el => ({
  el,
  target: Number(el.dataset.n),
  suffix: el.dataset.s || '',
  delay: Number(el.dataset.d || 0)
}));

function counterText(counter, amount) {
  const suffix = isRtl() && counter.suffix === '%' ? '٪' : counter.suffix;
  return formatNumber(Math.round(counter.target * amount)) + suffix;
}

function scrollTargets() {
  if (narrowScreen.matches) {
    const viewport = innerHeight;
    const visual = heroVisual.getBoundingClientRect();
    const about = aboutCopy.getBoundingClientRect();
    const intro = ease(clamp((viewport * 0.72 - (visual.top + visual.height / 2)) / (viewport * 0.38), 0, 1));
    return {
      intro,
      about: ease(clamp((viewport * 0.92 - about.top) / (viewport * 0.5), 0, 1)),
      chips: intro
    };
  }

  const distance = Math.max(1, story.offsetHeight - pin.offsetHeight);
  const scrolled = clamp((nav.offsetHeight - story.getBoundingClientRect().top) / distance, 0, 1);
  return {
    intro: ease(segment(scrolled, 0.04, 0.42)),
    about: ease(segment(scrolled, 0.36, 0.74)),
    chips: ease(segment(scrolled, 0.5, 0.92))
  };
}

function renderStory() {
  story.style.setProperty('--t1', progress.intro.toFixed(4));
  story.style.setProperty('--t2', progress.about.toFixed(4));
  story.style.setProperty('--t3', progress.chips.toFixed(4));
  story.classList.toggle('on-about', progress.intro > 0.55);

  const dir = direction();
  const amount = progress.intro;
  const rx = lerp(startPose.rx, aboutPose.rx, amount) + tilt.y;
  const ry = lerp(startPose.ry, aboutPose.ry, amount) * dir + tilt.x;
  const style = phone.style;
  style.setProperty('--rx', rx.toFixed(2) + 'deg');
  style.setProperty('--ry', ry.toFixed(2) + 'deg');
  style.setProperty('--rz', (lerp(startPose.rz, aboutPose.rz, amount) * dir).toFixed(2) + 'deg');
  style.setProperty('--ps', lerp(startPose.scale, aboutPose.scale, amount).toFixed(4));
  style.setProperty('--tx', (lerp(startPose.x, aboutPose.x, amount) * dir).toFixed(3) + 'em');
  style.setProperty('--ty', lerp(startPose.y, aboutPose.y, amount).toFixed(3) + 'em');
  style.setProperty('--gx', clamp(50 - ry * dir * 2.4, -20, 120).toFixed(0) + '%');
  phoneShadow.style.transform =
    `translate(${(12 * dir - ry * 0.45).toFixed(1)}%, ${(9 + rx * 0.5).toFixed(1)}%) scale(.94)`;

  counters.forEach(counter => {
    const amountDone = clamp((progress.about - counter.delay) * 2.6, 0, 1);
    const text = counterText(counter, amountDone);
    if (counter.el.textContent !== text) counter.el.textContent = text;
  });

  if (scrollHint) scrollHint.style.opacity = String(1 - clamp(progress.intro * 8, 0, 1));
}

function stepStory() {
  frameId = 0;
  const speed = reducedMotion ? 1 : 0.11;
  const targets = scrollTargets();
  let moving = false;

  for (const key of ['intro', 'about', 'chips']) {
    const distance = targets[key] - progress[key];
    if (Math.abs(distance) > 0.0008) {
      progress[key] += distance * speed;
      moving = true;
    } else {
      progress[key] = targets[key];
    }
  }

  const calm = 1 - progress.intro * 0.5;
  const dx = mouse.x * calm - tilt.x;
  const dy = mouse.y * calm - tilt.y;
  if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) {
    tilt.x += dx * 0.12;
    tilt.y += dy * 0.12;
    moving = true;
  }

  renderStory();
  if (moving) frameId = requestAnimationFrame(stepStory);
}

function requestRender() {
  if (!frameId) frameId = requestAnimationFrame(stepStory);
}

function initStory() {
  addEventListener('scroll', requestRender, { passive: true });
  addEventListener('resize', requestRender);
  addEventListener('load', requestRender);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(requestRender);

  phone.style.setProperty('--thick', (3 * 0.1065).toFixed(3) + 'em');

  heroVisual.addEventListener('pointermove', event => {
    if (reducedMotion || event.pointerType === 'touch' || narrowScreen.matches) return;
    const box = heroVisual.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width - 0.5) * 9;
    mouse.y = -((event.clientY - box.top) / box.height - 0.5) * 7;
    requestRender();
  });
  heroVisual.addEventListener('pointerleave', () => {
    mouse.x = 0;
    mouse.y = 0;
    requestRender();
  });

  $$('a[href="#about"]').forEach(link => link.addEventListener('click', event => {
    if (narrowScreen.matches) return;
    event.preventDefault();
    const distance = story.offsetHeight - pin.offsetHeight;
    const top = story.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top - nav.offsetHeight + distance * 0.97, behavior: reducedMotion ? 'auto' : 'smooth' });
  }));

  onLanguageChange(requestRender);
  requestRender();
}

function initReveal() {
  const elements = $$('.reveal, #platList');
  if (!hasObserver) {
    elements.forEach(el => el.classList.add('in'));
    return;
  }

  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add('in');
    observer.unobserve(entry.target);
  }), { threshold: 0.15, rootMargin: '0px 0px -6% 0px' });
  elements.forEach(el => observer.observe(el));
}

function initArchitecture() {
  const steps = $$('#archSteps .step');
  const playButton = $('#playFlow');
  let currentStep = -1;
  let playing = false;
  let replayable = false;
  let timer = 0;

  const paintSteps = () => steps.forEach((step, index) => {
    step.classList.toggle('active', index === currentStep);
    step.classList.toggle('done', index < currentStep);
  });
  const paintButton = () => { playButton.textContent = t(replayable ? 'architecture.replay' : 'architecture.play'); };

  if (hasObserver) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (playing) return;
      const index = steps.indexOf(entry.target);
      if (entry.isIntersecting) currentStep = index;
      else if (entry.boundingClientRect.top > 0 && currentStep === index) currentStep = index - 1;
      paintSteps();
    }), { rootMargin: '-38% 0px -46% 0px' });
    steps.forEach(step => observer.observe(step));
  }

  playButton.addEventListener('click', () => {
    clearInterval(timer);
    playing = true;
    currentStep = -1;
    paintSteps();
    steps[0].scrollIntoView({ behavior: 'smooth', block: 'center' });

    let index = 0;
    setTimeout(() => {
      currentStep = 0;
      paintSteps();
      timer = setInterval(() => {
        index++;
        if (index >= steps.length) {
          clearInterval(timer);
          playing = false;
          replayable = true;
          paintButton();
          return;
        }
        currentStep = index;
        paintSteps();
      }, 1300);
    }, 500);
  });

  onLanguageChange(paintButton);
}

const VERSION = '1.0.0';

const platformOrder = ['windows', 'android', 'mac', 'linux', 'ios'];
const platformNames = { windows: 'Windows', android: 'Android', mac: 'macOS', linux: 'Linux', ios: 'iOS' };

const platformIcons = {
  windows: '<path d="M3 5.5l7.5-1v7H3zM12 4.3l9-1.3v8.5h-9zM3 12.5h7.5v7L3 18.5zM12 12.5h9V21l-9-1.2z"/>',
  android: '<path d="M5 14a7 7 0 0114 0z"/><path d="M8.2 6.2L7 4.2M15.8 6.2L17 4.2"/><path d="M5 15.5h14V19a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 015 19z"/><circle cx="9.5" cy="11" r=".5"/><circle cx="14.5" cy="11" r=".5"/>',
  mac: '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 19h19l-1.5-4H4z"/>',
  linux: '<rect x="3" y="4.5" width="18" height="15" rx="2"/><path d="M7 10l3 2.5L7 15M12.5 15H17"/>',
  ios: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>'
};

const platforms = {
  windows: {
    defaultVariant: 'x64',
    variants: {
      x64: { file: 'win-x64.exe', ext: '.exe', size: 86 },
      arm64: { file: 'win-arm64.exe', ext: '.exe', size: 82 }
    }
  },
  android: {
    defaultVariant: 'arm64',
    variants: {
      arm64: { file: 'android-arm64.apk', ext: '.apk', size: 52 },
      armv7: { file: 'android-armv7.apk', ext: '.apk', size: 47 }
    }
  },
  mac: {
    defaultVariant: 'arm64',
    variants: {
      arm64: { file: 'mac-arm64.dmg', ext: '.dmg', size: 92 },
      x64: { file: 'mac-x64.dmg', ext: '.dmg', size: 98 }
    }
  },
  linux: {
    defaultVariant: 'x64',
    variants: {
      x64: { file: 'linux-x86_64.AppImage', ext: '.AppImage', size: 104 },
      arm64: { file: 'linux-arm64.AppImage', ext: '.AppImage', size: 101 }
    }
  },
  ios: {
    soon: true,
    defaultVariant: 'soon',
    variants: { soon: { file: '', ext: '', size: 0 } }
  }
};

const fileUrl = variant => `downloads/NMP-${VERSION}-${variant.file}`;

async function detectDevice() {
  const agent = navigator.userAgent || '';
  const data = navigator.userAgentData;
  const platform = (data && data.platform) || navigator.platform || '';
  let os = 'unknown';
  let detail = '';

  if (/android/i.test(agent)) {
    os = 'android';
    const match = agent.match(/Android\s([\d.]+)/);
    detail = match ? 'Android ' + parseInt(match[1], 10) : 'Android';
  } else if (/iPhone|iPad|iPod/i.test(agent) || (/Mac/i.test(platform) && navigator.maxTouchPoints > 1)) {
    os = 'ios';
    detail = 'iOS';
  } else if (/Win/i.test(platform) || /Windows/i.test(agent)) {
    os = 'windows';
    detail = 'Windows';
  } else if (/Mac/i.test(platform) || /Mac OS X/i.test(agent)) {
    os = 'mac';
    detail = 'macOS';
  } else if (/Linux|X11/i.test(agent) && !/CrOS/i.test(agent)) {
    os = 'linux';
    detail = 'Linux';
  }

  let details = {};
  if (data && data.getHighEntropyValues) {
    try {
      details = await data.getHighEntropyValues(['architecture', 'bitness', 'platformVersion']);
    } catch (error) {}
  }
  const cpu = (details.architecture || '').toLowerCase();
  const bits = details.bitness || '';
  let arch = '';

  if (os === 'windows') {
    const major = parseInt((details.platformVersion || '0').split('.')[0], 10);
    if (major) detail = major >= 13 ? 'Windows 11' : 'Windows 10';
    arch = cpu === 'arm' || /ARM64/i.test(agent) ? 'arm64' : 'x64';
  } else if (os === 'android') {
    arch = cpu === 'arm' && bits === '32' ? 'armv7' : 'arm64';
  } else if (os === 'mac') {
    arch = cpu === 'x86' ? 'x64' : 'arm64';
  } else if (os === 'linux') {
    arch = cpu === 'arm' ? 'arm64' : 'x64';
  }

  return { os, arch, detail };
}

function initDownload() {
  const panel = $('#getMain');
  const body = $('#gmBody');
  const list = $('#platList');
  const ui = {
    chip: $('#detectText'),
    icon: $('#gmIcon'),
    title: $('#gmTitle'),
    sub: $('#gmSub'),
    meta: $('#gmMeta'),
    button: $('#dlBtn'),
    label: $('#dlLabel'),
    note: $('#gmNote'),
    alts: $('#gmAlts')
  };

  let device = null;
  let detectStatus = 'scanning';
  let selection = { os: 'windows', variant: 'x64' };
  let resetTimer = 0;
  let progressFrame = 0;

  list.innerHTML = platformOrder.map((os, index) => `
    <button type="button" class="plat${platforms[os].soon ? ' soon' : ''}" data-os="${os}" style="--i:${index}">
      <span class="pi"><svg viewBox="0 0 24 24">${platformIcons[os]}</svg></span>
      <span><b>${platformNames[os]}</b><small></small></span>
      <span class="tag"></span>
    </button>`).join('');

  const archName = key => t('download.arch.' + key) || key;
  const variantLabel = () => t(`download.platforms.${selection.os}.${selection.variant}.label`);

  function paintPlatformList() {
    $$('.plat', list).forEach(button => {
      const os = button.dataset.os;
      let text = t(`download.platforms.${os}.list`);
      if (platforms[os].soon) text += ' · ' + t('download.soon');
      $('small', button).textContent = text;
      $('.tag', button).textContent = t('download.yourDevice');
    });
  }

  function paintDetectChip() {
    if (detectStatus === 'scanning') {
      ui.chip.textContent = t('download.scanning');
    } else if (detectStatus === 'unknown') {
      ui.chip.textContent = t('download.unknown');
    } else if (device.os === 'ios') {
      ui.chip.textContent = `${t('download.detected')}: ${t('download.detectedIos')}`;
    } else {
      const arch = device.arch ? ' · ' + archName(device.arch) : '';
      ui.chip.textContent = `${t('download.detected')}: ${device.detail}${arch}`;
    }
  }

  function show(os, variantKey, instant) {
    const platform = platforms[os];
    const variantName = platform.variants[variantKey] ? variantKey : platform.defaultVariant;
    const variant = platform.variants[variantName];
    const texts = `download.platforms.${os}`;
    selection = { os, variant: variantName };

    $$('.plat', list).forEach(button => button.classList.toggle('sel', button.dataset.os === os));
    ui.icon.innerHTML = platformIcons[os];
    ui.title.textContent = os === 'ios' ? t('download.titleIos') : t('download.titleFor', { name: platformNames[os] });
    ui.sub.textContent = t(`${texts}.${variantName}.sub`);

    const size = variant.size ? `${formatNumber(variant.size)} ${t('download.megabytes')}` : '';
    ui.meta.innerHTML = [variant.ext, 'v' + VERSION, size, t(`${texts}.req`)]
      .filter(Boolean)
      .map(text => `<li dir="auto">${text}</li>`)
      .join('');

    ui.label.textContent = variantLabel();
    ui.button.setAttribute('aria-disabled', String(Boolean(platform.soon)));
    if (platform.soon) {
      ui.button.removeAttribute('href');
      ui.button.removeAttribute('download');
    } else {
      ui.button.href = fileUrl(variant);
      ui.button.setAttribute('download', '');
    }
    ui.note.textContent = t(`${texts}.note`);

    const others = platform.soon ? [] : Object.keys(platform.variants).filter(key => key !== variantName);
    ui.alts.innerHTML = others.length
      ? t('download.otherBuilds') + others.map(key => {
          const other = platform.variants[key];
          return `<a href="${fileUrl(other)}" download>${archName(key)} ${other.ext}</a>`;
        }).join('')
      : '';

    ui.button.style.setProperty('--pct', 0);
    clearTimeout(resetTimer);
    cancelAnimationFrame(progressFrame);
    if (!instant) {
      body.classList.remove('swap');
      void body.offsetWidth;
      body.classList.add('swap');
    }
  }

  list.addEventListener('click', event => {
    const button = event.target.closest('.plat');
    if (!button) return;
    const os = button.dataset.os;
    show(os, device && device.os === os ? device.arch : platforms[os].defaultVariant);
  });

  ui.button.addEventListener('click', event => {
    if (ui.button.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      return;
    }
    const start = performance.now();
    const duration = 1700;
    ui.label.textContent = t('download.preparing');

    const tick = now => {
      const done = Math.min(1, (now - start) / duration);
      ui.button.style.setProperty('--pct', (done * 100).toFixed(1));
      if (done > 0.3 && done < 1) ui.label.textContent = t('download.downloading');
      if (done < 1) {
        progressFrame = requestAnimationFrame(tick);
        return;
      }
      ui.label.textContent = t('download.done');
      resetTimer = setTimeout(() => {
        ui.label.textContent = variantLabel();
        ui.button.style.setProperty('--pct', 0);
      }, 3200);
    };
    progressFrame = requestAnimationFrame(tick);
  });

  async function detect() {
    const found = await detectDevice();
    await new Promise(resolve => setTimeout(resolve, 1100));
    panel.classList.remove('scanning');

    if (found.os === 'unknown') {
      detectStatus = 'unknown';
      paintDetectChip();
      show('windows', 'x64');
      return;
    }

    device = found;
    detectStatus = 'found';
    paintDetectChip();
    $$('.plat', list).forEach(button => button.classList.toggle('mine', button.dataset.os === found.os));
    show(found.os, found.arch || platforms[found.os].defaultVariant);
  }

  let detecting = false;
  const startDetecting = () => {
    if (detecting) return;
    detecting = true;
    detect();
  };

  paintPlatformList();
  show('windows', 'x64', true);

  if (hasObserver) {
    const observer = new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting) return;
      observer.disconnect();
      startDetecting();
    }, { threshold: 0.25 });
    observer.observe(panel);
  } else {
    startDetecting();
  }

  onLanguageChange(() => {
    paintPlatformList();
    paintDetectChip();
    show(selection.os, selection.variant, true);
  });
}

function initFooter() {
  const form = $('#nlForm');
  const email = $('#nlEmail');
  const message = $('#nlMsg');
  const row = $('.nl-row', form);
  let result = '';

  const paintMessage = () => {
    message.className = 'nl-msg ' + result;
    message.textContent = result ? t(result === 'ok' ? 'footer.emailOk' : 'footer.emailBad') : '';
  };

  form.addEventListener('submit', event => {
    event.preventDefault();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim());
    row.classList.toggle('err', !valid);
    result = valid ? 'ok' : 'bad';
    paintMessage();
    if (valid) email.value = '';
  });

  email.addEventListener('input', () => {
    row.classList.remove('err');
    result = '';
    paintMessage();
  });

  $$('.foot-col a[data-os]').forEach(link => link.addEventListener('click', event => {
    event.preventDefault();
    $('#download').scrollIntoView({ behavior: 'smooth' });
    setTimeout(() => {
      const button = $(`.plat[data-os="${link.dataset.os}"]`);
      if (button) button.click();
    }, 450);
  }));

  onLanguageChange(() => {
    $('#year').textContent = formatNumber(new Date().getFullYear());
    paintMessage();
  });
}

initLanguageSwitch();
initWindow();
initStory();
initReveal();
initArchitecture();
initDownload();
initFooter();
setLanguage(getSavedLanguage());
