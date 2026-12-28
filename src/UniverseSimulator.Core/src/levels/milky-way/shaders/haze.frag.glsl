// densities seen from above, as square roots: old stars, young stars, dust
uniform sampler2D map;
uniform float mapRadius, exposure;
uniform vec3 eye;
uniform mat3 eyeRotation;
// scale and shift of the projection
uniform vec4 lens;
varying vec2 screen;

const int STEPS = 56;
// height of the bulge above the plane
const float MAX_HEIGHT = 7.;
// direction of the near end of the bar, 27 degrees ahead of the Sun
const vec2 BAR = vec2(-.891, -.454);

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

// the inverse of project()
vec3 viewDirection() {
  vec2 a = (screen + lens.zw) / lens.xy;
  float s = dot(a, a) * .25;
  return vec3(a, s - 1.) / (1. + s);
}

void main() {
  vec3 direction = eyeRotation * viewDirection();
  // the part of the line of sight inside the galaxy: a sphere cut off above and below
  float along = dot(eye, direction), reach = along * along - dot(eye, eye) + mapRadius * mapRadius;
  if (reach < 0.) {
    gl_FragColor = vec4(0., 0., 0., 1.);
    return;
  }
  reach = sqrt(reach);
  float slope = abs(direction.y) < 1e-5 ? 1e-5 : direction.y;
  float bottom = (-MAX_HEIGHT - eye.y) / slope, top = (MAX_HEIGHT - eye.y) / slope;
  float from = max(0., max(-along - reach, min(bottom, top)));
  float to = min(-along + reach, max(bottom, top));
  if (to <= from) {
    gl_FragColor = vec4(0., 0., 0., 1.);
    return;
  }

  // the steps get shorter towards the thin disc, or towards the camera when it is inside
  float middle = clamp(-eye.y / slope, from, to);
  float power = from == 0. ? 2.2 : mix(1., 2.2, smoothstep(.03, .35, abs(slope)));
  float before = pow(middle - from, 1. / power), after = pow(to - middle, 1. / power);
  float width = (before + after) / float(STEPS), start = hash(gl_FragCoord.xy) * width - before;

  vec3 light = vec3(0.), passing = vec3(1.);
  for (int i = 0; i < STEPS; i++) {
    float s = start + float(i) * width;
    float t = middle + sign(s) * pow(abs(s), power);
    float stride = power * pow(max(abs(s), width * .25), power - 1.) * width;
    vec3 p = eye + direction * t;
    float height = abs(p.y);

    vec3 density = texture2D(map, p.xz / (2. * mapRadius) + .5).rgb;
    density *= density;
    float u = dot(p.xz, BAR), v = dot(p.xz, vec2(-BAR.y, BAR.x));
    float bulge = 1.7 * exp(-2.1 * length(vec3(u / 5.4, v / 3.1, p.y / 2.3)));
    // no pow(), it is undefined for the negative half and turns black on some phones
    float alongBar = u * u / 196.;
    float bar = .3 * exp(-alongBar * alongBar - v * v / 3.4 - height / .7);

    vec3 glow = vec3(1., .78, .55) * density.r * .75 * exp(-height / .95);
    glow += vec3(.5, .68, 1.) * density.g * exp(-height / .4);
    glow += vec3(1., .77, .5) * (bulge + bar);
    vec3 dimming = vec3(.75, 1., 1.35) * density.b * 2.6 * exp(-height / .33);
    vec3 passed = exp(-dimming * stride);
    light += passing * glow * stride;
    passing *= passed;
  }
  gl_FragColor = vec4(1. - exp(-light * exposure), 1.);
}
