// appended to SCALE_GLSL
uniform float r;

void main() {
  gl_Position = project(viewMatrix * vec4(pl(position * r), 1.));
}
