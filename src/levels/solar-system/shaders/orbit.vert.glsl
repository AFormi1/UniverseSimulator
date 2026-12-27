// appended to SCALE_GLSL
attribute float f;
varying float o;

void main() {
  o = f;
  gl_Position = projectionMatrix * viewMatrix * vec4(pl(position), 1.);
}
