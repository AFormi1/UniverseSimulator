varying vec3 direction;
// 0 where the line of sight only grazes the sphere, 1 in its middle
varying float facing;

void main() {
  vec4 place = modelViewMatrix * vec4(position, 1.);
  direction = position;
  facing = abs(dot(normalize(normalMatrix * normal), normalize(place.xyz)));
  gl_Position = project(place);
}
