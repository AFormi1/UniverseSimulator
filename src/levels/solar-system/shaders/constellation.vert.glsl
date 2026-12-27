void main() {
  gl_Position = project(vec4(mat3(viewMatrix) * position, 1.));
}
