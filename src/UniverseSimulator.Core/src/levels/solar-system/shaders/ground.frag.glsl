uniform vec3 ls, groundNight, groundDay;
varying vec3 q;

void main() {
  vec3 dir = normalize(q);
  float a = atan(dir.z, dir.x);
  // low hills
  float hill = .008 + .006 * sin(a * 5. + 1.) + .004 * sin(a * 13.) + .002 * sin(a * 31. + 2.);
  float cover = smoothstep(hill + .002, hill - .001, dir.y);
  if (cover < .01) discard;
  vec3 col = mix(groundNight, groundDay, smoothstep(-.15, .3, ls.y));
  gl_FragColor = vec4(col * (1. + .5 * exp(dir.y * 8.)), cover);
}
