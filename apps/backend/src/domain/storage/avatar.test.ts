import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { InvalidAvatarError } from "../errors";
import {
  アイコンの大きさを検査する,
  アイコンの形式を見分ける,
  アイコンの置き場所を決める,
} from "./avatar";

const 乱数の部分 = "0123456789abcdef0123456789abcdef";

describe("アイコンの置き場所を決める", () => {
  it.each(["jpg", "png", "webp"])(
    "%s のアイコンは、アイコン専用の場所に置く",
    (extension) => {
      expect(アイコンの置き場所を決める(`${乱数の部分}.${extension}`)).toBe(
        `avatars/0123456789abcdef0123456789abcdef.${extension}`,
      );
    },
  );

  it.each([
    "user_2abc-1766800000000.jpeg",
    "../user_2abc-1.jpeg",
    `../${乱数の部分}.jpg`,
    `avatars/${乱数の部分}.jpg`,
    `avatars%2F${乱数の部分}.jpg`,
    `${乱数の部分}.gif`,
    `${乱数の部分}.jpg\n`,
    `${乱数の部分.toUpperCase()}.jpg`,
    `${乱数の部分}0.jpg`,
    乱数の部分,
    "",
  ])("%j は、アイコンとして扱わない", (key) => {
    expect(アイコンの置き場所を決める(key)).toBeNull();
  });
});

describe("アイコンの形式を見分ける", () => {
  it.each([
    ["jpg", "image/jpeg", [0xff, 0xd8, 0xff, 0xe0]],
    [
      "png",
      "image/png",
      [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00],
    ],
    [
      "webp",
      "image/webp",
      [
        0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
        0x56,
      ],
    ],
  ])("中身の先頭から %s を見分ける", (extension, contentType, bytes) => {
    expect(アイコンの形式を見分ける(new Uint8Array(bytes))).toEqual(
      Result.succeed({ extension, contentType }),
    );
  });

  it.each([
    ["空の中身", []],
    ["GIF", [0x47, 0x49, 0x46, 0x38, 0x39, 0x61]],
    ["途中で切れた PNG", [0x89, 0x50, 0x4e, 0x47]],
    [
      "WebP と同じ入れ物の音声",
      [0x52, 0x49, 0x46, 0x46, 0x24, 0, 0, 0, 0x57, 0x41, 0x56, 0x45],
    ],
    ["HTML", [...new TextEncoder().encode("<script>alert(1)</script>")]],
  ])("%sは断る", (_, bytes) => {
    expect(アイコンの形式を見分ける(new Uint8Array(bytes))).toEqual(
      Result.fail(new InvalidAvatarError({ reason: "unsupported-format" })),
    );
  });
});

describe("アイコンの大きさを検査する", () => {
  it("200KB ちょうどまで受け取る", () => {
    expect(アイコンの大きさを検査する(200 * 1024)).toEqual(
      Result.succeed(204800),
    );
  });

  it("200KB を 1 バイトでも超えたら断る", () => {
    expect(アイコンの大きさを検査する(204801)).toEqual(
      Result.fail(new InvalidAvatarError({ reason: "too-large" })),
    );
  });
});
