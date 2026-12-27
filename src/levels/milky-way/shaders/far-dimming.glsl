// from outside the galaxy more and more points share a pixel, their light must not add up
float farDimming(vec3 viewPosition) {
  return min(1., 9e4 / dot(viewPosition, viewPosition));
}
