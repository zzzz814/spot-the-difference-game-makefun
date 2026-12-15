/* The same discovery state drives play, paired rings, the HUD, and screenshot staging. */
(() => {
  'use strict';
  const { levels, width: W, height: H } = window.SceneArt;
  const $ = id => document.getElementById(id);
  const canvases = [$('canvas-original'), $('canvas-changed')];
  const marks = [$('marks-original'), $('marks-changed')];
  const reticles = [$('reticle-original'), $('reticle-changed')];
  const state = {
    levelIndex: 0, found: new Set(), hintsLeft: 3, mistakes: 0, elapsed: 0,
    levelScore: 0, started: false, paused: false, complete: false,
    campaignComplete: false, records: [], sound: true, hint: null,
    reticle: { x: W / 2, y: H / 2, side: 0, visible: false },
  };
  let audio, previousFrame = performance.now(), displayedSecond = -1, hintTimeout;
  let pauseBeforeHelp = false;
  const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const level = () => levels[state.levelIndex];
  const totalScore = () => state.records.slice(0, state.levelIndex).reduce((sum, r) => sum + r.score, 0) + state.levelScore;
  const timeLabel = seconds => String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

  // Original soft bell tones, initialized only in a user gesture.
  function chime(kind) {
    if (!state.sound) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      const notes = kind === 'win' ? [523.25, 659.25, 783.99, 1046.5] : kind === 'find' ? [659.25, 880, 1046.5] : kind === 'hint' ? [523.25, 783.99] : [220];
      notes.forEach((frequency, i) => {
        const oscillator = audio.createOscillator(), gain = audio.createGain();
        const t = audio.currentTime + i * .09;
        oscillator.type = 'sine'; oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0, t);
        gain.gain.linearRampToValueAtTime(kind === 'miss' ? .035 : .07, t + .015);
        gain.gain.exponentialRampToValueAtTime(.0001, t + .55);
        oscillator.connect(gain); gain.connect(audio.destination);
        oscillator.start(t); oscillator.stop(t + .6);
      });
    } catch { /* Audio availability never prevents a quiet game. */ }
  }

  function message(text, announce = true) {
    $('gentle-message').innerHTML = '<span class="message-spark">✦</span> ';
    $('gentle-message').append(document.createTextNode(text));
    if (announce) $('announcer').textContent = text;
  }
  function place(element, point) {
    element.style.left = point.x / W * 100 + '%';
    element.style.top = point.y / H * 100 + '%';
  }
  function addRing(difference, hint = false) {
    marks.forEach(layer => {
      const ring = document.createElement('span');
      ring.className = hint ? 'hint-ring' : 'discovery-ring';
      if (!hint) ring.dataset.difference = difference.id;
      ring.style.width = (difference.r + 3) * 2 / W * 100 + '%';
      place(ring, difference); layer.append(ring);
    });
  }
  function clearHint() {
    clearTimeout(hintTimeout); state.hint = null;
    document.querySelectorAll('.hint-ring').forEach(ring => ring.remove());
  }
  function updateHUD() {
    $('found-count').textContent = state.found.size;
    $('total-count').textContent = level().differences.length;
    $('remaining-count').textContent = level().differences.length - state.found.size;
    $('score').textContent = totalScore().toLocaleString('en-US');
    $('timer').textContent = timeLabel(state.elapsed);
    $('hint-count').textContent = state.hintsLeft;
    $('hint-button').disabled = state.hintsLeft === 0 || state.complete || state.paused;
    $('pause-button').disabled = state.complete;
    $('pause-button').setAttribute('aria-label', state.paused ? 'Resume game' : 'Pause game');
    $('pause-button').innerHTML = icon(state.paused ? 'play' : 'pause');
    $('progress-dots').innerHTML = level().differences.map(d => '<span class="progress-dot' + (state.found.has(d.id) ? ' found' : '') + '"></span>').join('');
  }
  function updateReticle() {
    reticles.forEach((reticle, side) => {
      place(reticle, state.reticle);
      reticle.classList.toggle('visible', state.reticle.visible && !state.complete && !state.paused);
      reticle.classList.toggle('echo', side !== state.reticle.side);
    });
  }
  function renderJourney() {
    const journey = $('journey'); journey.replaceChildren();
    levels.forEach((scene, i) => {
      const card = document.createElement('div');
      card.className = 'journey-card' + (i === state.levelIndex ? ' current' : '') + (state.records[i] ? ' done' : '');
      if (i === state.levelIndex) card.setAttribute('aria-current', 'step');
      const thumb = document.createElement('canvas');
      thumb.width = W; thumb.height = H; thumb.className = 'journey-thumb'; thumb.setAttribute('aria-hidden', 'true');
      scene.draw(thumb.getContext('2d'), 0);
      const caption = document.createElement('span'); caption.className = 'journey-caption';
      caption.innerHTML = '<span class="eyebrow">POSTCARD 0' + (i + 1) + '</span><span class="journey-name">' + scene.name + '</span>';
      const status = document.createElement('span'); status.className = 'journey-status';
      status.textContent = state.records[i] ? '✓' : i === state.levelIndex ? '◉' : '○';
      status.setAttribute('aria-label', state.records[i] ? 'Completed' : i === state.levelIndex ? 'Current postcard' : 'Up next');
      card.append(thumb, caption, status); journey.append(card);
    });
  }
  function loadLevel(index, options = {}) {
    clearHint();
    state.levelIndex = index; state.found.clear(); state.hintsLeft = 3; state.mistakes = 0;
    state.elapsed = 0; state.levelScore = 0; state.started = false; state.paused = false;
    state.complete = false; state.campaignComplete = false;
    state.reticle = { x: W / 2, y: H / 2, side: 0, visible: false };
    state.records.length = index;
    $('completion').hidden = true; $('pause-curtain').hidden = true;
    $('level-name').textContent = level().name;
    $('scene-subtitle').textContent = level().subtitle;
    $('scene-location').textContent = level().location.replace(/^POSTCARD \d+ · /i, '').toUpperCase();
    $('postcard-number').textContent = 'POSTCARD 0' + (index + 1) + ' / 03';
    canvases.forEach((canvas, side) => {
      marks[side].replaceChildren();
      const context = canvas.getContext('2d'); context.clearRect(0, 0, W, H); level().draw(context, side);
    });
    renderJourney(); updateHUD(); updateReticle(); previousFrame = performance.now(); displayedSecond = -1;
    message(index === 0 ? 'Settle in. Click a difference in either picture to begin.' : 'A new little world. Eight more reasons to look closely.');
    if (options.focus) canvases[0].focus({ preventScroll: true });
  }
  function finishLevel(silent = false) {
    state.complete = true; clearHint();
    const hintsUsed = 3 - state.hintsLeft;
    const stars = state.mistakes <= 2 && hintsUsed <= 1 && state.elapsed <= 180 ? 3 : state.mistakes <= 5 && state.elapsed <= 360 ? 2 : 1;
    const bonus = Math.max(0, 300 - Math.floor(state.elapsed / 3) - state.mistakes * 20 - hintsUsed * 40);
    state.levelScore += bonus;
    state.records[state.levelIndex] = { stars, score: state.levelScore, elapsed: Math.floor(state.elapsed), mistakes: state.mistakes, hintsUsed };
    state.campaignComplete = state.levelIndex === levels.length - 1;
    const totalStars = state.records.reduce((sum, r) => sum + r.stars, 0);
    $('completion-eyebrow').textContent = state.campaignComplete ? 'YOUR POSTCARD COLLECTION IS COMPLETE' : 'POSTCARD COMPLETE';
    $('completion-title').textContent = state.campaignComplete ? 'A whole world of little wonders.' : 'A lovely eye for detail.';
    $('completion-description').textContent = state.campaignComplete ? 'All 24 differences found. ' + totalStars + ' of 9 stars collected.' : 'Eight little discoveries. A moment well spent.';
    $('completion-stars').innerHTML = Array.from({ length: 3 }, (_, i) => '<svg class="' + (i >= stars ? 'empty' : '') + '" aria-hidden="true"><use href="#i-star"/></svg>').join('');
    $('completion-stars').setAttribute('aria-label', stars + ' out of 3 stars');
    $('completion-time').textContent = timeLabel(state.elapsed) + ' · ' + state.mistakes + (state.mistakes === 1 ? ' miss' : ' misses');
    $('completion-score').textContent = totalScore().toLocaleString('en-US') + ' points';
    $('next-button').innerHTML = (state.campaignComplete ? 'Take the journey again' : 'The next quiet place') + icon(state.campaignComplete ? 'reset' : 'arrow');
    $('completion').hidden = false;
    message(state.campaignComplete ? 'Three quiet places. Twenty-four lovely discoveries. Thank you for looking closer.' : 'Every little detail, found. Your next postcard is waiting.');
    renderJourney(); updateHUD(); updateReticle();
    if (!silent) { chime('win'); $('next-button').focus({ preventScroll: true }); }
  }
  function discover(difference, silent = false) {
    if (state.found.has(difference.id) || state.complete) return false;
    state.started = true; state.found.add(difference.id); state.levelScore += 100;
    if (state.hint === difference.id) clearHint();
    addRing(difference); updateHUD();
    if (!silent) { chime('find'); message(difference.label + '. A lovely find! ' + (level().differences.length - state.found.size) + ' left to find.'); }
    if (state.found.size === level().differences.length) finishLevel(silent);
    return true;
  }
  function attempt(x, y, side) {
    if (state.paused || state.complete || $('help-dialog').open) return;
    state.started = true;
    const difference = level().differences.find(d => Math.hypot(x - d.x, y - d.y) <= d.r);
    if (difference) {
      if (!discover(difference)) message('Already found. There are more little wonders to discover.');
      return;
    }
    state.mistakes++; state.elapsed += 5; state.levelScore = Math.max(0, state.levelScore - 25);
    const marker = document.createElement('span'); marker.className = 'miss-marker'; marker.textContent = '×';
    place(marker, { x, y }); marks[side].append(marker);
    const picture = canvases[side].parentElement; picture.classList.remove('shake'); void picture.offsetWidth; picture.classList.add('shake');
    setTimeout(() => { marker.remove(); picture.classList.remove('shake'); }, 850);
    chime('miss'); updateHUD(); message('A small detour. Take another look. (+5 seconds)');
  }
  function hint() {
    if (!state.hintsLeft || state.complete || state.paused || state.hint || $('help-dialog').open) return;
    state.started = true; state.hintsLeft--; state.levelScore = Math.max(0, state.levelScore - 40);
    const difference = level().differences.find(d => !state.found.has(d.id));
    state.hint = difference.id; addRing(difference, true); chime('hint');
    // Hints also position the keyboard reticle for an equally useful non-mouse search.
    state.reticle.x = difference.x; state.reticle.y = difference.y;
    updateReticle(); updateHUD(); message('A small nudge. Follow the shimmering circle.');
    hintTimeout = setTimeout(clearHint, 3500);
  }
  function pause(force) {
    if (state.complete || $('help-dialog').open) return;
    state.paused = typeof force === 'boolean' ? force : !state.paused;
    $('pause-curtain').hidden = !state.paused;
    if (state.paused) { clearHint(); $('resume-button').focus({ preventScroll: true }); }
    else { previousFrame = performance.now(); canvases[state.reticle.side].focus({ preventScroll: true }); }
    updateHUD(); updateReticle();
  }
  canvases.forEach((canvas, side) => {
    function position(event) {
      const bounds = canvas.getBoundingClientRect();
      return { x: (event.clientX - bounds.left) / bounds.width * W, y: (event.clientY - bounds.top) / bounds.height * H };
    }
    canvas.addEventListener('pointerdown', event => {
      if (event.button !== 0) return;
      const point = position(event); state.reticle = { ...point, side, visible: event.pointerType !== 'touch' };
      canvas.focus({ preventScroll: true }); attempt(point.x, point.y, side); updateReticle();
    });
    canvas.addEventListener('pointermove', event => {
      state.reticle = { ...position(event), side, visible: event.pointerType !== 'touch' }; updateReticle();
    });
    canvas.addEventListener('pointerleave', () => { state.reticle.visible = false; updateReticle(); });
    canvas.addEventListener('focus', () => { state.reticle.side = side; state.reticle.visible = true; updateReticle(); });
    canvas.addEventListener('blur', () => { state.reticle.visible = false; updateReticle(); });
    canvas.addEventListener('keydown', event => {
      if (state.paused || state.complete) return;
      const movement = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (movement) {
        event.preventDefault(); const step = event.shiftKey ? 36 : 12;
        state.reticle.x = Math.max(2, Math.min(W - 2, state.reticle.x + movement[0] * step));
        state.reticle.y = Math.max(2, Math.min(H - 2, state.reticle.y + movement[1] * step));
        state.reticle.side = side; state.reticle.visible = true; updateReticle();
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); if (!event.repeat) attempt(state.reticle.x, state.reticle.y, side);
      }
    });
  });
  $('hint-button').addEventListener('click', hint);
  $('restart-button').addEventListener('click', () => loadLevel(state.levelIndex, { focus: true }));
  $('pause-button').addEventListener('click', () => pause());
  $('resume-button').addEventListener('click', () => pause(false));
  $('next-button').addEventListener('click', () => {
    if (state.campaignComplete) { state.records = []; loadLevel(0, { focus: true }); }
    else loadLevel(state.levelIndex + 1, { focus: true });
  });
  $('sound-button').addEventListener('click', () => {
    state.sound = !state.sound;
    $('sound-button').innerHTML = icon(state.sound ? 'sound' : 'mute');
    $('sound-button').setAttribute('aria-pressed', String(state.sound));
    $('sound-button').setAttribute('aria-label', state.sound ? 'Turn sound off' : 'Turn sound on');
    $('sound-button').title = state.sound ? 'Sound on' : 'Sound off';
    if (state.sound) chime('hint');
  });
  $('help-button').addEventListener('click', () => {
    pauseBeforeHelp = state.paused; state.paused = true; updateReticle(); updateHUD(); $('help-dialog').showModal();
  });
  $('help-close').addEventListener('click', () => $('help-dialog').close());
  $('help-done').addEventListener('click', () => $('help-dialog').close());
  $('help-dialog').addEventListener('close', () => {
    state.paused = pauseBeforeHelp; previousFrame = performance.now(); updateHUD(); updateReticle();
  });
  document.addEventListener('keydown', event => {
    if ($('help-dialog').open || event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    if (event.key.toLowerCase() === 'h') { event.preventDefault(); hint(); }
    if (event.key.toLowerCase() === 'r') { event.preventDefault(); loadLevel(state.levelIndex, { focus: true }); }
    if (event.key === 'Escape') { event.preventDefault(); pause(); }
  });
  // Time advances after the first action, only while visible and playing.
  function tick(now) {
    const delta = Math.min((now - previousFrame) / 1000, .25); previousFrame = now;
    if (state.started && !state.paused && !state.complete && !document.hidden) state.elapsed += delta;
    const second = Math.floor(state.elapsed);
    if (displayedSecond !== second) { $('timer').textContent = timeLabel(second); displayedSecond = second; }
    requestAnimationFrame(tick);
  }
  loadLevel(0);
  // Portfolio recipes use discover(), including real scoring and completion.
  const shot = new URLSearchParams(location.search).get('shot');
  if (shot === 'cover' || shot === 'play') {
    state.elapsed = shot === 'cover' ? 43 : 89;
    level().differences.slice(0, shot === 'cover' ? 3 : 5).forEach(d => discover(d, true));
    message('The loveliest things are often hiding in plain sight.', false);
  } else if (shot === 'level2') {
    state.elapsed = 97; [...level().differences].forEach(d => discover(d, true));
    loadLevel(1); state.elapsed = 32; level().differences.slice(0, 2).forEach(d => discover(d, true));
    message('Let your eyes wander. The small things will find you.', false);
  } else if (shot === 'win') {
    levels.forEach((scene, i) => {
      if (i) loadLevel(i);
      state.elapsed = 74 + i * 17; [...scene.differences].forEach(d => discover(d, true));
    });
  }
  updateHUD(); requestAnimationFrame(tick);
  // The offline verification script can inspect a snapshot of the real state.
  window.QuietHours = {
    levels,
    get state() {
      return { levelIndex: state.levelIndex, found: [...state.found], hintsLeft: state.hintsLeft,
        mistakes: state.mistakes, elapsed: state.elapsed, score: totalScore(), started: state.started,
        paused: state.paused, complete: state.complete, campaignComplete: state.campaignComplete,
        records: state.records.map(record => ({ ...record })), reticle: { ...state.reticle } };
    },
  };
})();
