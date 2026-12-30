# Hammer Throw Rally

**[Play in your browser](https://crapthings.github.io/hammer-throw-rally/)** · [Watch the 8-second trailer](https://crapthings.github.io/hammer-throw-rally/hammer-throw-8s-en.mp4) · [Follow @crapthings on X](https://x.com/crapthings)

Throw the hammer. Sometimes it throws you.

How many throws will it take you to land your hammer on the green **1,200 meters** down a riverside course? Skim the track for coins, bounce off trampolines, or aim high to catch a rocket. If you sail past the flag, the camera turns with you so you can line up a softer return throw.

[![Sixteen moments from Hammer Throw Rally, including a lightning charge, an airborne athlete, a rocket boost, a midair rescue, and a finish-line celebration](promo/hammer-throw-4x4.png)](https://crapthings.github.io/hammer-throw-rally/)

## How to play

| Action | Control |
| --- | --- |
| Aim | Move the mouse up or down. |
| Charge and throw | Hold the left mouse button, then release. |
| Kick upward | Press **Space** when the chain goes taut. You get one kick per flight. |
| Skip the rescue replay | Press **Space** during slow motion. |
| Pause or restart | Press **Esc** to open the pause menu. |

**Listen for the chime.** Release on cue for a faster throw. Below 150% power, good timing also makes it less likely that the hammer will pull you along. At 150% and above, be ready to kick.

The dotted arc predicts your first landing. Leave room for the bounce and roll, especially near the flag. Stop within 4 m of the flag for **Good (+200)**, within 2 m for **Great (+500)**, or sink the hammer for **Perfect (+1,000)**. Only the best applicable bonus counts. Your fewest throws and highest score are saved separately in this browser.

Choose English or Simplified Chinese in **Settings**, where you can also adjust music and sound effects.

## Run locally

Use Node.js 24 and pnpm 12. The game assets are included. No API key is needed to play or build the game.

```sh
git clone https://github.com/crapthings/hammer-throw-rally.git
cd hammer-throw-rally
pnpm install --frozen-lockfile
pnpm dev
```

To test a production build, run `pnpm build` followed by `pnpm preview`. The [GitHub Pages workflow](.github/workflows/pages.yml) builds and deploys pushes to `main`.

## Explore the code

- [Game loop](src/game.js) and [charge timing](src/charge.js) handle throws, collisions, and scoring.
- [Scene](src/scene.js) combines PixiJS scenery with Pixi3D models. [Ragdoll physics](src/ragdoll.js) uses Rapier when the athlete goes airborne.
- [Riverbank](src/riverbank.js), [landmarks](src/landmarks.js), and [railway](src/railway.js) draw the parallax course.
- [React](src/main.jsx) handles the menus and [results](src/finish.jsx). [Zustand](src/settings-store.js) stores preferences.

To test a particular flight animation, press **U** during play and select a mode. Choose **Normal odds** to restore the usual odds.

## Credits and license

Created by [@crapthings](https://x.com/crapthings). Share your best throw on X or [report a bug on GitHub](https://github.com/crapthings/hammer-throw-rally/issues).

The source code is available under the [ISC License](LICENSE). Third-party sound effects remain subject to their original terms. See the [Pixabay Content License](https://pixabay.com/service/license-summary/).
