uniform float al;
uniform vec3 col;

void main() {
  gl_FragColor = vec4(col * al, 1.);
}
