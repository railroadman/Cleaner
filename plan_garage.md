> **What approving this does:** I save everything below the line as `C:\Work\Projects\Games\Cleaner\plan_garage.md` (CRLF) and stop. No game code is touched. Another model executes the file later.

---

# Garage: detailed build plan

For the model that executes this. Work top to bottom. Tick `[x]` a sub-item only after its check passes. When all sub-items of a step are done, tick the step. If you stop midway, add a line to **Progress log** at the end.

## Context

"Room to Breathe" (repo `Cleaner`) is a cozy three.js cleaning game with three rooms in a house: living room, kitchen, bathroom. We add a **garage**: a separate building in the yard, not a room. Its appeal is sorting, geometry and symmetry. A chicken coop comes later under its own plan. Leave room for it, but build nothing for it here.

### Decisions already made by the user

- The garage is a building in the yard with its own cloud. The house keeps its three rooms.
- An item dropped anywhere on its section glides onto its own fixed seat and outline. A wrong section costs 7 seconds and returns the item.
- The garage is finished and played by the user before any coop work.

### Working rules

- UI text is Russian. Code comments are short English, as in the existing code.
- Never commit, stage or push. The user does that.
- Before the first build, make sure the user has allowed `node build.cjs` and the local Playwright tests. Tests read the built `index.html`.
- Keep each file's line endings. LF: `src/icons.js`, `src/motion.js`, `src/layout.js`, `src/food.js`. CRLF: every other file in `src`. New files: CRLF.
- Minimal changes in existing code. No refactoring beyond what is listed.
- No real brands or logos.
- Coordinates and sizes below are starting values. Adjust them after looking at screenshots, and update the test to match.

### How the code works today

| File | Role |
|---|---|
| `src/game.js` | Camera, input, drag and drop, saves, progress, task list, lobby |
| `src/room.js` | `createRoom(kind)`, walls and floor (`building`), drop zones (`zone`), dirt (`stain`) |
| `src/bathroom.js` | Best template for a new location: groups, models, `bay`, `rack`, `scatter`, `misplace`, `shelveBath` |
| `src/kitchen.js` | Drawer example: `props.push({kind:'drawer', slot, move, …})` |
| `src/models.js` | Primitives: `group box ball cyl ring label shadow texture plane dial paint` |
| `src/yard.js` | Start screen scene; `bake()` merges static meshes |
| `src/motion.js`, `src/icons.js` | Tool animation, tool icons |
| `src/timer.js`, `src/sound.js` | Timer and penalties, generated sounds |

World axes: x to the right, z toward the player, y up. Only the rear wall (min z) and left wall (min x) exist. A group on the left wall uses `rotation.y=PI/2`; there, local x = −world z and local z = +world x.

---

## Stage 0. Baseline

- [x] **0.1 Record the current state**
  - [x] Ask the user to commit or back up their uncommitted work first.
  - [x] Build, then run `test_room.py`, `test_kitchen.py`, `test_bath.py`, `test_search.py`, `test_audio.py`. Write down any that already fail.
  - [x] Save screenshots of the three rooms and the start screen at 1360×852 to a temporary folder outside the repo.
  - [x] Save a partly played localStorage dump for each room, to test old saves later.
  - [x] Write down startup time and `renderer.info.render.calls` for each room.

## Stage 1. Shared groundwork

The three rooms must look and play exactly as before.

- [x] **1.1 Location rules table in `src/game.js`**
  - [x] Add one `rules` object keyed by location id, with fields: `groups`, `floor(x,z)`, `fits(x,z,r)`, `shelve(it)`, `pose(it)`, `tools`, `doorKey`, `size`.
  - [x] Fill it from existing functions: kitchen (`kitchenGroups`, `kitchenFloor`, `kitchenFits`, `shelve`, `kitchenPose`), bath (`bathGroups`, `bathFloor`, `bathFits`, `shelveBath`, `bathPose`), living (`floorY`, `fits`; its special branches stay).
  - [x] Set `tools`: living `[0,1,2,3,4]`, kitchen and bath `[0,1,2,3]`, garage `[0,1,2,5,6,7]`.
  - [x] Replace the `kitchen ? … : shelved ? …` choices in `putAway`, `floorTarget`, `drop`, `makeGroups` and `roomPose`, plus the `doorKey` map in `enterRoom`.
  - [x] Keep `kitchen` for truly kitchen-only behaviour (dining table, old saves).
