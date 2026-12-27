attribute vec3 c;
// magnitude at a distance of one unit
attribute float m;
uniform float px;
varying vec3 o;

void main() {
  vec4 place = modelViewMatrix * vec4(position, 1.);
  gl_Position = project(place);
  float magnitude = m + 2.171 * log(max(length(place.xyz), 1e-6));
  // compressed, a screen cannot show the true range
  float brightness = exp(-.34 * (magnitude - 2.5));
  o = c * min(1., brightness);
  gl_PointSize = px * clamp(1.4 * sqrt(brightness) + .8, 1.2, 9.);
}
