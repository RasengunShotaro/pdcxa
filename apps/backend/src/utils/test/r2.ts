const 使わない = (): never => {
  throw new Error("このテストでは画像の保存先を使わない");
};

export const テスト用の画像の保存先 = (): R2Bucket => ({
  head: 使わない,
  get: 使わない,
  put: 使わない,
  createMultipartUpload: 使わない,
  resumeMultipartUpload: 使わない,
  delete: 使わない,
  list: 使わない,
});

type 保存した画像 = { body: string; contentType: string };

const 画像の付属情報 = ({
  key,
  contentType,
}: {
  key: string;
  contentType: string;
}): R2Object => ({
  key,
  version: "1",
  size: 0,
  etag: "etag",
  httpEtag: '"etag"',
  checksums: { toJSON: () => ({}) },
  uploaded: new Date(0),
  httpMetadata: { contentType },
  storageClass: "Standard",
  writeHttpMetadata: 使わない,
});

export const 中身のある画像の保存先 = (
  初めの中身: Record<string, 保存した画像> = {},
): {
  R2: R2Bucket;
  中身: Map<string, 保存した画像>;
  読んだ場所: string[];
} => {
  const 中身 = new Map(Object.entries(初めの中身));
  const 読んだ場所: string[] = [];

  return {
    中身,
    読んだ場所,
    R2: {
      ...テスト用の画像の保存先(),
      get: async (key: string) => {
        読んだ場所.push(key);
        const found = 中身.get(key);
        if (!found) {
          return null;
        }
        const blob = new Blob([found.body]);
        return {
          ...画像の付属情報({ key, contentType: found.contentType }),
          writeHttpMetadata: 使わない,
          body: blob.stream(),
          bodyUsed: false,
          arrayBuffer: () => blob.arrayBuffer(),
          bytes: 使わない,
          text: () => blob.text(),
          json: 使わない,
          blob: async () => blob,
        };
      },
      put: async (
        key: string,
        value:
          | ReadableStream
          | ArrayBuffer
          | ArrayBufferView
          | string
          | null
          | Blob,
        options?: R2PutOptions,
      ) => {
        const contentType =
          new Headers(
            options?.httpMetadata instanceof Headers
              ? options.httpMetadata
              : { "content-type": options?.httpMetadata?.contentType ?? "" },
          ).get("content-type") ?? "";
        中身.set(key, {
          body: await new Response(
            ArrayBuffer.isView(value)
              ? new Uint8Array(
                  value.buffer,
                  value.byteOffset,
                  value.byteLength,
                ).slice()
              : value,
          ).text(),
          contentType,
        });
        return 画像の付属情報({ key, contentType });
      },
      delete: async (keys: string | string[]) => {
        for (const key of [keys].flat()) {
          中身.delete(key);
        }
      },
    },
  };
};
