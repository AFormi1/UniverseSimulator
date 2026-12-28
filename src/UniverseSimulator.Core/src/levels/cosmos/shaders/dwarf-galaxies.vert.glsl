attribute vec3 c;
// luminosity goes from 0 for the faintest to 1
attribute float radius, luminosity;
uniform float px;
varying vec3 o;

// points per unit of size over distance, about the height of a screen
const float SCREEN_POINTS = 1800.;
const float MAX_SIZE = 40.;

void main() {
  vec4 place = modelViewMatrix * vec4(position, 1.);
  gl_Position = project(place);
  float smallest = 2. + 3. * luminosity;
  float size = clamp(radius * 3. * SCREEN_POINTS / length(place.xyz), smallest, MAX_SIZE);
  // a larger picture spreads the same light
  o = c * mix(.35, 1., luminosity) * max(.1, smallest / size);
  gl_PointSize = px * size;
}
