// appended to SCALE_GLSL
attribute float brightness;
uniform float px, opacity;
varying float v;

void main() {
  gl_Position = project(viewMatrix * vec4(pl(position), 1.));
  v = brightness * opacity;
  gl_PointSize = px * 1.6;
}
