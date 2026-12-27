varying float o;
uniform float ph, al;
uniform vec3 col;

void main() {
  float d = fract(ph - o);
  gl_FragColor = vec4(col, al * (.2 + .8 * pow(1. - d, 4.)));
}
