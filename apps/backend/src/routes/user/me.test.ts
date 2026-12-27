import { asc } from "drizzle-orm";
import { Effect, Layer, ManagedRuntime } from "effect";
import { Hono } from "hono";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { users } from "#/db/schema";
import { DbClient } from "#/infrastructure/postgres/client";
import { UserLayer } from "#/infrastructure/user/layer";
import type { DbClient as DrizzleDb } from "#/lib/db";
import { 中身のある画像の保存先 } from "#/utils/test/r2";
import {
  テストDBをリセットする,
  テストDBを削除する,
  テストDBを起動する,
} from "#/utils/test/setup-db";
import { userApp } from "./app";

vi.mock("#/infrastructure/runtime", () => ({
  runtime: ManagedRuntime.make(
    UserLayer.pipe(
      Layer.provide(
        Layer.effect(
          DbClient,
          Effect.promise(() => テストDBを起動する()),
        ),
      ),
    ),
  ),
}));

const 自分の古いアイコン = `${"a".repeat(32)}.png`;
const 他人のアイコン = `${"b".repeat(32)}.png`;

const app = new Hono()
  .use("*", async (c, next) => {
    c.set("userId", "me");
    await next();
  })
  .route("/user", userApp);

const 自分 = {
  id: "me",
  email: "taro@example.com",
  name: "太郎 田中",
  userName: "taro",
  image: 自分の古いアイコン,
};

const 他人 = {
  id: "other",
  email: "hanako@example.com",
  name: "花子 高橋",
  userName: "hanako",
  image: 他人のアイコン,
};

const プロフィールを送る = (body: unknown) =>
  app.request("/user/me", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const アイコンの保存先 = () =>
  中身のある画像の保存先({
    [`avatars/${自分の古いアイコン}`]: {
      body: "mine",
      contentType: "image/png",
    },
    [`avatars/${他人のアイコン}`]: {
      body: "other",
      contentType: "image/png",
    },
  });

const JPEGの先頭 = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);

const アイコンを送る = ({
  R2,
  image = new File([JPEGの先頭], "me.png", { type: "image/png" }),
  ほかの値 = {},
}: {
  R2: R2Bucket;
  image?: File;
  ほかの値?: Record<string, string>;
}) => {
  const form = new FormData();
  form.set("image", image);
  for (const [name, value] of Object.entries(ほかの値)) {
    form.set(name, value);
  }
  return app.request("/user/me/image", { method: "PUT", body: form }, { R2 });
};

