varying vec3 o;

void main() {
  float d = length(gl_PointCoord - .5);
  gl_FragColor = vec4(o * smoothstep(.5, .1, d), 1.);
}
