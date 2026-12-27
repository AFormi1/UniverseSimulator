// 0 at the start of a line and 1 at its end
attribute float progress;
uniform float laniakeaShare, time;
varying vec3 o;

void main() {
  gl_Position = project(modelViewMatrix * vec4(position, 1.));
  // a faint light runs along the lines and shows their direction
  float pulse = pow(1. - fract(time * .12 - progress), 6.);
  o = vec3(1., .74, .45) * laniakeaShare * smoothstep(0., .3, progress) * (.13 + .3 * pulse);
}