- [x] **1.2 Locations without doors**
  - [x] `wardrobeAccessible()`: return true when `doors` is empty, before reading `doors[0]`.
  - [x] `pointerdown`: use `lighting.wardrobeLabel` only when it exists. `intersect` crashes on an undefined root.
  - [x] `pointerdown`: `slotAt(e)?.key===doorKey` is **true when both are undefined**. Require `doorKey` first, or a click on empty floor opens doors that do not exist.
- [x] **1.3 Several drawers**
  - [x] Replace the single `drawer` variable with a lookup: the prop whose `slot?.key===it.dest`.
  - [x] Use it in `drawerLocked`, `pick` and `drop`. The message names the drawer: `Сначала откройте ящик «…»`.
  - [x] `restore()` applies saved `furniture` in every location that has movable props, not only the kitchen.
  - [x] Give props an optional `name` for the open/closed notice; keep the current kitchen texts.
- [x] **1.4 Location size**
  - [x] `size={x,z}` is the half size of the floor. Rooms `5.3 × 4.4`, garage `7 × 5`.
  - [x] `building(kind)` in `src/room.js`: derive `rear`, `left`, slab, walls and trims from the size. Room geometry must not change.
  - [x] `frameRoom`: bounds are `size.x+.23` and `size.z+.25`.
  - [x] `floorTarget` limits (5.55 and 4.65), pan limits (±6 and ±5) and the sun's shadow camera (±9) follow the size. The garage needs about ±11.
  - [x] `paint(card)` must use the size of the card being painted, not of the last entered location.
- [x] **1.5 Multi-step cleaning**
  - [x] A job may have `steps:[6,2]`, `step:0` and `onStep(n)`. `j.tool` always equals `steps[step]`.
  - [x] `finishJob`: a non-final step plays its animation, raises `step`, changes `tool`, calls `onStep`, and leaves `done` false. The last step behaves as today.
  - [x] Dirt fades partly after the first step and fully after the last.
  - [x] `save()`: store `true` when done, otherwise the step number, otherwise `false`.
  - [x] `restore()`: `true` finishes the job; a number replays that many steps without animation.
  - [x] `updateCard`: count only `=== true`. It uses `filter(Boolean)` today, which would count half-done jobs.
- [x] **1.6 Three new tools**
  - [x] Append to `tools` in `src/icons.js`, never insert: index 5 `Веник`, 6 `Губка`, 7 `Метёлка`. Same drawing style, 64×64.
  - [x] `src/motion.js` `useTool`: broom sweeps sideways with flying specks, sponge circles with foam, duster flicks with light dust.
  - [x] Search `src/page.html` for `.tool-` rules and add cursor anchors for 5, 6, 7.
  - [x] `enterRoom`: show only `rules.tools`. The current code hides `#tools .tool:last-child`, which will no longer be the watering can.
  - [x] Number keys and the small number on each button follow the visible order.
  - [x] `selectTool`: the surface buttons («Пол», «Стол»…) appear only in the three rooms.
  - [x] `scrub`: messages for the new tools, and the right "choose this tool" hint for every tool index.
- [x] **1.7 Timer**
  - [x] `src/timer.js`: record key `cleaner.best.garage.120`; the limit key is formed as for other rooms.
  - [x] `src/page.html`: add 20 and 30 minute options to `#limit`.
  - [x] `timerSummary`: add `Ошибок N` to the note when N > 0. Check that it still fits in the win dialog.
- [x] **1.8 Check stage 1**
  - [x] All tests give the same results as in 0.1.
  - [x] Room screenshots match the baseline.
  - [x] The saved dumps from 0.1 load with the same progress.

## Stage 2. Garage shell

