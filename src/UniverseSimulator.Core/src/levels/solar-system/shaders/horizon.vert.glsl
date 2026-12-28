varying vec3 q;

void main() {
  q = position;
  gl_Position = project(vec4(mat3(viewMatrix) * mat3(modelMatrix) * position, 1.));
}
