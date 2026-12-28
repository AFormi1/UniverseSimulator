varying vec2 p;
// 1 when looked at from above, 0 edge-on
varying float openness;

void main() {
  vec4 place = modelViewMatrix * vec4(position, 1.);
  // seen from above the disc turns counterclockwise in these coordinates
  p = vec2(position.x, -position.z);
  openness = abs(dot(normalize(normalMatrix * vec3(0., 1., 0.)), normalize(place.xyz)));
  gl_Position = project(place);
}
