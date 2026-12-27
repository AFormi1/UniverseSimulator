// appended to far-dimming.glsl
attribute vec3 c;
attribute float s;
uniform float px;
varying vec3 o;

void main() {
  vec4 place = modelViewMatrix * vec4(position, 1.);
  gl_Position = project(place);
  float distance = length(place.xyz);
  // from close by a cluster is no longer a single point, from far away the many around the Sun would be one bright spot
  o = c * smoothstep(.05, .6, distance) * mix(.75, .22, smoothstep(25., 140., distance) * step(s, 3.)) * farDimming(place.xyz);
  gl_PointSize = px * s;
}
