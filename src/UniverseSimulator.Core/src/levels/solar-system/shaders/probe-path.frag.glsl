varying float o;
uniform float day;
uniform vec3 col;

void main() {
  float flown = step(o, day);
  // the way behind the probe fades a little toward the start
  float age = clamp((day - o) / max(day, 1.), 0., 1.);
  gl_FragColor = vec4(col, mix(.16, mix(1., .5, age), flown));
}
