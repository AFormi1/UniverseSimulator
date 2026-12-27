attribute float m;
attribute vec3 c;
uniform float px;
varying vec3 o;

void main() {
  o = c * min(1., m);
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
  gl_PointSize = px * max(1.1, m * 1.9);
}