- [x] **2.1 Files and wiring**
  - [x] Create `src/garage.js` (shell, storage, scatter, seats), `src/garageItems.js` (groups and models), `src/car.js`.
  - [x] `createRoom('garage')` calls `buildGarage(ctx)` with the same `ctx` as the bathroom.
  - [x] `src/game.js`: add `rules.garage`, `roomText.garage` (`won:'В гараже порядок!'`) and a card `{id:'garage', title:'Гараж', storage:'cleaner.garage.1'}`.
  - [x] Prefix all group keys with `g-`. `types` is one global table, and keys such as `wear` already belong to the living room.
- [x] **2.2 Walls and floor**
  - [x] Walls light beige `#efe3cb`, lower part muted olive `#8c9567`, cream trims.
  - [x] Floor: light grey concrete texture with fine specks and expansion joints.
  - [x] Front: a concrete apron about 1 unit deep, then a grass strip. Low side posts with rails suggest the open gate. Nothing in front is taller than 0.5.
  - [x] Window on the rear wall at x 3.2, y 3.0, about 1.9×1.5. Reuse `landscape(…,true)`, which also sets `lighting.sky`.
- [x] **2.3 Light**
  - [x] Hanging lamp over the bench as `lighting.lamp` with `light` and `shade`, pushed to `props`. `setEvening` and `restore` need it.
  - [x] Day and evening both look right. The `warm` light position in `setEvening` is hard-coded, so check it here.

## Stage 3. Storage

World positions of zone centres. Every zone needs a `tag` label, placed like `bay` in `src/bathroom.js`.

- [x] **3.1 Pegboard**, rear wall, x −4.15…1.75, y 1.7…4.45, dark green-grey with round holes (texture) and metal hooks

  | Key | Sign | Centre x, y | Size | Seats |
  |---|---|---|---|---|
  | `g-wrench` | Ключи | −2.95, 3.75 | 2.4×1.3 | 11, step .21 |
  | `g-pliers` | Плоскогубцы | −.90, 3.75 | 1.7×1.3 | 5, step .33 |
  | `g-hammer` | Молотки | .85, 3.75 | 1.8×1.3 | 4, step .44 |
  | `g-driver` | Отвёртки | −3.15, 2.40 | 2.0×1.3 | 8, step .24 |
  | `g-measure` | Измерение | −1.10, 2.40 | 2.1×1.3 | 5, step .41 |
  | `g-saw` | Пилы и щётки | .85, 2.40 | 1.8×1.3 | 5, step .35 |

  - [x] Outlines: clone each tool model, give it one light flat material, flatten z to about .02, put it at the seat. No shadow, `raycast=()=>{}`.
  - [x] Drivers stand in a horizontal metal bar with holes, handles up.
- [x] **3.2 Workbench**, x −4.2…1.8, depth 1.2, top at y 1.15, light oak, metal corners
  - [x] Three drawers **side by side** at x −3.15, −1.2, .75, each 1.85 wide: `g-fastener` «Крепёж», `g-socket` «Головки», `g-supply` «Расходники». Stacked drawers would hide each other.
  - [x] Build them like the kitchen drawer: `kind` unique for each, `slot`, `front`, `open:true`, `progress:1`, `move`. Travel is about .9.
  - [x] Fasteners: 4×2 plastic boxes. Sockets: black foam with cut-outs. Supplies: wide compartments.
  - [x] Fixed things on top: blue vise at the right end, jointed lamp, magnetic dish, wooden organizer, mug with a sleeping possum. They must not hide pegboard seats.
- [x] **3.3 Tall rack**, left wall, z −4.2…−1.0, depth .9, dark grey frame, wooden shelves, pictogram plates

  | Key | Sign | Shelf y |
  |---|---|---|
  | `g-power` | Электроинструменты | 3.5 |
  | `g-battery` | Аккумуляторы | 2.7 |
  | `g-fluid` | Автожидкости | 1.9 |
  | `g-part` | Запчасти | 1.1 |
  | `g-heavy` | Тяжёлое | .3 |

- [x] **3.4 Wheels**, left wall, z −.6…2.2
  - [x] `g-wheel` «Колёса»: four seats, 2×2, y .8 and 1.8.
  - [x] `g-tyrekit` «Для колёс»: small shelf at y 2.8.
- [x] **3.5 Workwear**, left wall, z 2.5…4.7
  - [x] `g-wear` «Одежда»: hooks at y 2.9, top shelf for the cap, floor stand for boots.
