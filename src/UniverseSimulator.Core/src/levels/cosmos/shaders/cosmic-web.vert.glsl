// galaxies around this one compared with the average, 0 for a tenth and 1 for ten times as many
attribute float crowding;
uniform float px, visibility;
uniform vec3 threadColor, knotColor;
varying vec3 o;

void main() {
  vec4 place = modelViewMatrix * vec4(position, 1.);
  gl_Position = project(place);
  // lonely galaxies step back, otherwise their number would hide the threads
  float thread = smoothstep(.3, .75, crowding), knot = smoothstep(.65, .95, crowding);
  o = mix(threadColor, knotColor, knot) * visibility * mix(.16, 1., thread);
  gl_PointSize = px * mix(1.2, 2.6, knot);
}
