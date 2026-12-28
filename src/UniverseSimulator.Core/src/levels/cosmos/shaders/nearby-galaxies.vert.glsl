// both from 0 to 1 on a logarithmic scale
attribute float luminosity, density;
uniform float px, visibility;
uniform bool isGlow;
// in catalogue steps from the Sun, share goes from 0 to 1 as Laniakea is highlighted
uniform vec3 laniakeaCenter;
uniform float laniakeaRadius, laniakeaShare;
varying vec3 o;

const vec3 THREAD = vec3(.36, .55, 1.);
const vec3 KNOT = vec3(1., .82, .62);
const vec3 LANIAKEA = vec3(1., .66, .3);

void main() {
  vec4 place = modelViewMatrix * vec4(position, 1.);
  gl_Position = project(place);
  float crowd = smoothstep(.35, .95, density);
  vec3 color = mix(THREAD, KNOT, crowd);
  float isMember = step(distance(position, laniakeaCenter), laniakeaRadius);
  color = mix(color, mix(color * .75, mix(LANIAKEA, vec3(1., .9, .75), crowd), isMember), laniakeaShare);

  if (isGlow) {
    o = color * visibility * .045 * mix(.4, 1., density);
    gl_PointSize = px * 16.;
  } else {
    o = color * visibility * mix(.35, 1., luminosity) * mix(.7, 1.1, crowd);
    gl_PointSize = px * mix(1.3, 3.2, luminosity * luminosity);
  }
}
