import test from 'node:test';
import assert from 'node:assert/strict';
import {watchScroll} from '../src/fade-chrome.js';

// Minimal document/window doubles: the module only touches body.classList and scroll events.
const fakeDom = () => {
  const listeners = new Map();
  const body = { classList: {
    classes: new Set(),
    add(c) { this.classes.add(c); },
    remove(c) { this.classes.delete(c); },
    contains(c) { return this.classes.has(c); },
  } };
  const win = {
    addEventListener(type, fn, opts) { listeners.set(type, { fn, opts }); },
    removeEventListener(type, fn, opts) { if (listeners.get(type)?.fn === fn) listeners.delete(type); },
    scroll() { listeners.get('scroll')?.fn(); },
  };
  return { body, win, listeners };
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

test('scroll marks the body as scrolling and idle removes it after the delay', async () => {
  const { body, win } = fakeDom();
  const stop = watchScroll({ body }, win, 40);
  assert.equal(body.classList.contains('scrolling'), false, 'idle at load');
  win.scroll();
  assert.equal(body.classList.contains('scrolling'), true, 'solid while scrolling');
  await sleep(20);
  win.scroll();
  await sleep(25);
  assert.equal(body.classList.contains('scrolling'), true, 'repeated scrolls keep it solid');
  await sleep(50);
  assert.equal(body.classList.contains('scrolling'), false, 'fades back once still');
  stop();
});

test('the listener captures nested scroll boxes and cleanup restores a clean body', async () => {
  const { body, win, listeners } = fakeDom();
  const stop = watchScroll({ body }, win, 30);
  assert.equal(listeners.get('scroll').opts.capture, true, 'capture phase catches non-bubbling scrolls');
  assert.equal(listeners.get('scroll').opts.passive, true, 'passive listener never blocks scrolling');
  win.scroll();
  stop();
  assert.equal(body.classList.contains('scrolling'), false, 'cleanup clears the class');
  await sleep(45);
  assert.equal(body.classList.contains('scrolling'), false, 'a pending idle timer cannot re-fire');
  assert.equal(listeners.size, 0, 'listener removed');
});
