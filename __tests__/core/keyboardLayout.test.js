// created by Lakshit Desai
const { keyboardScrollOffset } = require('../../src/utils/keyboardLayout');

const window = {
  inputY: 600,
  inputHeight: 48,
  viewportY: 44,
  viewportHeight: 760,
  keyboardTop: 500,
  scrollOffset: 0,
};
test('a field covered by the keyboard scrolls above it with breathing room', () => {
  expect(keyboardScrollOffset(window)).toBe(172);
});
test('a resized Android viewport does not count keyboard height twice', () => {
  expect(keyboardScrollOffset({ ...window, viewportHeight: 456 })).toBe(172);
});
test('visible fields keep the current scroll position', () => {
  expect(
    keyboardScrollOffset({ ...window, inputY: 300, scrollOffset: 100 }),
  ).toBe(100);
});
test('a focused field above the scroll viewport is revealed without negative scrolling', () => {
  expect(
    keyboardScrollOffset({ ...window, inputY: 10, scrollOffset: 200 }),
  ).toBe(142);
  expect(keyboardScrollOffset({ ...window, inputY: 10, scrollOffset: 0 })).toBe(
    0,
  );
});
test('a fixed header still bounds visibility when the keyboard is closed', () => {
  expect(
    keyboardScrollOffset({ ...window, keyboardTop: Infinity, inputY: 790 }),
  ).toBe(58);
});
