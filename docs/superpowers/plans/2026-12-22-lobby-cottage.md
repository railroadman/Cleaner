# Lobby Cottage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lobby shows a 3D cottage; rooms float up from it as clouds.

**Architecture:** `src/cottage.js` builds the house from the helpers in `src/models.js`. It is rendered once into a 2D canvas with the shared renderer, scene and lights, the same way `paint(card)` draws rooms. The two existing `.roomCard` buttons become clouds (CSS only).

**Tech Stack:** three.js 0.170, esbuild, Python Playwright tests.

**Spec:** `docs/superpowers/specs/2026-12-22-lobby-cottage-design.md`

## Global Constraints

- Original house; `house_main.png` is style reference only, never bundled.
- No new rooms, no gameplay changes, no new dependencies.
- Keep existing line endings; new files CRLF.
- No commits or `git add` (user does that).
- `npm run build` only with user's OK.
- UI text stays Russian.

## Review Focus

- Touch device: one tap on the house opens clouds; the same tap must not also enter a room.
- Mouse: hover opens clouds, the following click must not close them.
- Keyboard: Enter on the house opens clouds; hidden clouds are not focusable.
- Narrow (360x640) and short (844x390) screens: house and both clouds visible, no overlap.
- Return from a room or restart: clouds open, previews and progress current.

---

### Task 1: Cottage model and picture

**Files:**
- Create: `src/cottage.js`
- Modify: `src/game.js` (next to `paint`/`preview`, ~1094-1142), `src/page.html` (lobby CSS ~203-256, markup ~262-276)
- Test: `test_room.py` (`play`)

**Interfaces:**
- Produces: `createCottage(): T.Group` (added to shared `scene`, caller toggles `visible`); `<button id="house" aria-expanded="false" aria-label="Выбрать комнату"><canvas width="900" height="900"></canvas></button>`

- [ ] **Step 1: Failing test**, in `play` right after `goto`:

```python
assert page.is_visible('#house')
assert page.evaluate("""()=>{const c=document.querySelector('#house canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n/(c.width*c.height)}""")>.3
```

- [ ] **Step 2: Run** `python test_room.py` against current build. Expected: FAIL on `#house`.
- [ ] **Step 3: Implement `createCottage()`** with `box`, `cyl`, `ball`, `group`, `paint`: stone plinth and path; cream walls with grey corner stones; main gable and side wing; rows of scalloped roof tiles; stone chimney with small capped turret; wooden door with arch and three steps; arched windows with emissive warm glass; bushes.
- [ ] **Step 4: Render and lay out.** `paintCottage()` in `game.js`: fixed `yaw=.67`, `pitch=.515`, orthographic bounds from `new T.Box3().setFromObject(root)` with 4% margin; rooms hidden while it renders, cottage hidden afterwards. Remove `#roof`, `#cards` panel styling, `#stones` and their CSS; keep `#sign` at top, sky, hills, trees.
- [ ] **Step 5: Build and run** `npm run build; python test_room.py`. Expected: house assertions pass. Screenshot lobby and compare with reference.

### Task 2: Room clouds

**Files:**
- Modify: `src/game.js` (`showMenu`, `preview`), `src/page.html` (`.roomCard` CSS)
- Test: `test_room.py`, `test_kitchen.py`, `test_search.py`

**Interfaces:**
- Consumes: `#house`
- Produces: `openClouds(): void` sets `#lobby.open` and `aria-expanded="true"`; it never closes.

- [ ] **Step 1: Failing tests**, in `play`:

```python
assert not page.is_visible('#living') and not page.is_visible('#kitchen')
page.click('#house')
assert page.is_visible('#living') and page.is_visible('#kitchen')
page.click('#house')
assert page.is_visible('#living')
```

In `touch`: `page.tap('#house')`, then `assert page.is_visible('#lobby') and page.is_visible('#kitchen')`.
After returning to the lobby: `assert page.is_visible('#living')` with no house click.
Every other existing `#living` / `#kitchen` entry from a freshly loaded lobby gets a `#house` click or tap before it.

- [ ] **Step 2: Run** the three test files. Expected: FAIL, clouds visible before click.
- [ ] **Step 3: Implement `openClouds`.** Call it from `#house` `onclick`, mouse `pointerenter`, and `showMenu` (covers restart, since that enters a room and returns through `showMenu`). Closed clouds use `visibility:hidden`.
- [ ] **Step 4: Style clouds.** White scalloped bubble with small trail puffs toward the house, rise-and-fade from the house, slow bob, one on each upper side. `max-aspect-ratio:4/5`: stacked above the house. `max-height:530px`: beside the house. `prefers-reduced-motion`: no rise, no bob. Keep `startHop`/`stopHop`.
- [ ] **Step 5: Build and run** all three test files. Expected: PASS. Screenshot 1280x720, 360x640, 844x390.
