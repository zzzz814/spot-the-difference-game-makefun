import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

// No packages or HTTP game server: exercise the same file:// entry the player opens.
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const entry = pathToFileURL(path.join(root, 'game', 'index.html')).href;
const capture = !process.argv.includes('--no-screenshots');
const errors = [];
const requests = [];
const checks = [];
let chrome;
let socket;
let profile;
let sessionId;
let commandId = 0;
const pending = new Map();

function check(name, condition, detail = '') {
  assert.ok(condition, `${name}${detail ? `: ${detail}` : ''}`);
  checks.push(name);
  console.log(`PASS ${name}`);
}

async function send(method, params = {}, browserCommand = false) {
  const id = ++commandId;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`CDP timeout: ${method}`));
    }, 15000);
    pending.set(id, { resolve, reject, timeout });
    socket.send(JSON.stringify({ id, method, params, ...(sessionId && !browserCommand ? { sessionId } : {}) }));
  });
}

async function evaluate(expression) {
  const response = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true, userGesture: true });
  if (response.exceptionDetails) throw new Error(response.exceptionDetails.exception?.description || response.exceptionDetails.text);
  return response.result.value;
}

async function until(expression, description, timeout = 8000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await evaluate(expression)) return;
    await delay(45);
  }
  throw new Error(`Timed out waiting for ${description}`);
}

async function launch() {
  profile = await mkdtemp(path.join(tmpdir(), 'quiet-hours-verify-'));
  chrome = spawn(chromePath, [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-gpu',
    '--remote-debugging-port=0', '--remote-allow-origins=*',
    `--user-data-dir=${profile}`, 'about:blank',
  ], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  const endpoint = await new Promise((resolve, reject) => {
    let stderr = '';
    const timeout = setTimeout(() => reject(new Error(`Chrome did not start: ${stderr}`)), 15000);
    chrome.once('error', error => { clearTimeout(timeout); reject(error); });
    chrome.once('exit', code => { clearTimeout(timeout); reject(new Error(`Chrome exited with ${code}: ${stderr}`)); });
    chrome.stderr.on('data', chunk => {
      stderr += chunk.toString();
      const match = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) { clearTimeout(timeout); resolve(match[1]); }
    });
  });
  socket = new WebSocket(endpoint);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  socket.addEventListener('message', ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) {
      const request = pending.get(message.id);
      if (!request) return;
      pending.delete(message.id);
      clearTimeout(request.timeout);
      if (message.error) request.reject(new Error(message.error.message));
      else request.resolve(message.result || {});
    } else if (message.sessionId === sessionId) {
      if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
      if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args.map(arg => arg.value || arg.description).join(' '));
      if (message.method === 'Network.requestWillBeSent' && !/^(file:|data:|blob:|about:)/.test(message.params.request.url)) requests.push(message.params.request.url);
    }
  });
  const target = await send('Target.createTarget', { url: 'about:blank' }, true);
  ({ sessionId } = await send('Target.attachToTarget', { targetId: target.targetId, flatten: true }, true));
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await viewport(1600, 900);
}

async function viewport(width, height) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
}

async function navigate(query = '') {
  await send('Page.navigate', { url: `${entry}${query}` });
  await until(`window.QuietHours && window.SceneArt && document.readyState === "complete" && location.href === ${JSON.stringify(`${entry}${query}`)}`, 'the game API');
  await evaluate('document.fonts.ready.then(() => true)');
  await delay(100);
}

const state = () => evaluate('window.QuietHours.state');
const levels = () => evaluate('window.SceneArt.levels.map(level => ({ name: level.name, differences: level.differences }))');

async function mouse(x, y) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await delay(45);
}

