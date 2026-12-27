const AVATAR_SIZE = 256;
const JPEG_QUALITY = 0.9;

interface ImageSize {
  readonly width: number;
  readonly height: number;
}

interface CropSquare {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

export const 中央の正方形を求める = ({
  width,
  height,
}: ImageSize): CropSquare => {
  const size = Math.min(width, height);
  return { x: (width - size) / 2, y: (height - size) / 2, size };
};

const toJpeg = (canvas: HTMLCanvasElement): Promise<Blob> =>
  new Promise((resolve, reject) =>
    canvas.toBlob(
      (image) =>
        image
          ? resolve(image)
          : reject(new Error("アイコンの画像を作れませんでした")),
      "image/jpeg",
      JPEG_QUALITY,
    ),
  );

export const アイコン用に整える = async (image: Blob): Promise<Blob> => {
  const bitmap = await createImageBitmap(image);
  try {
    const { x, y, size } = 中央の正方形を求める(bitmap);
    const canvas = document.createElement("canvas");
    canvas.width = AVATAR_SIZE;
    canvas.height = AVATAR_SIZE;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("アイコンの画像を作れませんでした");
    }
    context.fillStyle = "white";
    context.fillRect(0, 0, AVATAR_SIZE, AVATAR_SIZE);
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, x, y, size, size, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
    return await toJpeg(canvas);
  } finally {
    bitmap.close();
  }
};
