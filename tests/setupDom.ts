import { JSDOM } from 'jsdom';

export const testDom = new JSDOM(
  '<!doctype html><html><body><div id="root"></div></body></html>',
  {
    url: 'http://localhost:3000/',
  }
);

Object.defineProperty(globalThis, 'window', {
  value: testDom.window,
  configurable: true,
});
Object.defineProperty(globalThis, 'document', {
  value: testDom.window.document,
  configurable: true,
});
Object.defineProperty(globalThis, 'navigator', {
  value: testDom.window.navigator,
  configurable: true,
});
Object.defineProperty(globalThis, 'HTMLElement', {
  value: testDom.window.HTMLElement,
  configurable: true,
});
Object.defineProperty(globalThis, 'HTMLButtonElement', {
  value: testDom.window.HTMLButtonElement,
  configurable: true,
});
Object.defineProperty(globalThis, 'Node', {
  value: testDom.window.Node,
  configurable: true,
});
Object.defineProperty(globalThis, 'Element', {
  value: testDom.window.Element,
  configurable: true,
});
Object.defineProperty(globalThis, 'localStorage', {
  value: testDom.window.localStorage,
  configurable: true,
});

testDom.window.scrollTo = () => {};
testDom.window.HTMLCanvasElement.prototype.getContext = (() => null) as never;
