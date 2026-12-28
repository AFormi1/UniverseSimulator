// appended to noise.glsl
varying vec3 q;
uniform vec3 ls;

void main() {
  float r = length(q);
  float d = .5 + .5 * ns(vec3(r * 42., 1., 2.)) * ns(vec3(r * 110., 4., 2.)) + .2 * ns(vec3(r * 16., 0., 0.));
  d *= mix(.25, 1., smoothstep(1.48, 1.56, r)) * (1. - .93 * smoothstep(1.94, 1.96, r) * smoothstep(2.04, 2.02, r)) * mix(1., .7, smoothstep(2.02, 2.05, r));
  d *= smoothstep(1.24, 1.27, r) * smoothstep(2.27, 2.25, r);
  float k = dot(q, ls);
  float sh = k < 0. ? smoothstep(.96, 1.03, length(q - ls * k)) : 1.;
  gl_FragColor = vec4(vec3(.93, .84, .67) * (.06 + .94 * sh), d * .92);
}
