// ORBITFALL entry point: wires the canvas, input, sound and world together
// and runs the frame loop. With a ?shot= URL parameter it instead stages a
// frozen screenshot scene (see shots.js) and renders that.

import { World } from './world.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { draw } from './render.js';
import { makeRandom } from './random.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || (Date.now() % 2147483647);
const random = makeRandom(seed);
const sfx = new SoundBank();
const input = new Input(canvas);
const world = new World(random, sfx);

const shot = params.get('shot');
if (shot) stageShot(world, shot);

// Audio may only start after a user gesture.
window.addEventListener('pointerdown', () => sfx.ensure(), { passive: true });
window.addEventListener('keydown', () => sfx.ensure());

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (shot) {
    draw(ctx, world); // frozen scene: render only, never simulate
  } else {
    if (world.mode === 'title' && (input.clicked || input.pressed.has('Space') || input.pressed.has('Enter'))) {
      world.startGame();
    } else if (world.mode === 'over' && (input.clicked || input.pressed.has('KeyR') || input.pressed.has('Space') || input.pressed.has('Enter'))) {
      world.startGame();
    }
    if (world.mode === 'play' && (input.pressed.has('KeyP') || input.pressed.has('Escape'))) {
      world.paused = !world.paused;
    }
    if (input.pressed.has('KeyM')) sfx.setMuted(!sfx.muted);
    world.update(dt, input);
    draw(ctx, world);
  }
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
