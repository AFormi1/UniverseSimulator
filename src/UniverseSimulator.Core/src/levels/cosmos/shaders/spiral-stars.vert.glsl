// appended to far-dimming.glsl
attribute vec3 c;
uniform float px, visibility;
varying vec3 o;

void main() {
  vec4 place = modelViewMatrix * vec4(position, 1.);
  gl_Position = project(place);
  o = c * .5 * visibility * farDimming(place.xyz);
  gl_PointSize = px * (1. + .8 * c.b);
}
