import { asc, DrizzleQueryError } from "drizzle-orm";
import { Effect, Layer, ManagedRuntime } from "effect";
import { Hono } from "hono";
import {
  afterAll,
  afterEach,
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

const 大きな本文 = () => {
  const 一度に渡す量 = 64 * 1024;
  const 渡した回数 = { 今: 0 };
  return {
    読んだ量: () => 渡した回数.今 * 一度に渡す量,
    本文: new ReadableStream<Uint8Array>({
      pull: (controller) => {
        if (渡した回数.今 === 800) {
          controller.close();
          return;
        }
        渡した回数.今 += 1;
        controller.enqueue(new Uint8Array(一度に渡す量));
      },
    }),
  };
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

  afterEach(() => {
    vi.restoreAllMocks();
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

    it.each([
      ["変えるものが無い要求", "{}"],
      ["値が null の要求", '{"displayName":null}'],
      ["値が数値の要求", '{"userName":1234}'],
      ["配列の要求", "[]"],
      ["壊れた要求", "{"],
      ["規則に合わない要求", '{"displayName":" "}'],
    ])("%sを断るときは、同じ形の応答を返す", async (_, body) => {
      const response = await app.request("/user/me", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body,
      });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        message: "表示名またはIDの形式が正しくありません",
      });
    });

    it("表示名の制御文字は取り除いて保存する", async () => {
      await 登録する(自分);

      const response = await プロフィールを送る({ displayName: "次\u0000郎" });

      expect(response.status).toBe(200);
      expect(await 登録されている人()).toMatchObject([{ name: "次郎" }]);
    });

    it("DB の失敗では 500 を返し、入力をログにも応答にも出さず、エラーコードをログに残す", async () => {
      const log = vi.spyOn(console, "log").mockImplementation(() => {});
      vi.spyOn(テストDB(), "update").mockImplementation(() => {
        throw new DrizzleQueryError(
          'update "users" set "name" = $1',
          ["秘密の名前", "me"],
          Object.assign(new Error("terminating connection"), { code: "57P01" }),
        );
      });

      const response = await プロフィールを送る({ displayName: "秘密の名前" });

      const ログ = log.mock.calls.flat().map(String).join("\n");
      expect(response.status).toBe(500);
      expect(await response.text()).toBe("予期しないエラーが発生しました");
      expect(ログ).toContain("57P01");
      expect(ログ).not.toContain("秘密の名前");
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

    it("200KB ちょうどの画像を受け取る", async () => {
      await 登録する(自分);
      const { R2 } = アイコンの保存先();

      const response = await アイコンを送る({
        R2,
        image: new File([JPEGの先頭, new Uint8Array(204796)], "a.jpg"),
      });

      expect(response.status).toBe(200);
    });

    it.each([
      ["大きさの申告が無い", {}],
      ["正しく申告された", { "content-length": "52428800" }],
      ["小さいと偽った", { "content-length": "100" }],
      ["数字でない申告の", { "content-length": "abc" }],
    ])("%s大きすぎる本文は、読み切らずに 400 で断る", async (_, 申告) => {
      const { 本文, 読んだ量 } = 大きな本文();
      const { R2, 中身 } = 中身のある画像の保存先();

      const response = await app.request(
        new Request("https://api.example.com/user/me/image", {
          method: "PUT",
          headers: {
            "content-type": "multipart/form-data; boundary=x",
            ...申告,
          },
          body: 本文,
          ...{ duplex: "half" },
        }),
        undefined,
        { R2 },
      );

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        message: "200KB以下のJPEG・PNG・WebPの画像を指定してください",
      });
      expect(読んだ量()).toBeLessThan(1024 * 1024);
      expect([...中身]).toEqual([]);
    });

    it.each([
      ["画像が無い要求", []],
      ["画像の代わりに文字を送る要求", ["text"]],
      ["画像を 2 つ送る要求", [new File(["a"], "a"), new File(["b"], "b")]],
    ])("%sを断るときは、同じ形の応答を返す", async (_, images) => {
      const form = new FormData();
      form.set("other", "1");
      for (const image of images) {
        form.append("image", image);
      }

      const response = await app.request("/user/me/image", {
        method: "PUT",
        body: form,
      });

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        message: "200KB以下のJPEG・PNG・WebPの画像を指定してください",
      });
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
