# Garage car: new body and real shine

Approved in chat on 2026-12-24.

## Intent

The car reads as a stack of rounded boxes. It should read as a car at a glance, and washing it should visibly make it shine.

## Approaches

- **A, chosen:** build the body from a side profile (wheel arches, sloped bonnet, raked glass, round roof) extruded in code. Real silhouette; dirt has to be refitted to curved panels.
- **B:** add arches and details to the current boxes. Cheaper, silhouette stays toy-like.
- **Rejected:** a downloaded 3D model. It needs a file and a licence and makes `index.html` heavier.

## Design

- Mint retro sedan with three volumes: bonnet, cabin, boot. No resemblance to a real make, no logo.
- Fenders, round headlights, tail lights, grille, bumpers, mirrors, door seams and handles, wipers, number plate, white-wall wheels, interior seen through the glass, possum sticker.
- Clear-coat paint with reflections on the car only; glossy chrome and glass.
- A surface shines where it is washed. When the whole car is done, a band of light runs over it once. No lasting sparkles.

## Constraints

- Same place, footprint (about 4.2 by 2.0) and height (1.75 or less): floor layout and `inCar` depend on them.
- Twelve car parts, every one sponge then washer, washed by hand: hold the tool and rub. Mud and foam come and go gradually over the whole surface. Older saves carry over.
- The cloth on the bonnet and the sponge on the roof stay on the car.
- Code only, no new asset files.

## Checks

1. Build, then screenshots dirty and clean, day and evening: it looks like a car, dirt lies on the panels, the shine is visible.
2. `test_garage.py` passes.
