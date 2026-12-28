attribute float f;
varying float o;
uniform float F, radius;
uniform vec3 center, node, ahead;

void main() {
  o = f;
  float angle = f * 6.2831853;
  vec3 direction = cos(angle) * node + sin(angle) * ahead;
  direction.y *= 1. - F;
  gl_Position = project(viewMatrix * vec4(center + normalize(direction) * radius, 1.));
}
