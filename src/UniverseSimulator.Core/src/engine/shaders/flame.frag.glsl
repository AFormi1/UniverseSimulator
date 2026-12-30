// appended to noise.glsl
varying vec3 n, w, q;
uniform float power, boost, time;
// 1 for the hot core, 0 for the wide plume around it
uniform float heat;

void main() {
  // from 0 at the nozzle to 1 at the tip
  float along = clamp(q.z, 0., 1.);
  // brightest where the line of sight goes through the middle, so the outline is soft
  float inside = abs(dot(normalize(n), normalize(w)));
  float soft = smoothstep(0., mix(.95, .7, heat), inside);
  soft *= mix(soft, 1., heat);

  // streaks that are blown towards the tip
  float streaks = fbm(vec3(q.xy * 7., along * 5. - time * 16.));
  float flicker = .86 + .14 * ns(vec3(time * 23., heat * 9., 1.));
  // the bright knots in the jet of a strong engine
  float knots = .5 + .5 * cos(along * 34. - .6);
  knots *= knots * knots * (1. - along) * power;

  float fade = 1. - smoothstep(.05, 1., along + (streaks - .5) * .5);
  vec3 plume = mix(vec3(.16, .34, 1.), vec3(.62, .22, 1.), along);
  plume = mix(plume, mix(vec3(1., .5, .2), vec3(1., .16, .4), along), boost * .75);
  vec3 core = mix(vec3(.72, .92, 1.), vec3(1., .93, .78), boost);
  vec3 color = mix(plume * (.55 + .9 * streaks), core * (.8 + 1.5 * knots), heat);
  gl_FragColor = vec4(color * soft * fade * flicker * (.35 + .9 * power), 1.);
}
