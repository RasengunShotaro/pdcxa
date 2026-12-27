import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import 入口 from "#/index";
import { 中身のある画像の保存先 } from "#/utils/test/r2";
import { avatarApp } from "./app";

const アイコンの鍵 = "0123456789abcdef0123456789abcdef.webp";

const 画像の保存先 = () =>
  中身のある画像の保存先({
    [`avatars/${アイコンの鍵}`]: { body: "icon", contentType: "image/webp" },
    "user_2abc-1766800000000.jpeg": {
      body: "post",
      contentType: "image/jpeg",
    },
    "user_2abc-1.jpeg": { body: "post", contentType: "image/jpeg" },
  });

const app = new Hono().route("/api/avatar", avatarApp);

describe("GET /api/avatar/{key}", () => {
  it("アイコンの画像を返す", async () => {
    const { R2 } = 画像の保存先();

    const response = await app.request(
      `/api/avatar/${アイコンの鍵}`,
      undefined,
      {
        R2,
      },
    );

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("icon");
  });

  it("長く保存してよいことと、種類を推測させないことを伝える", async () => {
    const { R2 } = 画像の保存先();

    const response = await app.request(
      `/api/avatar/${アイコンの鍵}`,
      undefined,
      {
        R2,
      },
    );

    expect(Object.fromEntries(response.headers)).toMatchObject({
      "content-type": "image/webp",
      "cache-control": "public, max-age=31536000, immutable",
      "x-content-type-options": "nosniff",
    });
  });

  it("ログインしていなくても読める", async () => {
    const { R2 } = 画像の保存先();

    const response = await 入口.fetch(
      new Request(`https://app.example.com/api/avatar/${アイコンの鍵}`),
      { R2 },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe(
      "public, max-age=31536000, immutable",
    );
  });

  it.each([
    "user_2abc-1766800000000.jpeg",
    "../user_2abc-1.jpeg",
    "..%2Fuser_2abc-1.jpeg",
    "%2e%2e%2fuser_2abc-1.jpeg",
    `avatars%2F${アイコンの鍵}`,
    `avatars/${アイコンの鍵}`,
    `${アイコンの鍵}%0A`,
  ])("%s は 404 で断り、保存先を読まない", async (path) => {
    const { R2, 読んだ場所 } = 画像の保存先();

    const response = await app.request(`/api/avatar/${path}`, undefined, {
      R2,
    });

    expect(response.status).toBe(404);
    expect(読んだ場所).toEqual([]);
  });

  it("消えたアイコンは 404 を返し、長く保存させない", async () => {
    const { R2 } = 中身のある画像の保存先();

    const response = await app.request(
      `/api/avatar/${アイコンの鍵}`,
      undefined,
      {
        R2,
      },
    );

    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBeNull();
  });
});
