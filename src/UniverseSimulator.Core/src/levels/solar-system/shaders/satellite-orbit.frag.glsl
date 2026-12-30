varying float o;
varying vec3 seen;
uniform float al, planetRadius;
uniform vec3 col, planet;

void main() {
  float distance = length(seen);
  vec3 direction = seen / distance;
  float middle = dot(planet, direction);
  vec3 offset = planet - middle * direction;
  if (middle > 0. && middle < distance && dot(offset, offset) < planetRadius * planetRadius) discard;
  // the glowing trail
  float behind = fract(-o);
  gl_FragColor = vec4(col, al * (.2 + .8 * pow(1. - behind, 4.)));
}
