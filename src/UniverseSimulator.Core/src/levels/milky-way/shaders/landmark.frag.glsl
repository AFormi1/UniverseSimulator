// appended to noise.glsl
uniform vec3 color;
uniform float seed, visibility, playTime;
// see LANDMARK_LOOKS
uniform int look;
varying vec2 p;
varying float smallness;
// from the camera, in radii of the landmark
varying vec3 middle, sightEnd;
// only for a pulsar: angle between the axis and the beams, radians per second, how fast a beam widens
uniform float beamTilt, beamSpeed, beamWidth;
// see PULSAR_SURROUNDINGS
uniform int surroundings;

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

// how much light a soft ball adds along the line of sight, place is relative to the middle of the landmark
float softBall(vec3 place, float width) {
  vec3 sight = normalize(sightEnd), toBall = middle + place;
  vec3 off = toBall - sight * dot(toBall, sight);
  return exp(-dot(off, off) / (width * width));
}

// a cone of light from the middle outwards, dazzling for those who look right into it
float beamLight(vec3 direction, float width, float reach) {
  float sum = 0.;
  for (int i = 0; i < 40; i++) {
    float share = (float(i) + .5) / 40., along = share * share * reach, thickness = .016 + along * width;
    sum += softBall(direction * along, thickness) * smoothstep(reach, 0., along) * share / thickness;
  }
  // light goes mostly forwards
  float towardsUs = .5 - .5 * dot(direction, normalize(middle));
  return sum * reach / 20. * mix(.25, .75, towardsUs);
}

// hot gas blown out around the equator, with a jet along the axis
vec3 windNebula(vec3 axis, vec3 side, vec3 up) {
  float ring = 0.;
  for (int i = 0; i < 36; i++) {
    float angle = float(i) / 36. * 6.2832;
    ring += softBall((side * cos(angle) + up * sin(angle)) * .62, .1);
  }
  return vec3(.45, .5, 1.) * (ring * .055 + (beamLight(axis, .05, 1.) + beamLight(-axis, .05, 1.)) * .22);
}

// the closed lines of a magnetic field around its axis
float fieldLines(vec3 axis) {
  vec3 sight = normalize(sightEnd);
  float nearest = dot(middle, sight), sum = 0.;
  for (int i = 0; i < 48; i++) {
    vec3 place = sight * (nearest + ((float(i) + .5) / 48. * 2. - 1.) * 1.2) - middle;
    float r = length(place), along = dot(place, axis) / max(r, 1e-4);
    float size = r / max(1. - along * along, .02), offInner = (size - .5) / .05, offOuter = (size - 1.05) / .09;
    sum += exp(-offInner * offInner) + .6 * exp(-offOuter * offOuter);
  }
  return sum * .05;
}

// three planets, far too large and close
vec3 pulsarPlanets(vec3 axis, vec3 side, vec3 up) {
  vec3 sight = normalize(sightEnd), sum = vec3(0.);
  float slope = dot(sight, axis);
  vec3 crossing = sight * dot(middle, axis) / (abs(slope) < .02 ? .02 : slope) - middle;
  for (int i = 0; i < 3; i++) {
    float orbit = .42 + .27 * float(i), angle = playTime * .5 / orbit + float(i) * 2.1;
    float offOrbit = (length(crossing) - orbit) / .012;
    sum += vec3(.12) * exp(-offOrbit * offOrbit);
    sum += vec3(1., .8, .6) * softBall((side * cos(angle) + up * sin(angle)) * orbit, .035);
  }
  return sum;
}

// Two beams from the magnetic poles sweep around like those of a lighthouse, because the poles are not on the axis the
// star turns around. They have a direction in space, so the camera can look right into them, best while the time is paused. Much slower than in reality.
vec3 pulsar(float d) {
  mat3 toView = mat3(viewMatrix);
  vec3 axis = normalize(vec3(sin(seed), 1.4, cos(seed * 1.7)));
  vec3 side = normalize(cross(axis, vec3(0., 0., 1.))), up = cross(axis, side);
  float turn = playTime * beamSpeed + seed;
  vec3 beam = toView * (axis * cos(beamTilt) + (side * cos(turn) + up * sin(turn)) * sin(beamTilt));
  axis = toView * axis;
  side = toView * side;
  up = toView * up;
  vec3 light = color * (beamLight(beam, beamWidth, 1.6) + beamLight(-beam, beamWidth, 1.6));
  if (surroundings == 1) light += windNebula(axis, side, up);
  else if (surroundings == 2) light += pulsarPlanets(axis, side, up);
  else if (surroundings == 3) light += color * fieldLines(beam) * (.8 + .3 * sin(playTime * 7.) * sin(playTime * 2.3));
  return light + color * .014 / (d * d + .012) * smoothstep(1.5, .2, d) + vec3(1.) * smoothstep(.07, .02, d);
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
