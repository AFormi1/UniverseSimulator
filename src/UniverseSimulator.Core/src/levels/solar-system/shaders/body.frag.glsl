// appended to noise.glsl
varying vec3 q, n, w;
varying vec2 u;
varying float closeness;
uniform vec3 a, b, c, sun, ls;
uniform float s, kind, cap, spot, ring, time;
uniform sampler2D tx, tn, map;
uniform float mapAmount, lamp, crisp;

void main() {
  vec3 N = normalize(n), W = normalize(w), p = q * s, col;
  float d = dot(N, sun), fr = pow(1. - clamp(dot(N, W), 0., 1.), 3.);
  if (kind > 3.5) {
    float f = fbm(p + time * .05) * .6 + fbm(p * 3. - time * .08) * .5;
    col = mix(a, b, smoothstep(.3, .7, f));
    col = mix(col, c, pow(max(dot(N, W), 0.), .7) * .75);
    gl_FragColor = vec4(col, 1.);
    return;
  }
  if (kind > 2.5) {
    col = texture2D(tx, u).rgb * 1.25 * (.85 + .3 * fbm(q * 45.));
    float cl = smoothstep(.52, .78, fbm(q * vec3(3., 5., 3.) + fbm(q * 4.) * 1.4));
    col = mix(col, vec3(1.), cl * .75);
  } else if (kind > 1.5) {
    float f = fbm(vec3(p.x, p.y * 2.6, p.z) + fbm(p) * 1.2);
    col = mix(a, b, smoothstep(.3, .65, f));
    col = mix(col, c, smoothstep(.62, .9, f) * .6);
  } else if (kind > .5) {
    float t = fbm(q * 4. + vec3(0, 9, 0)), y = q.y + .045 * (t - .5) * (1. + spot);
    float f = ns(vec3(3., y * s, 1.)) * .65 + ns(vec3(8., y * s * 2.7, 5.)) * .35;
    col = mix(a, b, smoothstep(.25, .6, f));
    col = mix(col, c, smoothstep(.6, .85, f) * .8);
    if (spot > .5) {
      float g = length(vec2((u.x - .3) * 5.6, (q.y + .37) * 2.6));
      col = mix(col, vec3(.76, .32, .2), smoothstep(.36, .2, g) * .85);
    }
  } else {
    float f = fbm(p), g = fbm(p * 3.7 + 4.);
    col = mix(a, b, smoothstep(.32, .62, f));
    col = mix(col, c, smoothstep(.5, .75, g) * .6);
    col *= .78 + .44 * fbm(p * 9.);
    if (cap > .5) col = mix(col, vec3(.97), smoothstep(.97, .99, abs(q.y) + .05 * g));
  }
  if (mapAmount > 0.) {
    vec3 photo = texture2D(map, u).rgb;
    // fine grain hides the pixels of the photo from close by
    if (kind < .5) photo *= .8 + .4 * fbm(q * 45.);
    col = mix(col, photo, mapAmount);
  }
  // from a ship the photo of a gas planet is an empty surface, so it gets clouds
  if (closeness > 0. && kind > .5 && kind < 2.5) {
    vec3 stretched = vec3(q.x * 9., q.y * 70., q.z * 9.);
    float clouds = fbm(stretched + 2.5 * fbm(q * 24.));
    col *= mix(1., .35 + .85 * clouds, closeness);
  }
  float l = max(smoothstep(-.08, .95, d) * 1.15 + .018, lamp);
  // the dark side is lit a little by the Earth
  l = mix(l, smoothstep(-.02, .45, d) * 1.25 + .035, crisp);
  // shadow of the rings on the planet
  if (ring > .5 && abs(ls.y) > .001) {
    float k = -q.y / ls.y;
    if (k > 0.) {
      float r = length(q.xz + ls.xz * k);
      l *= 1. - .6 * smoothstep(1.3, 1.55, r) * smoothstep(2.27, 2.2, r) * (1. - smoothstep(1.94, 1.96, r) * smoothstep(2.04, 2.02, r));
    }
  }
  vec3 o = col * l;
  if (kind > 2.5) o += texture2D(tn, u).rgb * vec3(1., .8, .5) * smoothstep(.08, -.15, d) * 1.1;
  if (kind > 1.5) o += (kind > 2.5 ? vec3(.35, .6, 1.) : c) * fr * smoothstep(-.25, .5, d) * .6;
  gl_FragColor = vec4(o, 1.);
}
