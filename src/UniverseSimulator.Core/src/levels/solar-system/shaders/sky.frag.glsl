// direction to the Sun at the place
uniform vec3 ls;
uniform vec3 airTop, airLow, airDusk, airNight;
varying vec3 q;

void main() {
  vec3 dir = normalize(q);
  float h = max(dir.y, 0.);
  float day = smoothstep(-.1, .2, ls.y);
  float dusk = smoothstep(-.3, -.02, ls.y) * (1. - smoothstep(.05, .35, ls.y));
  float towardsSun = max(dot(normalize(dir.xz + 1e-5), normalize(ls.xz + 1e-5)), 0.);
  // darker than in reality, so that the stars stay visible by day
  vec3 col = mix(airTop, airLow, exp(-4. * h)) * day;
  col += airDusk * dusk * exp(-6. * h) * (.25 + .75 * towardsSun * towardsSun);
  col += airNight * exp(-3. * h);
  gl_FragColor = vec4(col, 1.);
}
