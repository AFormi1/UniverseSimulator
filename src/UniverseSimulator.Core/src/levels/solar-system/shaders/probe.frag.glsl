varying vec3 n, w;
uniform vec3 col, sun;
uniform float shine;

void main() {
  vec3 view = normalize(w);
  // the dish is seen from both sides
  vec3 normal = normalize(n) * (dot(n, view) < 0. ? -1. : 1.);
  float diffuse = max(0., dot(normal, sun));
  float highlight = max(0., dot(normal, normalize(sun + view)));
  highlight *= highlight;
  highlight *= highlight;
  highlight *= highlight;
  // a little light from everywhere, otherwise nothing could be seen from the side in the shade
  vec3 color = col * (.18 + .6 * diffuse) + shine * highlight * mix(col, vec3(1.), .4);
  gl_FragColor = vec4(color, 1.);
}