- [x] **3.6 Car care**, right part of the rear wall
  - [x] Cabinet x 3.8…6.6: `g-care` «Автокосметика» on the shelf at y 1.05, `g-scrub` «Губки и щётки» on the shelf at y .3.
  - [x] Rail x 4.6…6.6, y 2.5: `g-cloth` «Микрофибра». Hanging cloths must not cover the shelf below.
  - [x] `g-wash` «Шланг и ведро» under the window at x 2.85: hose hook at y 1.4, bucket place on the floor.
- [x] **3.7 Decorative red tool cabinet**, small, only where it hides nothing. It takes no items. Skip it if there is no room.
- [x] **3.8 Check:** every zone and sign is visible from the default camera and reacts to hover. Open drawers hide nothing needed.

## Stage 4. Car (`src/car.js`)

- [x] **4.1 Model**, about 4.2 long, 2.0 wide, 1.75 high, at x 4.7, z 1.3, nose to the player, turned slightly
  - [x] Rounded retro body in mint, cream roof, large round headlights, chrome bumpers, white-wall tyres, round mirrors, brown interior, roof rack, possum sticker on the rear window.
  - [x] No brand resemblance or logo.
  - [x] Keep bonnet, doors, roof and glass flat enough for dirt decals to lie on them without cutting through.
  - [x] Body paint is its own material, not a cached `paint()` colour, so its gloss can change.
- [x] **4.2 Floor behind the car**
  - [x] `behindCar(x,z)`: hidden if any point `(x+1.92t, z+2.42t)`, t from 0 to 1, is inside the car's footprint. This is the default camera's shadow of a 1.75 high box.
  - [x] `garageFits(x,z,r)` rejects: outside x −5.75…6.8 and z −3.6…4.8 (minus r); z below −2.85+r in front of the drawers (x −4.2…1.8); the car footprint plus r; `behindCar`.
  - [x] `garageFloor(x,z)` returns 0 everywhere.

## Stage 5. Items: 120 in 21 groups (`src/garageItems.js`)

Row format follows `bathGroups`: key, sign, titles, floor radius, half height, then seat layout. Order inside a group is seat order.

- [x] **5.1 Pegboard, 38**
  - [x] `g-wrench` 11: Рожковый ключ 1–5 (silver, growing size), Накидной ключ 1–4 (ringed ends, growing), Разводной ключ (large, red handle), Трубный ключ (red, massive, toothed jaw).
  - [x] `g-driver` 8: Крестовая отвёртка малая, средняя, большая (red-black); Плоская отвёртка малая, средняя, большая (yellow-black); Короткая отвёртка (thick orange); Длинная отвёртка (blue).
  - [x] `g-pliers` 5: Плоскогубцы (red grips), Длинногубцы (narrow, blue), Бокорезы (short, yellow), Клещи (round head), Переставные клещи (long blue, adjustable).
  - [x] `g-hammer` 4: Слесарный молоток (wooden handle), Молоток с гвоздодёром (red handle), Резиновая киянка (black), Деревянная киянка. Hung head up.
  - [x] `g-measure` 5: Рулетка (yellow), Металлическая линейка, Строительный уровень (green vials), Угольник, Штангенциркуль.
  - [x] `g-saw` 5: Ножовка по дереву (wooden handle), Ножовка по металлу (blue frame), Напильники (flat with red handle plus round, one item), Малярная кисть, Металлическая щётка.
- [x] **5.2 Drawers, 23**
  - [x] `g-fastener` 8, each a small pile as one item: Болты (silver hex heads), Гайки, Шайбы, Саморезы (black), Гвозди (long silver), Дюбели (red and orange), Шурупы (golden), Шплинты (bent).
  - [x] `g-socket` 8: Маленькие головки, Средние головки, Большие головки, Самые большие головки (pairs, clearly different sizes), Трещотка (red handle), Удлинители (short and long), Карданный переходник, Шестигранные ключи.
  - [x] `g-supply` 7: Изолента (black, blue and red rolls), Малярный скотч, Армированная лента, Стяжки, Наждачная бумага, Запасные лезвия (boxed), Клей.
