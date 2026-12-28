// appended to far-dimming.glsl
attribute vec3 c;
uniform float px, edgeOn;
varying vec3 o;

void main() {
  vec4 place = modelViewMatrix * vec4(position, 1.);
  gl_Position = project(place);
  o = c * clamp(6. / sqrt(length(place.xyz)), .35, 1.) * farDimming(place.xyz);
  // edge-on the dust in the middle of the disc hides most of them
  o *= 1. - edgeOn * mix(.9, .5, smoothstep(.15, .7, abs(position.y)));
  gl_PointSize = px * (1.1 + .9 * max(c.r, c.b));
}
