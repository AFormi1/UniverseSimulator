// appended to noise.glsl
uniform float armCount, pitchTangent, ringStrength, ringRadius, seed, visibility;
varying vec2 p;
varying float openness;

const vec3 OLD_STARS = vec3(1., .8, .56);
const vec3 YOUNG_STARS = vec3(.55, .72, 1.);
const vec3 HYDROGEN = vec3(1., .35, .5);

// brightness across an arm, the arms trail behind the rotation
float arms(float angle, float shift) {
  return pow(max(0., .5 + .5 * cos(armCount * (angle + shift))), 3.);
}

float ring(float d, float radius, float width) {
  float offset = (d - radius) / width;
  return exp(-offset * offset);
}

void main() {
  float d = length(p);
  if (d > 1.) discard;
  float winding = log(max(d, .02)) / pitchTangent, angle = atan(p.y, p.x) + winding;
  // the noise is wound up like the arms
  vec2 wound = mat2(cos(winding), sin(winding), -sin(winding), cos(winding)) * p;
  float clumps = fbm(vec3(wound * 13., seed)), fine = fbm(vec3(p * 42., seed + 5.));
  float wobble = (clumps - .5) * 1.4 / armCount;

  float inner = smoothstep(.06, .24, d), edge = smoothstep(1., .7, d);
  float arm = arms(angle, wobble) * (1. - .6 * ringStrength) + ringStrength * ring(d, ringRadius, .07);
  // along the inner edge of the arms
  float lane = arms(angle, wobble + .45 / armCount) + ringStrength * ring(d, ringRadius - .07, .045);

  float old = exp(-5. * d) * .95;
  float young = (arm + .12) * smoothstep(.25, .75, clumps) * exp(-2.1 * d) * inner * (.6 + .8 * fine);
  float births = arm * inner * smoothstep(.62, .8, fine) * exp(-1.6 * d);
  float dust = clamp(lane * smoothstep(.3, .62, fbm(vec3(wound * 21., seed + 9.))) * smoothstep(.04, .16, d), 0., 1.);

  vec3 light = OLD_STARS * old + YOUNG_STARS * young * 1.1 + HYDROGEN * births * .6;
  light *= mix(vec3(1.), vec3(.42, .32, .26), dust * smoothstep(.95, .4, d));
  // from the side the line of sight passes through more stars
  light *= edge * mix(1.7, 1., smoothstep(0., .5, openness));
  gl_FragColor = vec4((1. - exp(-1.5 * light)) * visibility, 1.);
}