async function click(selector) {
  const point = await evaluate(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(item => item.getBoundingClientRect().width && item.getBoundingClientRect().height); if (!el) throw Error('Missing control: ' + ${JSON.stringify(selector)}); el.scrollIntoView({block:'center'}); const r = el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
  await mouse(point.x, point.y);
}

async function mark(difference, side = 'original') {
  const point = await evaluate(`(() => { const c = document.getElementById('canvas-${side}'); c.scrollIntoView({block:'center'}); const r = c.getBoundingClientRect(); return {x:r.x+${difference.x}/c.width*r.width,y:r.y+${difference.y}/c.height*r.height}; })()`);
  await mouse(point.x, point.y);
}

async function key(key, code = key, virtualKey) {
  const values = { key, code, ...(virtualKey ? { windowsVirtualKeyCode: virtualKey, nativeVirtualKeyCode: virtualKey } : {}) };
  await send('Input.dispatchKeyEvent', { type: 'keyDown', ...values });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', ...values });
}

async function canvasCheck(label) {
  const canvases = await evaluate(`['canvas-original','canvas-changed'].map(id => { const c=document.getElementById(id); const r=c.getBoundingClientRect(); const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data; const colors=new Set(); for(let i=0;i<data.length;i+=188) colors.add(data[i]+','+data[i+1]+','+data[i+2]); return {width:c.width,height:c.height,renderedWidth:r.width,renderedHeight:r.height,colors:colors.size}; })`);
  check(`${label}: two rich 720 x 560 Canvas scenes`, canvases.length === 2 && canvases.every(c => c.width === 720 && c.height === 560 && c.renderedWidth > 0 && c.renderedHeight > 0 && c.colors > 100), JSON.stringify(canvases));
}

async function verifyArt() {
  const results = await evaluate(`SceneArt.levels.map(level => {
    const original = document.createElement('canvas');
    original.width = SceneArt.width; original.height = SceneArt.height;
    const changed = original.cloneNode();
    const a = original.getContext('2d'), b = changed.getContext('2d');
    level.draw(a, false); level.draw(b, true);
    const one = a.getImageData(0,0,original.width,original.height).data;
    const two = b.getImageData(0,0,changed.width,changed.height).data;
    let different = 0, outside = 0;
    const regionPixels = level.differences.map(() => 0);
    for (let y=0;y<original.height;y++) for (let x=0;x<original.width;x++) {
      const i=(y*original.width+x)*4;
      if (one[i]===two[i] && one[i+1]===two[i+1] && one[i+2]===two[i+2] && one[i+3]===two[i+3]) continue;
      different++;
      let inside=false;
      level.differences.forEach((d,j) => { if (Math.hypot(x-d.x,y-d.y)<=d.r) { regionPixels[j]++; inside=true; } });
      if (!inside) outside++;
    }
    level.draw(b, true);
    const repeat = b.getImageData(0,0,changed.width,changed.height).data;
    let deterministic = true;
    for(let i=0;i<two.length;i++) if(two[i]!==repeat[i]) { deterministic=false; break; }
    return {name:level.name,different,outside,regionPixels,deterministic};
  })`);
  for (const result of results) {
    check(`${result.name}: pictures differ only inside declared hit regions`, result.different > 0 && result.outside === 0, JSON.stringify(result));
    check(`${result.name}: every difference visibly changes pixels`, result.regionPixels.every(count => count > 20), JSON.stringify(result.regionPixels));
    check(`${result.name}: more than 90% of the pictures remain identical`, result.different < 720 * 560 * 0.1);
    check(`${result.name}: procedural illustration is deterministic`, result.deterministic);
  }
}
async function verifyPlay() {
  await navigate();
  const definitions = await levels();
  check('At least three scenes with 7-10 differences each', definitions.length >= 3 && definitions.every(level => level.differences.length >= 7 && level.differences.length <= 10));
  let current = await state();
  const initialHints = current.hintsLeft;
  check('Fresh game begins at scene one with eight remaining', current.levelIndex === 0 && current.found.length === 0 && definitions[0].differences.length === 8 && await evaluate('document.getElementById("remaining-count").textContent.includes("8")'));
  await canvasCheck('Desktop');
  await verifyArt();
  const first = definitions[0].differences[0];
  await mark(first);
  current = await state();
  check('Mouse marks a difference and increases score', current.found.includes(first.id) && current.score > 0);
  check('A found difference has a ring on both pictures', await evaluate(`[...document.querySelectorAll('[data-difference]')].filter(el => el.dataset.difference === ${JSON.stringify(first.id)}).length === 2`));
  const mistakes = current.mistakes;
  await mark(first, 'changed');
  current = await state();
  check('Duplicate finds do not add mistakes or another find', current.mistakes === mistakes && current.found.length === 1);
  const candidates = [];
  for (let y = 48; y <= 512; y += 58) for (let x = 48; x <= 672; x += 52) candidates.push({ x, y, distance: Math.min(...definitions[0].differences.map(d => Math.hypot(x - d.x, y - d.y) - d.r)) });
  const blank = candidates.sort((a, b) => b.distance - a.distance)[0];
  check('Wrong-click test point is outside all hit regions', blank.distance > 25);
  const beforeMiss = await state();
  await mark(blank, 'changed');
  current = await state();
  check('Wrong clicks add a mistake and a five-second penalty', current.mistakes === beforeMiss.mistakes + 1 && current.elapsed >= beforeMiss.elapsed + 4.9, JSON.stringify({ before: beforeMiss.elapsed, after: current.elapsed, mistakes: current.mistakes }));
  await click('#pause-button');
  current = await state();
  check('Pause control pauses the game', current.paused === true);
  const pausedElapsed = current.elapsed;
  await delay(250);
  check('Paused time remains stable', Math.abs((await state()).elapsed - pausedElapsed) < 0.1);
  await click('#pause-button');
  check('Pause control resumes the game', (await state()).paused === false);
  const soundLabel = await evaluate('document.getElementById("sound-button").getAttribute("aria-label")');
  const soundPressed = await evaluate('document.getElementById("sound-button").getAttribute("aria-pressed")');
  await click('#sound-button');
  check('Sound control updates its accessible state', await evaluate(`document.getElementById("sound-button").getAttribute("aria-label") !== ${JSON.stringify(soundLabel)} && document.getElementById("sound-button").getAttribute("aria-pressed") !== ${JSON.stringify(soundPressed)}`));
  await click('#sound-button');
  check('Sound can be turned back on', await evaluate(`document.getElementById("sound-button").getAttribute("aria-pressed") === ${JSON.stringify(soundPressed)}`));
  await click('#help-button');
  check('Instructions open as a modal and pause play', await evaluate('document.getElementById("help-dialog").open') && (await state()).paused);
  const helpElapsed = (await state()).elapsed;
  await delay(250);
  check('Instructions freeze the timer', Math.abs((await state()).elapsed - helpElapsed) < 0.1);
  await click('#help-done');
  check('Closing instructions restores running play', !await evaluate('document.getElementById("help-dialog").open') && !(await state()).paused);
  await key('Escape', 'Escape', 27);
  check('Escape pauses play from the keyboard', (await state()).paused);
  await click('#help-button');
  await click('#help-close');
  check('Closing instructions preserves an existing pause', (await state()).paused);
  await key('r', 'KeyR', 82);
  current = await state();
  check('R restarts from pause and returns focus to the original picture', !current.paused && current.found.length === 0 && await evaluate('document.activeElement.id === "canvas-original"'));
  const reticleBefore = current.reticle.x;
  await key('ArrowRight', 'ArrowRight', 39);
  check('Arrow keys work immediately after restart from pause', (await state()).reticle.x === reticleBefore + 12);
  await key('r', 'KeyR', 82);
  const foundBeforeHint = (await state()).found.length;
  for (let i = 0; i < initialHints; i++) {
    if (i === 0) await key('h', 'KeyH', 72);
    else await click('#hint-button');
    current = await state();
    check(`Hint ${i + 1} spends one allowance without finding it`, current.hintsLeft === initialHints - i - 1 && current.found.length === foundBeforeHint);
    await delay(3600);
  }
  await click('#hint-button');
  await key('h', 'KeyH', 72);
  current = await state();
  check('Exhausted hints never become negative or mark a find', current.hintsLeft === 0 && current.found.length === foundBeforeHint);
  await click('#restart-button');
  current = await state();
  check('Restart clears finds, mistakes, elapsed time, and restores hints', current.found.length === 0 && current.mistakes === 0 && current.elapsed < 1 && current.hintsLeft === initialHints && current.levelIndex === 0);

  // The keyboard reticle starts at the native canvas center and moves 12 units.
  const target = [...definitions[0].differences].sort((a, b) => Math.hypot(a.x - 360, a.y - 280) - Math.hypot(b.x - 360, b.y - 280))[0];
  await evaluate('document.getElementById("canvas-original").focus()');
  const dx = Math.round((target.x - 360) / 12);
  const dy = Math.round((target.y - 280) / 12);
  for (let i = 0; i < Math.abs(dx); i++) await key(dx < 0 ? 'ArrowLeft' : 'ArrowRight', dx < 0 ? 'ArrowLeft' : 'ArrowRight', dx < 0 ? 37 : 39);
  for (let i = 0; i < Math.abs(dy); i++) await key(dy < 0 ? 'ArrowUp' : 'ArrowDown', dy < 0 ? 'ArrowUp' : 'ArrowDown', dy < 0 ? 38 : 40);
  await key('Enter', 'Enter', 13);
  check('Arrow keys and Enter find a difference with the focus reticle', (await state()).found.includes(target.id));
  await evaluate('document.getElementById("canvas-original").focus()');
  await key('Tab', 'Tab', 9);
  check('Tab moves focus to another usable control', await evaluate('document.activeElement !== document.body && document.activeElement.id !== "canvas-original"'));
  await click('#restart-button');
  for (let levelIndex = 0; levelIndex < definitions.length; levelIndex++) {
    for (const [index, diff] of definitions[levelIndex].differences.entries()) await mark(diff, index % 2 ? 'changed' : 'original');
    current = await state();
    check(`Scene ${levelIndex + 1} completes through real mouse finds`, current.complete && current.found.length === definitions[levelIndex].differences.length);
    check(`Scene ${levelIndex + 1} displays a star result`, await evaluate('Boolean(document.querySelector(".stars, .star-rating, [data-stars]"))'));
    if (levelIndex + 1 < definitions.length) {
      await click('#next-button');
      check(`Next advances to scene ${levelIndex + 2}`, (await state()).levelIndex === levelIndex + 1 && (await state()).found.length === 0);
    }
  }
  check('All three scenes reach campaign completion', (await state()).campaignComplete === true);
  await click('#replay-button, #next-button');
  current = await state();
  check('Campaign replay returns to a fresh first scene', current.levelIndex === 0 && current.found.length === 0 && !current.campaignComplete);
}

async function verifyResponsive() {
  for (const [width, height] of [[390, 844], [1024, 768]]) {
    await viewport(width, height);
    await navigate();
    check(`${width} x ${height}: no horizontal overflow`, await evaluate('document.documentElement.scrollWidth <= innerWidth + 1'));
    await canvasCheck(`${width} x ${height}`);
    const definitions = await levels();
    await mark(definitions[0].differences[0], 'changed');
    check(`${width} x ${height}: scaled picture remains clickable`, (await state()).found.includes(definitions[0].differences[0].id));
  }
  await viewport(1600, 900);
}

async function screenshots() {
  const shots = [
    { name: '1-cover.jpg', stage: 'cover', level: 0, found: 3 },
    { name: '2-play.jpg', stage: 'play', level: 0, found: 5 },
    { name: '3-level2.jpg', stage: 'level2', level: 1, found: 2 },
    { name: '4-win.jpg', stage: 'win', win: true },
  ];
  if (capture) await mkdir(path.join(root, 'screenshots'), { recursive: true });
  for (const shot of shots) {
    await navigate(`?shot=${shot.stage}`);
    await delay(900);
    const current = await state();
    check(`${shot.stage}: query staging uses the expected real state`, shot.win ? current.campaignComplete : current.levelIndex === shot.level && current.found.length === shot.found, JSON.stringify(current));
    const layout = await evaluate('(() => { const r=document.querySelector(".journey-footer").getBoundingClientRect(); return {height:document.documentElement.scrollHeight,viewport:innerHeight,footerTop:r.top,footerBottom:r.bottom}; })()');
    check(`${shot.stage}: full desktop layout and postcard journey fit the window`, layout.height <= layout.viewport && layout.footerTop >= 0 && layout.footerBottom <= layout.viewport, JSON.stringify(layout));
    if (!shot.win) check(`${shot.stage}: every staged find has both rings`, await evaluate(`document.querySelectorAll('[data-difference]').length === ${shot.found * 2}`));
    if (!capture) continue;
    let image;
    let quality;
    for (quality of [82, 76, 70, 64, 58]) {
      const response = await send('Page.captureScreenshot', { format: 'jpeg', quality, fromSurface: true, captureBeyondViewport: false });
      image = Buffer.from(response.data, 'base64');
      if (image.length <= 262144) break;
    }
    check(`${shot.name}: real Chrome JPEG is within 256 KiB`, image.length <= 262144, `${image.length} bytes`);
    await writeFile(path.join(root, 'screenshots', shot.name), image);
    console.log(`SAVED screenshots/${shot.name} (${image.length} bytes, quality ${quality})`);
  }
  await navigate('?shot=cover');
  const first = await state();
  await navigate('?shot=cover');
  const second = await state();
  check('Cover staging is reproducible across fresh loads', first.levelIndex === second.levelIndex && JSON.stringify(first.found) === JSON.stringify(second.found));
}

async function close() {
  if (socket?.readyState === WebSocket.OPEN) {
    await send('Browser.close', {}, true).catch(() => {});
    socket.close();
  }
  if (chrome && chrome.exitCode === null) {
    await Promise.race([new Promise(resolve => chrome.once('exit', resolve)), delay(2000)]);
    if (chrome.exitCode === null) chrome.kill();
  }
  // Only remove the uniquely created browser profile, after an absolute-path check.
  if (profile) {
    const absolute = path.resolve(profile);
    const temp = path.resolve(tmpdir());
    if (path.dirname(absolute) === temp && path.basename(absolute).startsWith('quiet-hours-verify-')) {
      await rm(absolute, { recursive: true, force: true, maxRetries: 3, retryDelay: 150 }).catch(() => {});
    }
  }
}

try {
  await launch();
  await verifyPlay();
  await verifyResponsive();
  await screenshots();
  check('No JavaScript exceptions or console errors', errors.length === 0, errors.join('\n'));
  check('No external network requests', requests.length === 0, requests.join('\n'));
  await writeFile(path.join(root, 'tools', 'verification.json'), JSON.stringify({
    verifiedAt: new Date().toISOString(), node: process.version, entry: 'game/index.html',
    mode: capture ? 'verification-and-screenshots' : 'verification-only',
    desktopViewport: { width: 1600, height: 900 }, responsiveViewports: [{width:390,height:844},{width:1024,height:768}],
    checksPassed: checks.length, checks, javascriptErrors: errors, externalRequests: requests,
  }, null, 2) + '\n');
  console.log(`\n${checks.length} browser checks passed${capture ? '; four screenshots captured' : '; screenshot writing skipped'}.`);
} catch (error) {
  console.error(`\nFAIL ${error.stack || error}`);
  if (errors.length) console.error('Browser errors:', errors.join('\n'));
  process.exitCode = 1;
} finally {
  await close();
}