describe("自分の情報の API", () => {
  const ctx: { db?: DrizzleDb } = {};

  const テストDB = () => {
    if (!ctx.db) {
      throw new Error("テストDBが起動していない");
    }
    return ctx.db;
  };

  const 登録する = (...registered: (typeof users.$inferInsert)[]) =>
    テストDB().insert(users).values(registered);

  const 登録されている人 = () =>
    テストDB().select().from(users).orderBy(asc(users.id));

  beforeAll(async () => {
    ctx.db = await テストDBを起動する();
  });

  beforeEach(async () => {
    await テストDBをリセットする(テストDB());
  });

  afterAll(async () => {
    await テストDBを削除する();
  });

  describe("GET /user/me", () => {
    it("メールアドレスを含む自分の情報を返す", async () => {
      await 登録する(自分, 他人);

      const response = await app.request("/user/me");

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        id: "me",
        displayName: "太郎 田中",
        imageUrl: "/api/avatar/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.png",
        userName: "taro",
        email: "taro@example.com",
      });
    });

    it("まだ登録されていない人には 404 を返す", async () => {
      const response = await app.request("/user/me");

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        message: "ユーザーが見つかりません",
      });
    });
  });

  describe("PATCH /user/me", () => {
    it("表示名を変え、変えた後の自分の情報を返す", async () => {
      await 登録する(自分);

      const response = await プロフィールを送る({ displayName: " 次郎 " });

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        id: "me",
        displayName: "次郎",
        userName: "taro",
      });
    });

    it("他人の id を送っても、変わるのはログイン中の本人だけ", async () => {
      await 登録する(自分, 他人);

      await プロフィールを送る({
        id: "other",
        userId: "other",
        displayName: "次郎",
      });

      expect(await 登録されている人()).toMatchObject([
        { id: "me", name: "次郎" },
        { id: "other", name: "花子 高橋" },
      ]);
    });

    it("バッジ・メールアドレス・アイコンを送っても変わらない", async () => {
      await 登録する(自分);

      await プロフィールを送る({
        displayName: "次郎",
        badges: ["originator"],
        email: "evil@example.com",
        emailVerified: true,
        image: 他人のアイコン,
      });

      expect(await 登録されている人()).toMatchObject([
        {
          name: "次郎",
          badges: [],
          email: "taro@example.com",
          emailVerified: false,
          image: 自分の古いアイコン,
        },
      ]);
    });

    it.each([
      ["空白だけの表示名", { displayName: " 　" }],
      ["31 文字の表示名", { displayName: "あ".repeat(31) }],
      ["使えない文字の ID", { userName: "太郎太郎" }],
      ["変えるものが無い要求", {}],
      ["変えられないものだけの要求", { badges: ["originator"] }],
    ])("%sは 400 で断り、何も変えない", async (_, body) => {
      await 登録する(自分);

      const response = await プロフィールを送る(body);

      expect(response.status).toBe(400);
      expect(await 登録されている人()).toMatchObject([
        { name: "太郎 田中", userName: "taro", badges: [] },
      ]);
    });

    it("自分の ID の大文字と小文字だけを変えられる", async () => {
      await 登録する(自分);

      const response = await プロフィールを送る({ userName: "Taro" });

      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({ userName: "Taro" });
    });

    it("他人が使っている ID は 409 で断る", async () => {
      await 登録する(自分, 他人);

      const response = await プロフィールを送る({ userName: "Hanako" });

      expect(response.status).toBe(409);
    });

    it("まだ登録されていない人には 404 を返す", async () => {
      const response = await プロフィールを送る({ displayName: "次郎" });

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        message: "ユーザーが見つかりません",
      });
    });
  });

  describe("PUT /user/me/image", () => {
    it("申告ではなく中身から決めた種類で保存し、その URL を返す", async () => {
      await 登録する(自分);
      const { R2, 中身 } = アイコンの保存先();

      const response = await アイコンを送る({ R2 });

      expect(response.status).toBe(200);
      const [保存された人] = await 登録されている人();
      expect(保存された人?.image).toMatch(/^[0-9a-f]{32}\.jpg$/);
      expect(await response.json()).toEqual({
        imageUrl: `/api/avatar/${保存された人?.image}`,
      });
      expect(中身.get(`avatars/${保存された人?.image}`)?.contentType).toBe(
        "image/jpeg",
      );
    });

    it("他人の id やアイコンを送っても、消えるのは自分の古いアイコンだけ", async () => {
      await 登録する(自分, 他人);
      const { R2, 中身 } = アイコンの保存先();

      await アイコンを送る({
        R2,
        ほかの値: { id: "other", userId: "other", key: 他人のアイコン },
      });

      expect(中身.has(`avatars/${自分の古いアイコン}`)).toBe(false);
      expect(中身.has(`avatars/${他人のアイコン}`)).toBe(true);
      expect((await 登録されている人())[1]).toMatchObject({
        id: "other",
        image: 他人のアイコン,
      });
    });

    it.each([
      [
        "200KB を超える画像",
        new File([JPEGの先頭, new Uint8Array(204800)], "a.jpg"),
      ],
      ["画像ではない中身", new File(["GIF89a"], "a.jpg")],
    ])("%sは 400 で断り、アイコンを変えない", async (_, image) => {
      await 登録する(自分);
      const { R2, 中身 } = アイコンの保存先();

      const response = await アイコンを送る({ R2, image });

      expect(response.status).toBe(400);
      expect([...中身.keys()]).toEqual([
        `avatars/${自分の古いアイコン}`,
        `avatars/${他人のアイコン}`,
      ]);
    });

    it("まだ登録されていない人には 404 を返し、送られた画像を残さない", async () => {
      const { R2, 中身 } = 中身のある画像の保存先();

      const response = await アイコンを送る({ R2 });

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        message: "ユーザーが見つかりません",
      });
      expect([...中身]).toEqual([]);
    });
  });
});
