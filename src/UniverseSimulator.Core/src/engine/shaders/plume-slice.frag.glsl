// appended to noise.glsl
varying vec3 q;
uniform float power, boost, time;

// the same as sliceRadius in ship-model.ts
float sliceRadius(float along) {
  return .95 * (1. - .6 * along);
}

// one of many slices across the jet, they give it a body when it is seen from behind
void main() {
  float along = q.z, d = length(q.xy) / sliceRadius(along);
  if (d > 1.) discard;
  float rim = 1. - d;
  float swirl = ns(vec3(q.xy * 5., along * 6. - time * 14.));
  float flicker = .92 + .08 * sin(time * 41.) * sin(time * 27.);
  vec3 halo = mix(mix(vec3(.12, .36, 1.), vec3(.5, .2, 1.), along), vec3(1., .36, .2), boost * .8);
  vec3 core = mix(vec3(.7, .92, 1.), vec3(1., .92, .75), boost);
  float hot = smoothstep(.5, .1, d);
  // the slice in the nozzle itself is as bright as many of the others
  float strength = along < .01 ? .75 : .15 * (1. - along);
  gl_FragColor = vec4((halo * rim * rim * (.5 + swirl) + core * hot) * strength * power * flicker, 1.);
}