- [x] **5.3 Tall rack, 27**
  - [x] `g-power` 5: Дрель (green), Шуруповёрт (yellow), Болгарка (blue), Лобзик (orange), Шлифмашинка. Show vents, buttons, chucks and rubber grips.
  - [x] `g-battery` 6: Аккумуляторы (two), Зарядная станция, Коробка со свёрлами, Кейс с битами (transparent), Коробка с насадками, Удлинитель на катушке.
  - [x] `g-fluid` 6: Моторное масло (gold canister, black cap), Антифриз (translucent, pink), Омыватель (clear, light blue), Тормозная жидкость (small white bottle), Универсальная смазка (blue can, thin tube), Силиконовая смазка (silver can).
  - [x] `g-part` 5: Воздушный фильтр (orange edge), Масляный фильтр, Свечи зажигания (box), Ремень генератора, Лампочки и предохранители.
  - [x] `g-heavy` 5: Домкрат (red), Автомобильный аккумулятор, Компрессор (black), Чемодан с инструментами, Буксировочный трос.
- [x] **5.4 Car care, 18**
  - [x] `g-care` 6: Автошампунь, Средство для стёкол, Полироль, Очиститель дисков, Уход за салоном, Автомобильный воск (tin). Six distinct shapes.
  - [x] `g-scrub` 6: Жёлтая губка (large, porous), Синяя губка, Щётка для колёс (long handle), Щётка для кузова, Водосгон, Варежка для мойки.
  - [x] `g-cloth` 4: Голубая, Жёлтая, Розовая, Серая микрофибра.
  - [x] `g-wash` 2: Ведро (metal handle), Шланг с распылителем (green, coiled).
- [x] **5.5 Wheels and clothes, 14**
  - [x] `g-wheel` 4: Колесо 1–4, with tread and metal disc.
  - [x] `g-tyrekit` 3: Насос с манометром, Баллонный ключ, Противооткатные упоры.
  - [x] `g-wear` 7: Комбинезон (blue), Кожаный фартук (brown), Красные перчатки, Жёлтые перчатки, Очки и наушники, Рабочие ботинки, Бейсболка.
- [x] **5.6 Two-shape items:** overalls, apron and the four cloths
  - [x] They lie crumpled when loose and hang straight when put away.
  - [x] `garageShelve` swaps the mesh. Do not keep the other shape as an invisible child: `poseItem` measures invisible meshes too.
- [x] **5.7 Merge meshes**
  - [x] Export `bake` from `src/yard.js`. Use it on each item visual and on static furniture. Pass a shinier material for metal tools.
  - [x] `bake` drops texture maps from opaque materials. Keep textured parts out of it or use transparent `label`/`plane`.
  - [x] Never bake moving parts into static furniture: drawers, lamp shade, car paint, dirt.
- [x] **5.8 Seats:** `garageShelve(it)` sets position, rotation and scale from the group row and `it.i`. No randomness, no dependence on collection order.
- [x] **5.9 Check:** group sizes sum to 120, titles are unique inside each group, and a screenshot with everything put away shows no overlaps.

## Stage 6. Starting mess

- [x] **6.1 Scatter**, modelled on `scatter` and `misplace` in `src/bathroom.js`
  - [x] About 20 items on wrong open shelves: rack, car-care cabinet, wheel shelf. At the front edge, `place:'shelf:<key>'`, never on their own shelf.
  - [x] 8 small items on the bench, `place:'counter'`.
  - [x] Голубая микрофибра on the bonnet and Жёлтая губка on the roof, `place:'car'`.
  - [x] About 90 on the floor, on a jittered grid filtered by `garageFits` and by distance to floor dirt. Assert there are enough grid points.
  - [x] Items on the car must not block washing: the tool gesture ignores items, so check the bonnet and roof jobs with the items still there.
- [x] **6.2 Poses:** `garagePose(it)`. Long tools lie flat; bottles may stand or lie; wheels lie flat; nothing balances on an edge.

## Stage 7. Cleaning: 32 jobs

