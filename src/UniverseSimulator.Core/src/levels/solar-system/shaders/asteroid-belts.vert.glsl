// appended to SCALE_GLSL
// height, node, 1 in the Kuiper belt, rank from the brightest 0 to the faintest 1
attribute vec4 o;
uniform float day, px;
uniform vec2 beltBrightness;
varying float v;

// sizes are the radius of a belt as a share of half the view height
const float ALL_SHOWN_SIZE = 1.6;

void main() {
  float a = position.x, M = position.z + day * .01720209895 / pow(a, 1.5), n = M + 2. * position.y * sin(M), r = a * (1. - position.y * cos(M)), l = n + o.y;
  vec3 p = vec3(cos(l), sin(n) * o.x, -sin(l)) * r;
  vec3 place = pl(p);
  gl_Position = project(viewMatrix * vec4(place, 1.));
  float size = length(place + org) * projectionMatrix[1][1] / max(gl_Position.w, 1e-6);
  // the faint ones only show from closer by, so the density on the screen stays the same
  float shown = min(1., size * size / (ALL_SHOWN_SIZE * ALL_SHOWN_SIZE));
  float visibility = clamp((shown - o.w) / (.3 * shown), 0., 1.);
  // from far away the belt is too small to see, from close by there is only empty space between its members
  float fade = smoothstep(.12, .4, size) * (1. - smoothstep(3., 9., size));
  v = mix(beltBrightness.x, beltBrightness.y, o.z) * mix(1., .35, sqrt(o.w)) * visibility * fade;
  gl_PointSize = px * 1.5;
}
