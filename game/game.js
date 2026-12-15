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
    campaignComplete: false, records: [], sound: true, hint: null, hintReadyAt: 0, hinted: new Set(),
    reticle: { x: W / 2, y: H / 2, side: 0, visible: false, keyboard: false },
  };
  let audio, previousFrame = performance.now(), displayedSecond = -1, displayedHintCooldown = -1, hintTimeout;
  let pauseBeforeHelp = false;
  const icon = name => '<svg aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const level = () => levels[state.levelIndex];
  const totalScore = () => state.records.slice(0, state.levelIndex).reduce((sum, r) => sum + r.score, 0) + state.levelScore;
  const timeLabel = seconds => String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

  // Careful observation earns stars; the clock never lowers the rating.
  const currentStars = () => state.mistakes <= 2 && state.hintsLeft === 3 ? 3
    : state.mistakes <= 5 && state.hintsLeft >= 2 ? 2 : 1;
  const displayedElapsed = () => state.campaignComplete
    ? state.records.reduce((sum, record) => sum + record.elapsed, 0) : state.elapsed;
  const ratingPreview = document.createElement('span');
  ratingPreview.id = 'rating-preview'; ratingPreview.setAttribute('role', 'img');
  document.querySelector('.score-stat .stat-label').append(' · ', ratingPreview);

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

  const progressSummary = () => state.found.size + ' of ' + level().differences.length + ' found, ' + (level().differences.length - state.found.size) + ' remaining.';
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
      ring.className = hint ? 'hint-ring' : 'discovery-ring new-find';
      if (!hint) setTimeout(() => ring.classList.remove('new-find'), 800);
      if (!hint) ring.dataset.difference = difference.id;
      ring.style.width = (difference.r + 3) * 2 / W * 100 + '%';
      place(ring, difference); layer.append(ring);
    });
  }
  function showFindFeedback() {
    let feedback = $('find-feedback');
    if (!feedback) {
      feedback = document.createElement('span');
      feedback.id = 'find-feedback'; feedback.className = 'find-feedback';
      feedback.setAttribute('aria-hidden', 'true');
      document.querySelector('.found-summary').append(feedback);
    }
    feedback.textContent = '+100';
    feedback.classList.remove('show'); void feedback.offsetWidth; feedback.classList.add('show');
  }
  function clearHint() {
    clearTimeout(hintTimeout); state.hint = null;
    document.querySelectorAll('.hint-ring').forEach(ring => ring.remove());
  }
  const hintCooldown = () => Math.max(0, Math.ceil((state.hintReadyAt - performance.now()) / 1000));
  function updateHintButton() {
    const cooldown = hintCooldown();
    const button = $('hint-button');
    const wasCoolingDown = button.classList.contains('cooling-down');
    const canOfferHint = state.hintsLeft > 0 && !state.complete;
    const coolingDown = canOfferHint && cooldown > 0;
    const label = state.complete ? 'Postcard done' : !state.hintsLeft ? 'No hints left'
      : state.paused ? 'Hints paused' : coolingDown ? 'Ready in ' + cooldown + 's' : 'Hint · −40';
    button.disabled = !canOfferHint || state.paused || coolingDown;
    button.classList.toggle('cooling-down', coolingDown);
    button.querySelector('span').textContent = label;
    button.setAttribute('aria-label', label + '. ' + state.hintsLeft + ' hints remaining. Each costs 40 points.');
    button.title = 'A hint in both pictures costs 40 points; wait 3.5 seconds between hints.';
    if (wasCoolingDown && !coolingDown && canOfferHint && !state.paused) {
      $('announcer').textContent = 'Hint ready. ' + state.hintsLeft + ' hints remaining; each costs 40 points.';
    }
  }
  function updateHUD() {
    $('found-count').textContent = state.found.size;
    $('total-count').textContent = level().differences.length;
    $('remaining-count').textContent = level().differences.length - state.found.size;
    $('score').textContent = totalScore().toLocaleString('en-US');
    $('timer').textContent = timeLabel(displayedElapsed());
    document.querySelector('.timer-stat .stat-label').textContent = state.campaignComplete ? 'TOTAL QUIET TIME' : 'TAKE YOUR TIME';
    const possibleStars = state.campaignComplete ? state.records.reduce((sum, record) => sum + record.stars, 0) : currentStars();
    ratingPreview.textContent = state.campaignComplete ? possibleStars + '/9 ★' : '★'.repeat(possibleStars) + '☆'.repeat(3 - possibleStars);
    ratingPreview.setAttribute('aria-label', state.campaignComplete ? 'Collection: ' + possibleStars + ' of 9 stars.' : 'This postcard: ' + possibleStars + ' of 3 stars. Hints and misses affect stars; time does not.');
    ratingPreview.title = ratingPreview.getAttribute('aria-label');
    $('hint-count').textContent = state.hintsLeft;
    canvases.forEach(canvas => { canvas.tabIndex = state.paused || state.complete ? -1 : 0; });
    updateHintButton();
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
      reticle.classList.toggle('keyboard', state.reticle.keyboard);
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
    state.hintReadyAt = 0; state.hinted.clear();
    state.elapsed = 0; state.levelScore = 0; state.started = false; state.paused = false;
    state.complete = false; state.campaignComplete = false;
    state.reticle = { x: W / 2, y: H / 2, side: 0, visible: false, keyboard: false };
    state.records.length = index;
    $('completion').hidden = true; $('pause-curtain').hidden = true;
    $('find-feedback')?.remove();
    $('level-name').textContent = level().name;
    $('scene-subtitle').textContent = level().subtitle;
    $('scene-location').textContent = level().location.replace(/^POSTCARD \d+ · /i, '').toUpperCase();
    $('postcard-number').textContent = 'POSTCARD 0' + (index + 1) + ' / 03';
    canvases.forEach((canvas, side) => {
      marks[side].replaceChildren();
      const context = canvas.getContext('2d'); context.clearRect(0, 0, W, H); level().draw(context, side);
    });
    renderJourney(); updateHUD(); updateReticle(); previousFrame = performance.now(); displayedSecond = -1;
    message((index === 0 ? 'Settle in. Click a difference in either picture to begin. ' : 'A new little world. Eight more reasons to look closely. ') + progressSummary());
    if (options.focus) {
      // Restarting an already focused canvas does not fire another focus event.
      state.reticle.visible = true; state.reticle.keyboard = true;
      canvases[0].focus({ preventScroll: true });
      updateReticle();
    }
  }
  function finishLevel(silent = false) {
    state.complete = true; clearHint();
    const hintsUsed = 3 - state.hintsLeft;
    const stars = currentStars();
    const bonus = 200; // One clear completion reward; hint and miss fees are charged only once.
    state.levelScore += bonus;
    state.records[state.levelIndex] = { stars, score: state.levelScore, elapsed: Math.floor(state.elapsed), mistakes: state.mistakes, hintsUsed };
    state.campaignComplete = state.levelIndex === levels.length - 1;
    const totalStars = state.records.reduce((sum, r) => sum + r.stars, 0);
    const shownStars = state.campaignComplete ? totalStars : stars;
    const starSlots = state.campaignComplete ? levels.length * 3 : 3;
    const shownMistakes = state.campaignComplete ? state.records.reduce((sum, r) => sum + r.mistakes, 0) : state.mistakes;
    $('completion-eyebrow').textContent = state.campaignComplete ? 'YOUR POSTCARD COLLECTION IS COMPLETE' : 'POSTCARD COMPLETE';
    $('completion-title').textContent = state.campaignComplete ? 'A whole world of little wonders.' : 'A lovely eye for detail.';
    $('completion-description').textContent = state.campaignComplete ? 'All 24 differences found. ' + totalStars + ' of 9 stars collected.' : '+200 completion bonus. ' + hintsUsed + (hintsUsed === 1 ? ' hint used. ' : ' hints used. ') + stars + ' of 3 stars.';
    $('completion-stars').innerHTML = Array.from({ length: starSlots }, (_, i) => '<svg class="' + (i >= shownStars ? 'empty' : '') + '" aria-hidden="true"><use href="#i-star"/></svg>').join('');
    $('completion-stars').setAttribute('aria-label', shownStars + ' out of ' + starSlots + ' stars');
    $('completion-time').textContent = timeLabel(displayedElapsed()) + ' · ' + shownMistakes + (shownMistakes === 1 ? ' miss' : ' misses');
    $('completion-score').textContent = totalScore().toLocaleString('en-US') + ' points';
    $('next-button').innerHTML = (state.campaignComplete ? 'Take the journey again' : 'The next quiet place') + icon(state.campaignComplete ? 'reset' : 'arrow');
    $('completion').hidden = false;
    message((state.campaignComplete ? '24 of 24 found, 0 remaining. All three postcards complete. ' : progressSummary() + ' ') + shownStars + ' of ' + starSlots + ' stars. ' + totalScore() + ' points, including a +200 completion bonus.');
    renderJourney(); updateHUD(); updateReticle();
    if (!silent) { chime('win'); $('next-button').focus({ preventScroll: true }); }
  }
  function discover(difference, silent = false) {
    if (state.found.has(difference.id) || state.complete) return false;
    state.started = true; state.found.add(difference.id); state.levelScore += 100;
    if (state.hint === difference.id) clearHint();
    addRing(difference); updateHUD();
    if (!silent) { showFindFeedback(); chime('find'); message(difference.label + '. +100 points. ' + progressSummary()); }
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
    state.mistakes++; state.elapsed += 5; state.levelScore -= 25;
    const marker = document.createElement('span'); marker.className = 'miss-marker'; marker.textContent = '×';
    place(marker, { x, y }); marks[side].append(marker);
    const picture = canvases[side].parentElement; picture.classList.remove('shake'); void picture.offsetWidth; picture.classList.add('shake');
    setTimeout(() => { marker.remove(); picture.classList.remove('shake'); }, 850);
    chime('miss'); updateHUD(); message('A small detour. Take another look. (+5 seconds)');
  }
  function hint() {
    if (!state.hintsLeft || state.complete || state.paused || $('help-dialog').open) return;
    if (hintCooldown()) { message('Let the hint settle. Ready in ' + hintCooldown() + ' seconds.'); return; }
    clearHint();
    state.started = true; state.hintsLeft--; state.levelScore -= 40;
    // The cooldown survives finding the hinted detail or briefly pausing play.
    state.hintReadyAt = performance.now() + 3500;
    const difference = level().differences.find(d => !state.found.has(d.id) && !state.hinted.has(d.id))
      || level().differences.find(d => !state.found.has(d.id));
    state.hint = difference.id; state.hinted.add(difference.id); addRing(difference, true); chime('hint');
    // Hints also position the keyboard reticle for an equally useful non-mouse search.
    state.reticle.x = difference.x; state.reticle.y = difference.y;
    updateReticle(); updateHUD(); message('A little nudge in both pictures. −40 points · ' + currentStars() + ' of 3 stars possible. Wait 3.5 seconds between hints.');
    hintTimeout = setTimeout(() => { clearHint(); updateHintButton(); }, 3500);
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
      const point = position(event);
      canvas.focus({ preventScroll: true });
      state.reticle = { ...point, side, visible: event.pointerType !== 'touch', keyboard: false };
      attempt(point.x, point.y, side); updateReticle();
    });
    canvas.addEventListener('pointermove', event => {
      // Mouse drift must not move the next keyboard guess away from its visible cursor.
      if (state.reticle.keyboard) return;
      state.reticle = { ...position(event), side, visible: event.pointerType !== 'touch', keyboard: false }; updateReticle();
    });
    canvas.addEventListener('pointerleave', () => {
      if (!state.reticle.keyboard) { state.reticle.visible = false; updateReticle(); }
    });
    canvas.addEventListener('focus', () => {
      state.reticle.side = side; state.reticle.visible = true; state.reticle.keyboard = true; updateReticle();
      $('announcer').textContent = (side ? 'Changed' : 'Original') + ' picture focused. ' + progressSummary() + ' Arrows move; Enter or Space marks.';
    });
    canvas.addEventListener('blur', () => { state.reticle.visible = false; state.reticle.keyboard = false; updateReticle(); });
    canvas.addEventListener('keydown', event => {
      if (state.paused || state.complete || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
      const movement = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (movement) {
        event.preventDefault(); const step = event.shiftKey ? 36 : 12;
        state.reticle.x = Math.max(2, Math.min(W - 2, state.reticle.x + movement[0] * step));
        state.reticle.y = Math.max(2, Math.min(H - 2, state.reticle.y + movement[1] * step));
        state.reticle.side = side; state.reticle.visible = true; state.reticle.keyboard = true; updateReticle();
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        state.reticle.keyboard = true; state.reticle.visible = true; updateReticle();
        if (!event.repeat) attempt(state.reticle.x, state.reticle.y, side);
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
    if ($('help-dialog').open || event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.repeat) return;
    if (event.key.toLowerCase() === 'h') { event.preventDefault(); hint(); }
    if (event.key.toLowerCase() === 'r') { event.preventDefault(); loadLevel(state.levelIndex, { focus: true }); }
    if (event.key === 'Escape') { event.preventDefault(); pause(); }
  });
  // Time advances after the first action, only while visible and playing.
  function tick(now) {
    const delta = Math.min((now - previousFrame) / 1000, .25); previousFrame = now;
    if (state.started && !state.paused && !state.complete && !document.hidden) state.elapsed += delta;
    const cooldown = hintCooldown();
    if (displayedHintCooldown !== cooldown) { updateHintButton(); displayedHintCooldown = cooldown; }
    const second = Math.floor(displayedElapsed());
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
        hint: state.hint, hintCooldown: hintCooldown(),
        records: state.records.map(record => ({ ...record })), reticle: { ...state.reticle } };
    },
  };
})();

