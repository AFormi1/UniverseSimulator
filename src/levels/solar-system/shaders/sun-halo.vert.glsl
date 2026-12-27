varying vec2 u;
uniform float r;

void main() {
  u = position.xy;
  vec4 p = viewMatrix * vec4(modelMatrix[3].xyz, 1.);
  p.xy += position.xy * r;
  gl_Position = projectionMatrix * p;
}
