varying float v;

void main() {
  gl_FragColor = vec4(vec3(.62, .55, .48) * v * .75, 1.);
}