// Extra keyboard controls share the existing sound and pause buttons.
(() => {
  document.addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (key !== 'm' && key !== 'p') return;
    if (event.ctrlKey || event.altKey || event.metaKey || event.repeat || event.isComposing) return;
    if (document.getElementById('help-dialog')?.open) return;
    const target = document.activeElement;
    if (target && (target.matches('input, textarea, select') || target.isContentEditable)) return;
    const button = document.getElementById(key === 'm' ? 'sound-button' : 'pause-button');
    if (!button || button.disabled) return;
    event.preventDefault();
    button.click();
  });
})();

// Pause an active postcard when it leaves view; returning restores only the title.
(() => {
  const originalTitle = document.title;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      const state = window.QuietHours?.state;
      const pauseButton = document.getElementById('pause-button');
      if (state?.started && !state.complete && !state.paused && pauseButton && !pauseButton.disabled) {
        pauseButton.click();
        document.title = 'Paused — The Quiet Hours';
      }
    } else {
      document.title = originalTitle;
    }
  });
})();

// Keep picture double-clicks from submitting two guesses while preserving one intentional guess.
(() => {
  document.querySelectorAll('.picture').forEach(picture => {
    picture.addEventListener('dblclick', event => {
      event.preventDefault();
      event.stopPropagation();
      picture.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
    });
  });
})();

