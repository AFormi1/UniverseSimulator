uniform sampler2D map;
uniform float visibility;
varying vec3 direction;
varying float facing;

const float PI = 3.14159265;

// The map is an ellipse with the galactic centre in its middle and the longitude growing to the left.
vec2 mollweide(vec3 place) {
  float longitude = atan(-place.z, place.x), angle = asin(clamp(place.y, -1., 1.));
  for (int i = 0; i < 6; i++) {
    angle -= (2. * angle + sin(2. * angle) - PI * place.y) / (2. + 2. * cos(2. * angle) + 1e-3);
  }
  // a little smaller, because the edge of the picture is mixed with white
  return .5 + .5 * .994 * vec2(-longitude / PI * cos(angle), sin(angle));
}

void main() {
  // only the far side has the picture, otherwise it would hide what is inside
  vec3 rim = vec3(.45, .6, 1.) * pow(max(0., 1. - facing), 4.) * .35;
  vec3 picture = gl_FrontFacing ? vec3(0.) : texture2D(map, mollweide(normalize(direction))).rgb;
  gl_FragColor = vec4((picture + rim) * visibility, 1.);
}
