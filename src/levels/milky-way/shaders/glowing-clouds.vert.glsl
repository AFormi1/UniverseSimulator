// radius
attribute float s;
uniform float viewHeight, px;
varying float v;

// larger clouds would show that they are flat
const float MAX_SIZE = 22.;

void main() {
  gl_Position = project(modelViewMatrix * vec4(position, 1.));
  float size = s * projectionMatrix[1][1] * viewHeight / max(gl_Position.w, 1e-6) / px;
  v = 1. - smoothstep(MAX_SIZE * .5, MAX_SIZE, size);
  gl_PointSize = px * clamp(size, 2.5, MAX_SIZE);
}
