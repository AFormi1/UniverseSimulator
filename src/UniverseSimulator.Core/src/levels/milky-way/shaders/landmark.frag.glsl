// appended to noise.glsl
uniform vec3 color;
uniform float seed, visibility, time;
// see LANDMARK_LOOKS
uniform int look;
varying vec2 p;
varying float smallness;

vec3 star(float d) {
  return color * (.035 / (d * d + .012)) * smoothstep(1.6, .3, d) + vec3(1.) * smoothstep(.16, .06, d);
}

vec3 nebula(float d) {
  vec3 q = vec3(p * 1.5, seed);
  vec3 warp = vec3(fbm(q + 3.1), fbm(q + 8.7), 0.) - .5;
  float cloud = fbm(q + warp * 2.4), wisps = 1. - abs(2. * fbm(q * 2.1 + warp * 3.) - 1.);
  float shape = smoothstep(1.35, .15, d + (cloud - .5) * 1.5);
  vec3 tint = mix(color, vec3(.45, .62, 1.), smoothstep(.35, .7, fbm(q * 1.3 + 20.)) * .55);
  vec3 glow = tint * shape * (cloud * cloud * 1.7 + pow(wisps, 5.) * .5);
  return glow + color * .16 * exp(-7. * d * d);
}

// one star per grid cell, at most as many as fit the falling density
vec3 stars(float d, float cells, float density) {
  vec3 sum = vec3(0.);
  for (int layer = 0; layer < 3; layer++) {
    vec2 grid = p * cells * (1. + .37 * float(layer)) + seed + float(layer) * 5.3, cell = floor(grid);
    float chance = h3(vec3(cell, 1. + float(layer))), brightness = h3(vec3(cell, 4. + float(layer)));
    vec2 place = vec2(h3(vec3(cell, 7.)), h3(vec3(cell, 9.))) * .6 + .2;
    float off = length(fract(grid) - place);
    sum += step(chance, density) * mix(color, vec3(1.), brightness * .6) * (.25 + brightness) * smoothstep(.2, .02, off);
  }
  return sum;
}

vec3 blackHole(float d) {
  float offRing = (d - .42) / .07, offDisc = p.y / .055;
  float ring = exp(-offRing * offRing) * (.7 - .35 * p.x / max(d, .01));
  float disc = exp(-offDisc * offDisc) * smoothstep(1.35, .4, abs(p.x)) * (.8 - .3 * p.x);
  // the disc passes in front of the shadow, its far side is bent around it as the ring
  float shadow = smoothstep(.27, .36, d);
  return color * ((ring + .1 * exp(-2.5 * d)) * shadow + disc * .7);
}

// a torn shell, brighter at its edge
vec3 supernovaRemnant(float d) {
  vec3 q = vec3(p * 2.2, seed);
  vec3 warp = vec3(fbm(q + 3.1), fbm(q + 8.7), 0.) - .5;
  float edge = d + (fbm(q * .8 + 14.) - .5) * .5, offShell = (edge - .8) / .16;
  float shell = exp(-offShell * offShell), inside = smoothstep(.95, .5, edge);
  float threads = max(0., 1. - abs(2. * fbm(q * 2.4 + warp * 4.) - 1.) * 2.2);
  vec3 tint = mix(color, vec3(.5, .7, 1.), smoothstep(.4, .65, fbm(q + 30.)));
  return tint * (shell * (.25 + 1.5 * threads * threads) + inside * (.08 + .5 * threads * threads * threads));
}

// two beams that sweep around like those of a lighthouse, much slower than in reality
vec3 pulsar(float d) {
  float turn = time * 1.6 + seed;
  // the beam is seen from the side, so it gets shorter while it points towards us or away
  vec2 beam = vec2(cos(turn) * .9, .45 + .12 * sin(turn));
  float reach = length(beam);
  vec2 axis = beam / reach;
  float along = abs(dot(p, axis)), off = abs(dot(p, vec2(-axis.y, axis.x)));
  float width = .02 + along * .11, cone = off / width;
  float light = exp(-cone * cone) * smoothstep(1.6 * reach, 0., along) * .9;
  // brightest when a beam sweeps over us
  float flash = pow(max(0., abs(sin(turn))), 24.);
  return color * light + color * (.012 + .03 * flash) / (d * d + .012) * smoothstep(1.5, .2, d) + vec3(1.) * smoothstep(.09, .03, d);
}

vec3 planetaryNebula(float d) {
  vec3 q = vec3(p * 2., seed);
  // slightly oval, each one tilted differently
  float tilt = seed * 1.7;
  vec2 turned = vec2(p.x * cos(tilt) + p.y * sin(tilt), p.y * cos(tilt) - p.x * sin(tilt));
  float r = length(turned * vec2(1., 1.25)) + (fbm(q) - .5) * .22;
  float offRing = (r - .68) / .2, offRim = (r - .92) / .15, grain = .6 + .8 * fbm(q * 3.);
  vec3 light = color * (exp(-offRing * offRing) + .3 * smoothstep(.8, .2, r)) * .75;
  light += vec3(1., .38, .25) * exp(-offRim * offRim) * .6;
  return light * grain + vec3(.85, .92, 1.) * smoothstep(.05, .015, d);
}

void main() {
  float d = length(p);
  vec3 light;
  if (look == 0) light = star(d);
  else if (look == 1) light = nebula(d) + stars(d, 9., .1 * smoothstep(1.2, 0., d));
  else if (look == 2) light = stars(d, 7., .5 * exp(-2.2 * d * d)) * 1.3 + color * .12 * exp(-4. * d * d);
  else if (look == 3) light = stars(d, 34., .95 * exp(-2.6 * d)) * .8 + color * (.75 * exp(-7. * d) + .16 * exp(-3. * d * d));
  else if (look == 4) light = blackHole(d);
  else if (look == 6) light = color * sqrt(max(0., 1. - d * d)) * smoothstep(1., .96, d);
  else if (look == 7) light = color * exp(-4.5 * d) + vec3(.4) * exp(-14. * d);
  else if (look == 8) light = supernovaRemnant(d);
  else if (look == 9) light = pulsar(d);
  else if (look == 10) light = planetaryNebula(d);
  else light = nebula(d * mix(.8, 1.3, abs(p.y))) * .55 + stars(d, 40., .35 * exp(-2.5 * d * d)) * .5 + color * .22 * exp(-4. * d * d);
  vec3 point = color * exp(-7. * d * d) * .8 + vec3(.5) * exp(-30. * d * d);
  gl_FragColor = vec4(mix(light * smoothstep(1.7, 1.2, d), point, smallness) * visibility, 1.);
}
