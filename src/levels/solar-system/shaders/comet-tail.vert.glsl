uniform float L, px;
uniform vec3 dir;
varying float v;

void main() {
  vec3 x = normalize(cross(dir, vec3(.1, 1., .2))), z = cross(x, dir);
  v = pow(1. - position.y, 1.5);
  vec4 p = viewMatrix * vec4(modelMatrix[3].xyz + (dir * position.y + x * position.x + z * position.z) * L, 1.);
  gl_Position = projectionMatrix * p;
  gl_PointSize = px * (2. + 4. * (1. - v));
}
