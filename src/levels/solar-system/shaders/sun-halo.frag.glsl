varying vec2 u;

void main() {
  float d = length(u);
  if (d > 1.) discard;
  float g = pow(1. - d, 3.) * .5 + .018 / (d * d + .012) * smoothstep(1., .2, d);
  gl_FragColor = vec4(vec3(1., .62, .3) * g, 1.);
}
