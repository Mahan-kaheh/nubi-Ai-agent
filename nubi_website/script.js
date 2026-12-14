(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* Greeting follows local time */
  const greeting = $('#greeting');
  const h = new Date().getHours();
  greeting.textContent = (h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening') + '.';

  /* Sidebar: active state */
  $$('#sideNav li').forEach(li => {
    li.addEventListener('click', () => {
      $$('#sideNav li').forEach(x => x.classList.remove('active'));
      li.classList.add('active');
    });
  });

  /* Today's flow: click to advance pending → progress → done */
  const labels = {
    pending: 'Pending',
    progress: 'In progress…',
    done: () => 'Completed · ' + new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  };
  const order = ['pending', 'progress', 'done'];
  function setState(item, state) {
    item.classList.remove('pending', 'progress', 'done');
    item.classList.add(state);
    item.dataset.state = state;
    const l = labels[state];
    $('small', item).textContent = typeof l === 'function' ? l() : l;
  }
  function bindItem(item) {
    item.addEventListener('click', () => {
      const next = order[(order.indexOf(item.dataset.state) + 1) % order.length];
      setState(item, next);
    });
  }
  $$('#flow .item').forEach(bindItem);

  /* Prompt: add a task to the flow */
  const form = $('#promptForm');
  const input = $('#promptInput');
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
    // keep the window tidy: cap at 5 entries
    const items = $$('#flow .item');
    if (items.length > 5) items[0].remove();
  });

  /* Rotating placeholder (pauses on focus) */
  const ideas = ['What do you want to do?', 'Summarize my meeting notes', 'Rename files in Downloads', 'Draft a reply to Sam'];
  let i = 0;
  setInterval(() => {
    if (document.activeElement === input || input.value) return;
    i = (i + 1) % ideas.length;
    input.placeholder = ideas[i];
  }, 3600);

  /* Phone clock stays 9:41 as in the design; set data-live on #clock to make it live */
  const clock = $('#clock');
  if (clock.hasAttribute('data-live')) {
    const tick = () => clock.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false });
    tick(); setInterval(tick, 30000);
  }

  /* Scroll hint hides once the user scrolls */
  const hint = $('#scrollHint');
  const onScroll = () => hint.style.opacity = window.scrollY > 40 ? '0' : '1';
  hint.style.transition = 'opacity .3s, color .2s';
  window.addEventListener('scroll', onScroll, { passive: true });
})();
