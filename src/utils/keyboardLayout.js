// created by Lakshit Desai
// Coordinates are measured in the window, so headers and safe areas count once.
export function keyboardScrollOffset({
  inputY,
  inputHeight,
  viewportY,
  viewportHeight,
  keyboardTop = Infinity,
  scrollOffset,
  padding = 24,
}) {
  const bottom = Math.min(viewportY + viewportHeight, keyboardTop) - padding;
  if (inputY + inputHeight > bottom)
    return Math.max(0, scrollOffset + inputY + inputHeight - bottom);
  if (inputY < viewportY + padding)
    return Math.max(0, scrollOffset + inputY - viewportY - padding);
  return scrollOffset;
}
