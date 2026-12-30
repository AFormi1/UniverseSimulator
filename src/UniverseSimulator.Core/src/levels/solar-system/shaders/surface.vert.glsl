varying vec3 q, n, w;
varying vec2 u;
// 1 right above the ground, 0 from less than half a radius away
varying float closeness;

void main() {
  q = position;
  u = uv;
  n = normalize(mat3(modelMatrix) * normal);
  vec4 p = modelMatrix * vec4(position, 1.);
  w = normalize(cameraPosition - p.xyz);
  closeness = 1. - smoothstep(.03, .4, length(cameraPosition - p.xyz) / length(modelMatrix[0].xyz));
  gl_Position = project(viewMatrix * p);
}
