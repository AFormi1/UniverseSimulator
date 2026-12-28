import { LinearSRGBColorSpace, WebGLRenderer } from 'three';
import { sharedUniforms } from './shared-uniforms';

export function createRenderer(canvas: HTMLCanvasElement): WebGLRenderer {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x08070b);
  renderer.outputColorSpace = LinearSRGBColorSpace;
  return renderer;
}

export function resizeRenderer(renderer: WebGLRenderer, width: number, height: number): void {
  renderer.setSize(width, height, false);
  sharedUniforms.px.value = renderer.getPixelRatio();
}
