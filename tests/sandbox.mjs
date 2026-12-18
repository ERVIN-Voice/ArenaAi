// WebGL-facing smoke test with a minimal renderer stub; no browser or GPU needed.
import { JSDOM } from 'jsdom';
import fs from 'node:fs';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const dom = new JSDOM(html, { url: 'http://localhost/', pretendToBeVisual: true });
const { window } = dom;
const calls = { draws: 0, buffers: 0 };
const gl = {
  VERTEX_SHADER: 1, FRAGMENT_SHADER: 2, COMPILE_STATUS: 3, LINK_STATUS: 4,
  ARRAY_BUFFER: 5, STATIC_DRAW: 6, DEPTH_TEST: 7, LEQUAL: 8, BLEND: 9,
  SRC_ALPHA: 10, ONE_MINUS_SRC_ALPHA: 11, FLOAT: 12, TRIANGLES: 13,
  COLOR_BUFFER_BIT: 1, DEPTH_BUFFER_BIT: 2,
  createShader: () => ({}), shaderSource() {}, compileShader() {}, getShaderParameter: () => true,
  getShaderInfoLog: () => '', createProgram: () => ({}), attachShader() {}, linkProgram() {},
  getProgramParameter: () => true, getProgramInfoLog: () => '', getAttribLocation: (_, name) => ({ aPosition: 0, aNormal: 1, aColor: 2 })[name],
  getUniformLocation: (_, name) => ({ name }), createBuffer: () => { calls.buffers++; return {}; },
  bindBuffer() {}, bufferData() {}, viewport() {}, enable() {}, depthFunc() {}, blendFunc() {},
  clearColor() {}, useProgram() {}, uniform3fv() {}, uniform1f() {}, uniformMatrix4fv() {},
  enableVertexAttribArray() {}, vertexAttribPointer() {}, uniformMatrix3fv() {}, clear() {}, drawArrays() { calls.draws++; },
};
window.HTMLCanvasElement.prototype.getContext = function (type) { return type === 'webgl' ? gl : null; };
window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
window.scrollTo = () => {};
let raf;
const now = 1000;
globalThis.window = window;
globalThis.document = window.document;
globalThis.localStorage = window.localStorage;
globalThis.innerWidth = 1280;
globalThis.innerHeight = 720;
globalThis.devicePixelRatio = 1;
globalThis.requestAnimationFrame = (callback) => { raf = callback; return 1; };
globalThis.performance = { now: () => now };
globalThis.matchMedia = window.matchMedia;

await import('../src/sandbox.js?test=sandbox');
const game = window.__eldglint;
const assert = (condition, message) => { if (!condition) throw new Error(message); };
assert(game && game.pylons.length === 3, 'creates the island and three rune obelisks');
assert(game.scene.length > 60 && calls.buffers > 0, 'builds a procedurally batched 3D scene');
window.document.getElementById('enterWorld').click();
assert(!window.document.getElementById('intro').classList.contains('active'), 'enters the world');
game.selectSpell('frost');
assert(window.document.querySelector('.spell[data-spell="frost"]').classList.contains('active'), 'selects the frost spell');
game.activate(0, 'frost');
assert(game.activePylons === 1, 'matching elemental rune wakes its obelisk');
game.activate(1, 'ember');
assert(game.activePylons === 1, 'wrong element does not wake a rune');
const mana = game.player.mana;
game.player.castCooldown = 0;
game.cast();
assert(game.player.mana < mana, 'casting spends mana');
assert(typeof raf === 'function', 'starts a render loop');
raf(now + 16);
assert(calls.draws > 150, `renders the scene (draw calls: ${calls.draws})`);
console.log(`✅ SANDBOX OK — ${game.scene.length} scene meshes, ${calls.draws} draw calls, ${calls.buffers} GPU buffers`);
