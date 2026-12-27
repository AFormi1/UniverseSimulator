varying float v;

void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  gl_FragColor = vec4(vec3(1., .3, .44) * exp(-4. * d * d) * smoothstep(1., .7, d) * .34 * v, 1.);
}
