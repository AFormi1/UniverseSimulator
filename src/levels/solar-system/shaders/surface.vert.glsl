varying vec3 q, n, w;
varying vec2 u;

void main() {
  q = position;
  u = uv;
  n = normalize(mat3(modelMatrix) * normal);
  vec4 p = modelMatrix * vec4(position, 1.);
  w = normalize(cameraPosition - p.xyz);
  gl_Position = projectionMatrix * viewMatrix * p;
}