- [x] **7.1 Extend `stain`** in `src/room.js` with an optional last argument `{name, steps, look, group}`. Existing calls keep their result.
- [x] **7.2 General dirt, 23**

  | Dirt | Count | Tool |
  |---|---|---|
  | Следы шин | 2 | 1 mop |
  | Следы обуви | 3 | 1 mop |
  | Масляное пятно | 2 | 5 broom, with granules in the effect |
  | Стружка | 3 | 5 broom |
  | Листья | 3 | 5 broom |
  | Мятая упаковка | 2 | 5 broom |
  | Пыль на полке | 3 | 7 duster |
  | Паутина | 2 | 7 duster |
  | Грязь на окне | 2 | 2 cloth |
  | Пятно на верстаке | 1 | 2 cloth |

  - [x] Each kind has its own recognisable look.
  - [x] Nothing lies in the hidden floor behind the car or under an open drawer.
- [x] **7.3 Car, 9**

  | Job | Steps |
  |---|---|
  | Листья у дворников | 5 |
  | Лобовое стекло | 2 |
  | Боковое стекло | 2 |
  | Капот | 6, 2 |
  | Двери | 6, 2 |
  | Крыша | 6, 2 |
  | Переднее колесо | 6 |
  | Заднее колесо | 6 |
  | Фары | 2 |

  - [x] Dirt decals are children of the car. Only sides visible to the default camera get dirt.
  - [x] After the sponge step foam stays; the cloth step removes it.
  - [x] Each finished body job makes the paint brighter and less rough. Restoring a save gives the same look.
- [x] **7.4 Task list groups:** «Вымыть пол», «Подмести», «Смахнуть пыль», «Протереть окно и верстак», «Помыть машину». A click selects the tool of the first unfinished job, using that job's current step.

## Stage 8. Yard and start screen

- [x] **8.1 Building**
  - [x] Add `src/garageHouse.js`: a small garage in the cottage's style (reuse its materials and roof approach), open gate, a hint of the mint car inside.
  - [x] Place it right of the house, near x 7.2, z −1. Move trees or birches that collide. Check where `pond` is.
  - [x] Keep the left side, near x −7.5, free for the future coop.
  - [x] Tall screens show only about ±5.3 units of width. There, move and scale the garage to the front lawn so house and garage are both visible.
- [x] **8.2 Click areas**
  - [x] `yard.resize()` returns a box per building; `placeHouse` places both buttons. Update all three callers.
  - [x] Button `#garageSpot`, `aria-label="Гараж"`. The id `garage` belongs to the card.
- [x] **8.3 Clouds**
  - [x] Card `#garage` in `src/page.html` with canvas and footer, like the others, and its own background gradient.
  - [x] `#lobby` stores which building is open. The house shows three clouds, the garage one, never together. `#house` then `#kitchen` must keep working for the old tests.
  - [x] The garage cloud floats above the garage. Moving the mouse from building to cloud must not open the house clouds.
  - [x] `showMenu` reopens the clouds of the building the player left.
  - [x] `approach` zooms toward the building being entered.
- [x] **8.4 Check** at 1360×852, 390×844 and 844×390, with mouse, touch and keyboard focus.

## Stage 9. Sound

- [x] **9.1 Materials:** map group keys to metal, wood, rubber, glass or plastic, cloth. Different `pick` and `place` sounds: metal ring, dull rubber thud, cloth rustle.
- [x] **9.2 Extra:** ratchet clicks for «Трещотка», heavier drawer slide, sweeping, lathering, duster flick.
- [x] **9.3 Ambience:** `audio.place('garage')` with leaves and distant birds, no rain. Leaving restores the yard sound. All volume sliders still work.

## Stage 10. Finish and decoration

- [ ] **10.1 Small motion:** a hung tool sways briefly on its hook; a wheel turns slightly while carried.
- [ ] **10.2 Atmosphere:** light grows slightly warmer with progress and stays compatible with the evening switch.
- [x] **10.3 Completion at 100%:** drawers close, and a 3D possum sleeps on a stack of clean towels on the bench. Also after loading a finished save. Reopening a drawer still works.
- [x] **10.4 Win dialog** shows «Гараж», time, 120 items and mistakes.
- [x] **10.5 Decoration:** vintage calendar, wall clock (`dial`), old radio, car poster, cactus on the sill, metal signs, toy car, key ring. None look like loose items or cover zones.
- [x] **10.6 Help text** in `setup()`: a garage version covering drawers, the tool panel, the car's sponge-then-cloth steps, and keys 1–6.

