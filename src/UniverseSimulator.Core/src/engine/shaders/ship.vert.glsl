varying vec3 n, w, q;
// distance of the camera to the ship
uniform float reach;

void main() {
  vec4 p = modelMatrix * vec4(position, 1.);
  q = position;
  // the ship is so tiny in the scene that its sizes are only safe to square as shares of the reach
  n = normalize(mat3(modelMatrix) * normal / reach);
  w = (cameraPosition - p.xyz) / reach;
  gl_Position = project(viewMatrix * p);
  // The ship is closer than the near plane, which suits the bodies around it. So it gets a depth of its own in front of
  // them all.
  float ownDepth = clamp(gl_Position.w / (reach * 4.), 0., 1.);
  if (gl_Position.z < 2. * gl_Position.w) gl_Position.z = mix(-1., -.9, ownDepth) * gl_Position.w;
}
