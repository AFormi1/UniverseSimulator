varying vec3 n, w;

void main() {
  vec4 p = modelMatrix * vec4(position, 1.);
  n = normalize(mat3(modelMatrix) * normal);
  w = cameraPosition - p.xyz;
  gl_Position = project(viewMatrix * p);
  // The probe is drawn far too large, so it always stays in front: it only uses the nearest fifth of the depth range.
  gl_Position.z = mix(-gl_Position.w, gl_Position.z, .2);
}
