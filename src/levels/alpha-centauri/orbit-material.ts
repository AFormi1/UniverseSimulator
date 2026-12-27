import { Color, type ShaderMaterial } from 'three';
import { createMaterial, GLOW_OPTIONS } from '../../engine/materials';

const VERTEX_SHADER = `
void main() {
  gl_Position = project(modelViewMatrix * vec4(position, 1.));
}
`;

const FRAGMENT_SHADER = `
uniform vec3 color;

void main() {
  gl_FragColor = vec4(color * .45, 1.);
}
`;

export const createOrbitMaterial = (color: string): ShaderMaterial =>
  createMaterial(
    VERTEX_SHADER,
    FRAGMENT_SHADER,
    // the renderer writes colours as they are
    { color: { value: new Color().setStyle(color, 'srgb-linear') } },
    GLOW_OPTIONS,
  );
