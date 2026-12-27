// appended to SCALE_GLSL
attribute vec3 o;
uniform float day, px;
varying float v;

void main() {
  float a = position.x, M = position.z + day * .01720209895 / pow(a, 1.5), n = M + 2. * position.y * sin(M), r = a * (1. - position.y * cos(M)), l = n + o.y;
  vec3 p = vec3(cos(l), sin(n) * o.x, -sin(l)) * r;
  v = o.z;
  gl_Position = projectionMatrix * viewMatrix * vec4(pl(p), 1.);
  gl_PointSize = px * 1.5;
}
