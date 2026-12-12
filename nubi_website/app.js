(() => {
  const stage = document.getElementById('stage');
  const scenes = [...document.querySelectorAll('.scene')];
  const cloud = document.getElementById('cloudStage');
  const status = document.getElementById('sceneStatus');
  const navLinks = [...document.querySelectorAll('[data-go]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0, locked = false, touchY = null, wheelSum = 0, lastWheel = 0, lastDelta = 0;
  function go(index, instant=false) {
    index = Math.max(0, Math.min(3, index));
    if (locked && !instant) return;
    if (index === current && !instant) return;
    current = index;
    document.body.dataset.scene = String(current);
    scenes.forEach((scene, i) => scene.classList.toggle('active', i === current));
    // Cloud placement is controlled by scene-specific CSS so desktop/tablet/mobile
    // layouts can each keep the cloud clear of the copy and cards.
    cloud.style.left = ''; cloud.style.top = ''; cloud.style.width = ''; cloud.style.height = '';
    status.textContent = `Scene ${current + 1} of 4`;
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.toggle('selected', Number(a.dataset.go) === current));
    if (!instant && !reduced) {
      locked = true;
      window.setTimeout(() => locked = false, 980);
    } else locked = false;
    if (current === 0) cloud.style.filter = 'saturate(1.08)';
    if (current === 1) cloud.style.filter = 'saturate(1.18)';
    if (current === 2) cloud.style.filter = 'hue-rotate(16deg)';
    if (current === 3) cloud.style.filter = 'saturate(.9)';
  }
  function step(direction) { if (!locked) go(current + direction); }
  navLinks.forEach(link => link.addEventListener('click', event => {
    event.preventDefault(); go(Number(link.dataset.go));
  }));
  document.getElementById('prev').addEventListener('click', () => step(-1));
  document.getElementById('next').addEventListener('click', () => step(1));
  stage.addEventListener('wheel', event => {
    event.preventDefault();
    if (locked) return;
    const now = performance.now(), delta = event.deltaY;
    const fresh = now - lastWheel > 160 || Math.abs(delta) > 1.6 * Math.abs(lastDelta) + 4;
    if (fresh) wheelSum = 0;
    wheelSum += delta; lastWheel = now; lastDelta = delta;
    if (Math.abs(wheelSum) > 24) { step(Math.sign(wheelSum)); wheelSum = 0; }
  }, {passive:false});
  stage.addEventListener('touchstart', event => { touchY = event.touches[0].clientY; }, {passive:true});
  stage.addEventListener('touchmove', event => event.preventDefault(), {passive:false});
  stage.addEventListener('touchend', event => {
    if (touchY === null) return;
    const delta = touchY - event.changedTouches[0].clientY;
    if (Math.abs(delta) > 40) step(Math.sign(delta));
    touchY = null;
  });
  window.addEventListener('keydown', event => {
    if (['ArrowDown','PageDown',' ','ArrowUp','PageUp','Home','End'].includes(event.key)) event.preventDefault();
    if (['ArrowDown','PageDown',' '].includes(event.key)) step(1);
    if (['ArrowUp','PageUp'].includes(event.key)) step(-1);
    if (event.key === 'Home') go(0);
    if (event.key === 'End') go(3);
  });
  window.addEventListener('resize', () => go(current, true));
  window.nubi = {go: (n, instant=false) => go(n, instant), get state(){ return current; }};
  go(0, true);
})();