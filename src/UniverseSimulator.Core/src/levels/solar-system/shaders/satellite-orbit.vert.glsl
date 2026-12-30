// from -1 to 1 along the whole orbit, 0 is the point nearest to the camera
attribute float f;
varying float o;
// from the camera, in radii of the orbit
varying vec3 seen;
uniform float F, radius, lead, spread;
uniform vec3 nearest, up, along;

vec3 flatten(vec3 v) {
  v.y *= 1. - F;
  return v;
}

void main() {
  // packs the points around the camera, so that the line is round there too
  float angle = f * 3.1415927;
  if (spread < 1.) {
    float reach = log(3.1415927 / spread + sqrt(9.8696044 / (spread * spread) + 1.));
    angle = spread * .5 * (exp(f * reach) - exp(-f * reach));
  }
  o = lead + angle / 6.2831853;
  // Measured from the nearest point and not from the middle: next to the camera the rounding would make it tremble.
  float halfSine = sin(angle * .5);
  vec3 start = flatten(up);
  vec3 way = flatten(sin(angle) * along - 2. * halfSine * halfSine * up);
  float startLength = length(start);
  float endLength = length(start + way);
  float growth = dot(2. * start + way, way) / (endLength + startLength);
  vec3 point = nearest + radius * (way - start * growth / startLength) / endLength;
  seen = (point - cameraPosition) / radius;

  vec4 clip = project(viewMatrix * vec4(point, 1.));
  if (clip.z < clip.w) {
    // Close to a satellite the depths of far away things can no longer be told apart. The other shader hides what is
    // behind the planet, so the line may come forward here.
    float nearPlane = projectionMatrix[3][2] / (projectionMatrix[2][2] - 1.);
    float depth = max(clip.w * .1, min(clip.w, 2. * nearPlane));
    clip.z = (projectionMatrix[3][2] - projectionMatrix[2][2] * depth) * clip.w / depth;
  }
  gl_Position = clip;
}