## Stage 11. Tests and acceptance

- [x] **11.1 `test_garage.py`**, modelled on `test_bath.py`
  - [x] Build the projection from the size instead of copying the kitchen's constants:

    ```python
    from math import sin, cos
    def projector(hx, hz, w=1360, h=852, top=16, bottom=125):
        yaw, pitch = .67, .515
        u = lambda x, y, z: cos(yaw)*x - sin(yaw)*z
        v = lambda x, y, z: cos(pitch)*y - sin(pitch)*(sin(yaw)*x + cos(yaw)*z)
        pts = [(x, y, z) for x in (-hx, hx) for z in (-hz, hz)
               for y in (-.59, 4.84 if x < 0 or z < 0 else 0)]
        us, vs = [u(*p) for p in pts], [v(*p) for p in pts]
        s = min((w-30)/(max(us)-min(us)), (h-top-bottom)/(max(vs)-min(vs)))
        cx = (max(us)+min(us))/2
        cy = (max(vs)+min(vs))/2 + (top-bottom)*.5/s
        return lambda x, y, z: (round(w/2+(u(x, y, z)-cx)*s), round(h/2-(v(x, y, z)-cy)*s))
    # projector(5.53, 4.65) reproduces test_kitchen.project; garage: projector(7.23, 5.25)
    ```
  - [x] Enter through `#garageSpot` and `#garage`. Check 120 items, 32 tasks, 6 visible tools, 0%.
  - [x] Put away all items with the pointer, in several passes, as the bath test does.
  - [x] One wrong drop adds exactly 7 seconds and one mistake.
  - [x] A closed drawer refuses its item without a penalty.
  - [x] Clicking empty floor causes no error (see 1.2).
  - [x] Reload after the sponge step: the job still needs only the cloth.
  - [x] Finish every job, reach 100%, check the win dialog, go home, reload, see «Готово».
  - [x] No page errors.
- [x] **11.2 Regression:** all older tests give the 0.1 results.
- [x] **11.3 Random start:** create the garage 50 times. No exception, and no floor item fails `garageFits` or overlaps another badly.
- [x] **11.4 Visual:** screenshots before and after cleaning, day and evening, desktop and phone, reviewed by eye.
- [x] **11.5 Performance:** compare with 0.1. If startup is noticeably slower, reduce model detail first, then consider building the garage on first entry with a stored preview.
- [x] **11.6 Line endings** unchanged in every edited file; new files are CRLF.
- [ ] **11.7 Hand over to the user to play.** Report what was done, what differs from this plan, and any failing test. Do not commit and do not start the coop.

## Out of scope

Chicken coop, changes to the three rooms, strict per-outline placement, real brands, new image or audio files.

## Progress log

| Date | Step | Note |
|---|---|---|
| 2026-12-24 | 0.1 | All five tests pass. Tree was clean. Startup 1.7-2.5 s; draw calls per frame: living 1318, kitchen 2396, bath 1800. Baseline kept in the session scratchpad. |
| 2026-12-24 | 1-9 | Done. All six test files pass; rooms match the baseline screenshots and saves; 50 garage starts without errors, 90 floor items each. Sound levels checked by script, not by ear. |
| 2026-12-24 | 3, 8 | Differs from plan: front rack posts at x .84 and top board at 4.35, lamp at y 5.07, calendar on the rear wall, kitchen cloud above the garage on wide screens, hover switches buildings only when the mouse rests. |
| 2026-12-24 | 10.1, 10.2 | Code is in; the motion and the warmer light were not judged by eye. Left unticked for the play test. |
| 2026-12-24 | 11 | Startup as in 0.1 (about 1.8 s warm, 3.0 s first run); draw calls of the rooms unchanged, garage 1120. Real phone not tried. 11.7 waits for the play test. |
| 2026-12-24 | tools | Asked by the user after stage 11: garage panel is now glove, industrial vacuum, solvent, pressure washer, sponge, cloth; mop, broom and duster are gone from the plan above. Oil takes solvent then washer, the car body sponge then washer; three patches of oil drops added (35 jobs). |
