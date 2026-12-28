varying vec3 q;

void main() {
  q = position;
  gl_Position = project(viewMatrix * modelMatrix * vec4(position, 1.));
}
