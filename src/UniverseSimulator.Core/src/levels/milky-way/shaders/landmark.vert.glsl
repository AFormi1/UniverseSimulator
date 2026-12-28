uniform float radius;
varying vec2 p;
// 1 when the landmark is only a point on the screen
varying float smallness;
// from the camera, in radii of the landmark
varying vec3 middle, sightEnd;

// smallest size as a share of the distance
const float MIN_SIZE = .007;
// the picture is larger than the landmark, so that its glow can fade out
const float MARGIN = 1.7;

void main() {
  vec4 center = modelViewMatrix * vec4(0., 0., 0., 1.);
  float distance = length(center.xyz), size = max(radius * MARGIN, distance * MIN_SIZE);
  smallness = smoothstep(.012, .004, radius * MARGIN / max(distance, 1e-15));
  p = position.xy * MARGIN;
  middle = center.xyz / radius;
  sightEnd = middle + vec3(p, 0.);
  gl_Position = project(vec4(center.xy + position.xy * size, center.z, 1.));
}
