varying vec3 n, w;

void main() {
  float f = pow(1. - abs(dot(normalize(n), normalize(w))), 3.);
  gl_FragColor = vec4(vec3(1., .8, .5) * f * .35, 1.);
}
