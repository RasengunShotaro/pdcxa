import { describe, expect, it } from "vitest";
import { アイコン用に整える, 中央の正方形を求める } from "./resize-avatar";

interface PaintInput {
  readonly width: number;
  readonly height: number;
  readonly paint: (context: CanvasRenderingContext2D) => void;
}

const contextOf = (canvas: HTMLCanvasElement): CanvasRenderingContext2D => {
  const context = canvas.getContext("2d");
  if (!context) {
    throw new Error("canvas を使えません");
  }
  return context;
};

const aPng = ({ width, height, paint }: PaintInput): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(contextOf(canvas));
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG を作れません"))),
      "image/png",
    ),
  );
};

const readImage = async (image: Blob) => {
  const bitmap = await createImageBitmap(image);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = contextOf(canvas);
  context.drawImage(bitmap, 0, 0);
  return {
    width: bitmap.width,
    height: bitmap.height,
    colorAt: (point: { x: number; y: number }) => [
      ...context.getImageData(point.x, point.y, 1, 1).data.slice(0, 3),
    ],
  };
};

describe("アイコンの切り抜き範囲", () => {
  it("横長の画像は左右を均等に落とす", () => {
    expect(中央の正方形を求める({ width: 400, height: 200 })).toEqual({
      x: 100,
      y: 0,
      size: 200,
    });
  });

  it("縦長の画像は上下を均等に落とす", () => {
    expect(中央の正方形を求める({ width: 200, height: 500 })).toEqual({
      x: 0,
      y: 150,
      size: 200,
    });
  });
});

describe("アイコン用の画像への変換", () => {
  it("中央だけを残して 256×256 の JPEG にする", async () => {
    const source = await aPng({
      width: 800,
      height: 400,
      paint: (context) => {
        context.fillStyle = "rgb(255, 0, 0)";
        context.fillRect(0, 0, 800, 400);
        context.fillStyle = "rgb(0, 0, 255)";
        context.fillRect(200, 0, 400, 400);
      },
    });

    const result = await アイコン用に整える(source);
    const image = await readImage(result);

    expect(result.type).toBe("image/jpeg");
    expect([image.width, image.height]).toEqual([256, 256]);
    for (const x of [8, 128, 247]) {
      const [red, , blue] = image.colorAt({ x, y: 128 });
      expect(red).toBeLessThan(30);
      expect(blue).toBeGreaterThan(220);
    }
  });

  it("縦長の画像は、上下を落として中央だけを残す", async () => {
    const source = await aPng({
      width: 300,
      height: 900,
      paint: (context) => {
        context.fillStyle = "rgb(255, 0, 0)";
        context.fillRect(0, 0, 300, 900);
        context.fillStyle = "rgb(0, 0, 255)";
        context.fillRect(0, 300, 300, 300);
      },
    });

    const image = await readImage(await アイコン用に整える(source));

    expect([image.width, image.height]).toEqual([256, 256]);
    for (const y of [8, 128, 247]) {
      const [red, , blue] = image.colorAt({ x: 128, y });
      expect(red).toBeLessThan(30);
      expect(blue).toBeGreaterThan(220);
    }
  });

  it("細かい模様の大きな画像でも、受け付けられる 200KB に収まる", async () => {
    const source = await aPng({
      width: 4000,
      height: 3000,
      paint: (context) => {
        for (let index = 0; index < 60_000; index += 1) {
          context.fillStyle = `hsl(${(index * 137) % 360} 100% ${(index * 53) % 100}%)`;
          context.fillRect(
            (index % 300) * 14,
            Math.floor(index / 300) * 15,
            14,
            15,
          );
        }
      },
    });

    const result = await アイコン用に整える(source);

    expect(result.size).toBeLessThanOrEqual(200 * 1024);
  });

  it("透明な部分は黒でなく白にする", async () => {
    const source = await aPng({ width: 64, height: 64, paint: () => {} });

    const image = await readImage(await アイコン用に整える(source));

    for (const value of image.colorAt({ x: 128, y: 128 })) {
      expect(value).toBeGreaterThan(250);
    }
  });

  it("画像として読めないファイルは失敗にする", async () => {
    await expect(
      アイコン用に整える(new Blob(["画像ではない"], { type: "image/png" })),
    ).rejects.toThrow();
  });
});
