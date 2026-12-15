[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/zzzz814/spot-the-difference-game-makefun/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/zzzz814/spot-the-difference-game-makefun/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

# The Quiet Hours

*A little difference. A whole new view.*

An original, unhurried spot-the-difference game about noticing the small things. Explore three illustrated scenes — **The sleepy harbor**, **The glasshouse**, and **Lantern lane** — with eight differences in each pair. Both pictures are drawn procedurally with Canvas 2D, using layered shapes, gradients, and hand-composed details.

## Play

Click a difference in either picture. A matching animated ring appears on both, a soft synthesized chime plays, and the found / remaining counter updates. Find all eight to earn one to three stars and continue to the next scene. Finish all three for the campaign celebration.

Each discovery earns **100 points**, and completing a scene adds **200 points**. There are three hints per scene; each pulses an unfound region on both pictures, costs **40 points**, and has a **3.5-second cooldown**. A miss adds **5 seconds** and costs **25 points**. Costs can temporarily take your score below zero. Earn **three stars** with no hints and at most **two misses**, regardless of time. One hint or three to five misses allows at most two stars; two or more hints or six misses leaves one. The HUD previews the rating, and the final celebration shows collection totals out of nine stars. Use **Pause**, **Sound**, and **Restart** in the header whenever needed.

| Control | Action |
| --- | --- |
| Mouse / touch | Mark a difference in either picture |
| Tab | Focus a picture or move between controls |
| Arrow keys | Move the focused picture's reticle |
| Shift + arrow keys | Move the reticle faster |
| Enter / Space | Mark the reticle position or activate a focused button |
| H | Use a hint |
| R | Restart the current scene |
| Escape | Pause or resume; close the instructions when open |

## Run offline

Open `game/index.html` directly in desktop Chrome. Every runtime file is under `game/`: there are no dependencies, build step, external images, web fonts, CDN resources, or network requests. Classic scripts also work from a local `file://` URL.

For a local server with Node 22:

```powershell
node serve.ts --port 8123
```

Open `http://localhost:8123/`. Stop the server with Ctrl+C.

## Source layout

- `game/index.html` provides the page and accessible controls; the files under `game/` contain responsive styling, scene drawing, and game logic.
- Scene renderers draw an original picture and its altered partner from shared geometry. Known regions identify missing, recolored, moved, extra, and resized details.
- Game state tracks found differences, elapsed time, penalties, score, hints, scene progression, and stars. Mouse, keyboard, and screenshot staging use that state.
- WebAudio synthesizes the game's original sounds after user interaction. System fonts keep the game entirely local.
- `serve.ts` serves `game/` using only Node's standard library.
- `main.ts` copies `game/` and `screenshots/` into the output directory and builds the kit's dossier. `vendor/makefun-game.ts` is the unchanged operator-provided kit library.

## Reproduce screenshots

Use a **1600 × 900** viewport. Append a query below to `game/index.html` or the local server URL. These stages pre-find differences through the real game state, so rings, counters, and results remain consistent with gameplay. `shots.json` records the same recipes.

| File | Query | State |
| --- | --- | --- |
| `screenshots/1-cover.jpg` | `?shot=cover` | The sleepy harbor, 3 of 8 found and 5 remaining |
| `screenshots/2-play.jpg` | `?shot=play` | The sleepy harbor, 5 of 8 found and 3 remaining |
| `screenshots/3-level2.jpg` | `?shot=level2` | The glasshouse, 2 of 8 found and 6 remaining |
| `screenshots/4-win.jpg` | `?shot=win` | All three scenes completed; campaign results |

The four JPEG captures are real renders of the game, each within the kit's 256 KiB image cap. The first filename is the cover.

## Verify and build the dossier

Run these checks from the repository root in PowerShell:

```powershell
Get-ChildItem game -Recurse -Filter *.js | ForEach-Object {
    node --check $_.FullName
    if ($LASTEXITCODE -ne 0) { throw "Syntax check failed: $($_.FullName)" }
}
node tools/verify.mjs
if ($LASTEXITCODE -ne 0) { throw 'Browser verification failed.' }
$env:MAKEFUN_OUTPUT_DIR = 'out'
node main.ts
if ($LASTEXITCODE -ne 0) { throw 'Dossier generation failed.' }
Test-Path out/dossier.json
```

`node tools/verify.mjs` launches headless Chrome, opens the actual `file://` game, and regenerates the four screenshots. It uses Node and Chrome directly, with no package installation. The default browser path is `C:\Program Files\Google\Chrome\Application\chrome.exe`; set `$env:CHROME_PATH` to your Chrome executable if it is installed elsewhere. Use `node tools/verify.mjs --no-screenshots` to run the checks without rewriting the images.

The browser checks exercise real clicks in both pictures, paired found rings, duplicate finds, miss penalties, limited hints, the keyboard reticle, Tab, pause/resume, restarting, all three scenes, and campaign replay. They also verify responsive canvas interaction and horizontal overflow, reproducible screenshot stages, the complete desktop layout, no JavaScript errors, and **zero external network requests**. Pixel comparisons confirm that every declared difference changes the artwork, all changed pixels stay inside its clickable regions, more than 90% of each pair remains identical, and scene drawing is deterministic.

To verify HTTP serving, run `node serve.ts --port 8123`, then run `(Invoke-WebRequest http://localhost:8123/).StatusCode` in another terminal; it should return `200`. Stop the server afterward.

## License

MIT; see `LICENSE`. The game's Canvas artwork, scene names, writing, and synthesized audio are original. The vendored make.fun kit retains its included notices.

<sub>Entered on [make.fun](https://make.fun/?r=39x08n32) by @zzzz814.</sub>