// Reflect completion in the browser title once the existing completion status updates.
(() => {
  const completion = document.getElementById('completion');
  if (!completion) return;
  const originalTitle = document.title;
  let titleTimer;
  const announceCompletion = () => {
    if (!window.QuietHours?.state?.complete) return;
    clearTimeout(titleTimer);
    titleTimer = setTimeout(() => {
      if (window.QuietHours?.state?.complete) {
        document.title = 'Level complete — The Quiet Hours';
      }
    }, 800);
  };
  const observer = new MutationObserver(announceCompletion);
  observer.observe(completion, { childList: true, subtree: true, characterData: true, attributes: true });
  announceCompletion();
  window.addEventListener('beforeunload', () => {
    observer.disconnect();
    clearTimeout(titleTimer);
    document.title = originalTitle;
  }, { once: true });
})();

// Fullscreen toggle: press F to enter or leave fullscreen while playing.
(() => {
  'use strict';
  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key.toLowerCase() !== 'f') return;
    const target = event.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      document.documentElement.requestFullscreen().catch(() => {});
    }
  });
})();

// Help shortcut: press ? (Shift+/) to open the help dialog, same as the help button.
(() => {
  'use strict';
  document.addEventListener('keydown', (event) => {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return;
    if (event.key !== '?') return;
    const target = event.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    const helpButton = document.getElementById('help-button');
    if (helpButton) helpButton.click();
  });
})();
