/**
 * Rasterizes an SVG "paper document" (data URI) into a JPEG File, so built-in
 * test documents go through exactly the same upload + AI vision path as a
 * real camera photo.
 */

const TARGET_LONG_SIDE = 1200;
const JPEG_QUALITY = 0.9;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("paper_render_failed"));
    image.src = src;
  });
}

export async function paperSvgToJpegFile(svgDataUri: string, fileName: string): Promise<File> {
  const image = await loadImage(svgDataUri);
  const naturalWidth = image.naturalWidth || 600;
  const naturalHeight = image.naturalHeight || 800;
  const scale = TARGET_LONG_SIDE / Math.max(naturalWidth, naturalHeight);
  const width = Math.round(naturalWidth * scale);
  const height = Math.round(naturalHeight * scale);

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("paper_render_failed");

  context.fillStyle = "#FFFFFF";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", JPEG_QUALITY));
  if (!blob) throw new Error("paper_render_failed");
  return new File([blob], fileName, { type: "image/jpeg" });
}
