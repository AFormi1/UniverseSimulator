varying float v;

void main() {
  float d = length(gl_PointCoord - .5);
  gl_FragColor = vec4(vec3(.5, .85, 1.) * v * .35 * smoothstep(.5, 0., d), 1.);
}
