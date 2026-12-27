uniform float px, visibility;
uniform vec3 nearColor, farColor;
varying vec3 o;

void main() {
  gl_Position = project(modelViewMatrix * vec4(position, 1.));
  // in catalogue steps, from about 6 to 27 billion light-years; the light of the furthest was on its way the longest
  float age = smoothstep(4000., 18000., length(position));
  o = mix(nearColor, farColor, age) * visibility * .42;
  gl_PointSize = px * 1.2;
}
