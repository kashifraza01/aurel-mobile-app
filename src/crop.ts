// Gemini boxes are [top, left, bottom, right] in thousandths of the sheet.
// Add breathing room for hooks and straps without crossing into adjacent products.
export function cropRect(
  box: number[],
  boxes: number[][],
  width: number,
  height: number,
) {
  const [y, x, b, r] = box;
  if (
    box.length !== 4 ||
    !box.every((n) => Number.isFinite(n) && n >= 0 && n <= 1000) ||
    b <= y ||
    r <= x
  )
    throw new Error("Invalid product bounds");
  let top = Math.max(0, y - 15),
    left = Math.max(0, x - 15),
    bottom = Math.min(1000, b + 15),
    right = Math.min(1000, r + 15);
  for (const [t, l, d, e] of boxes) {
    if (t < b && d > y) {
      if (e <= x) left = Math.max(left, (x + e) / 2);
      if (l >= r) right = Math.min(right, (l + r) / 2);
    }
    if (l < r && e > x) {
      if (d <= y) top = Math.max(top, (d + y) / 2);
      if (t >= b) bottom = Math.min(bottom, (t + b) / 2);
    }
  }
  const originX = Math.floor((width * left) / 1000),
    originY = Math.floor((height * top) / 1000);
  return {
    originX,
    originY,
    width: Math.ceil((width * right) / 1000) - originX,
    height: Math.ceil((height * bottom) / 1000) - originY,
  };
}
