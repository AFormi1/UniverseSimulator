// appended to noise.glsl
uniform float laniakeaShare;
varying vec3 direction;
varying float facing;

void main() {
  float rim = pow(max(0., 1. - facing), 3.), wisps = fbm(direction * 3.5);
  gl_FragColor = vec4(vec3(1., .55, .22) * rim * smoothstep(.2, .8, wisps) * .3 * laniakeaShare, 1.);
}
