uniform sampler2D haze;
varying vec2 screen;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  // the noise hides the steps between the few dark colours a screen has
  vec3 color = texture2D(haze, screen * .5 + .5).rgb + (hash(gl_FragCoord.xy) - .5) / 128.;
  gl_FragColor = vec4(max(color, vec3(.031, .027, .043)), 1.);
}
