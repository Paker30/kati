export function computeCropRect({
  videoRect,
  guideRect,
  videoWidth,
  videoHeight,
}) {
  if (!videoRect.width || !videoRect.height) {
    return { x: 0, y: 0, width: videoWidth, height: videoHeight };
  }

  const scaleX = videoWidth / videoRect.width;
  const scaleY = videoHeight / videoRect.height;

  const x = clamp(
    Math.round((guideRect.left - videoRect.left) * scaleX),
    0,
    videoWidth - 1
  );
  const y = clamp(
    Math.round((guideRect.top - videoRect.top) * scaleY),
    0,
    videoHeight - 1
  );
  const width = clamp(Math.round(guideRect.width * scaleX), 1, videoWidth - x);
  const height = clamp(
    Math.round(guideRect.height * scaleY),
    1,
    videoHeight - y
  );

  return { x, y, width, height };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
