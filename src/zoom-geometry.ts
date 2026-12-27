// Coordinates are relative to the center of a contain-fitted image.
export type Transform = { scale: number; x: number; y: number };
export type Size = { width: number; height: number };

export function fitImage(view: Size, image: Size) {
  const ratio = Math.min(view.width / image.width, view.height / image.height);
  return { width: image.width * ratio, height: image.height * ratio };
}

export function zoomAt(
  view: Size,
  fitted: Size,
  start: Transform,
  requestedScale: number,
  focusX = 0,
  focusY = 0,
  dx = 0,
  dy = 0,
): Transform {
  "worklet";
  const scale = Math.max(1, Math.min(requestedScale, 5));
  if (scale === 1) return { scale, x: 0, y: 0 };
  const factor = scale / start.scale;
  // Keep the same pixel under the fingers, without panning into empty space.
  const x = focusX + dx + (start.x - focusX) * factor;
  const y = focusY + dy + (start.y - focusY) * factor;
  const maxX = Math.max(0, (fitted.width * scale - view.width) / 2);
  const maxY = Math.max(0, (fitted.height * scale - view.height) / 2);
  return {
    scale,
    x: maxX ? Math.max(-maxX, Math.min(maxX, x)) : 0,
    y: maxY ? Math.max(-maxY, Math.min(maxY, y)) : 0,
  };
}
