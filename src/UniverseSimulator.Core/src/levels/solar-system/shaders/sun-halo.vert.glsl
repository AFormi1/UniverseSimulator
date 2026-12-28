varying vec2 u;
uniform float r;

void main() {
  u = position.xy;
  gl_Position = project(viewMatrix * vec4(modelMatrix[3].xyz, 1.));
  // added on the screen, so the halo stays round everywhere
  gl_Position.xy += position.xy * r * vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
}
