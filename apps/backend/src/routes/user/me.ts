import { createRoute, OpenAPIHono } from "@hono/zod-openapi";
import { Effect } from "effect";
import type { Context, MiddlewareHandler } from "hono";
import { bodyLimit } from "hono/body-limit";
import { HTTPException } from "hono/http-exception";
import { AuthContext } from "#/domain/auth/principal";
import { R2Storage } from "#/domain/storage/r2";
import { runtime } from "#/infrastructure/runtime";
import type { Bindings } from "#/lib/bindings";
import { 境界エラーレスポンス } from "#/lib/http-error";
import { 自分の情報を取得する } from "#/services/user/fetch-me";
import { アイコンを更新する } from "#/services/user/update-avatar";
import { プロフィールを更新する } from "#/services/user/update-profile";
import { jsonContent, messageSchema } from "../common/openapi";
import {
  meSchema,
  myImageSchema,
  updateMeSchema,
  updateMyImageFormSchema,
} from "./schema";

const 本人が見つからないメッセージ = "ユーザーが見つかりません";
const プロフィールが不正なメッセージ = "表示名またはIDの形式が正しくありません";
const IDが使用済みのメッセージ = "このIDはすでに使われています";
const 画像が不正なメッセージ =
  "200KB以下のJPEG・PNG・WebPの画像を指定してください";

const 画像を送る本文の上限 = 256 * 1024;

const 入力の誤りを伝える = (c: Context) =>
  c.json(
    {
      message:
        c.req.method === "PUT"
          ? 画像が不正なメッセージ
          : プロフィールが不正なメッセージ,
    },
    400,
  );

const 本文の大きさを制限する = bodyLimit({
  maxSize: 画像を送る本文の上限,
  onError: 入力の誤りを伝える,
});

const 申告された大きさを信じない: MiddlewareHandler = async (c, next) => {
  const headers = new Headers(c.req.raw.headers);
  headers.delete("content-length");
  c.req.raw = new Request(c.req.raw, { headers });
  await next();
};

const 本人が見つからない応答 = jsonContent(
  messageSchema(本人が見つからないメッセージ),
  "ログイン中の利用者が登録されていない",
);

const fetchMeRoute = createRoute({
  operationId: "fetchMe",
  method: "get",
  path: "/me",
  responses: {
    200: jsonContent(meSchema, "自分の情報"),
    404: 本人が見つからない応答,
  },
});

const updateMeRoute = createRoute({
  operationId: "updateMe",
  method: "patch",
  path: "/me",
  request: {
    body: {
      content: { "application/json": { schema: updateMeSchema } },
      required: true,
    },
  },
  responses: {
    200: jsonContent(meSchema, "変更した後の自分の情報"),
    400: jsonContent(
      messageSchema(プロフィールが不正なメッセージ),
      "表示名か ID が規則に合わない",
    ),
    404: 本人が見つからない応答,
    409: jsonContent(
      messageSchema(IDが使用済みのメッセージ),
      "ほかの人が使っている ID",
    ),
  },
});

const updateMyImageRoute = createRoute({
  operationId: "updateMyImage",
  method: "put",
  path: "/me/image",
  middleware: [
    本文の大きさを制限する,
    申告された大きさを信じない,
    本文の大きさを制限する,
  ],
  request: {
    body: {
      content: { "multipart/form-data": { schema: updateMyImageFormSchema } },
      required: true,
    },
  },
  responses: {
    200: jsonContent(myImageSchema, "変更した後のアイコン"),
    400: jsonContent(
      messageSchema(画像が不正なメッセージ),
      "画像が大きすぎるか、対応していない形式",
    ),
    404: 本人が見つからない応答,
  },
});

const app = new OpenAPIHono<Bindings>({
  defaultHook: (result, c) => {
    if (!result.success) {
      return 入力の誤りを伝える(c);
    }
  },
});

app.onError((error, c) =>
  error instanceof HTTPException && error.status === 400
    ? 入力の誤りを伝える(c)
    : 境界エラーレスポンス(error),
);

export const meApp = app
  .openapi(fetchMeRoute, async (c) =>
    runtime.runPromise(
      自分の情報を取得する().pipe(
        Effect.map((me) => c.json(me, 200)),
        Effect.catchTag("CurrentUserNotFoundError", () =>
          Effect.succeed(
            c.json({ message: 本人が見つからないメッセージ }, 404),
          ),
        ),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
      ),
    ),
  )
  .openapi(updateMeRoute, async (c) => {
    const { displayName, userName } = c.req.valid("json");

    return runtime.runPromise(
      プロフィールを更新する({ displayName, userName }).pipe(
        Effect.map((me) => c.json(me, 200)),
        Effect.catchTags({
          InvalidProfileError: () =>
            Effect.succeed(
              c.json({ message: プロフィールが不正なメッセージ }, 400),
            ),
          CurrentUserNotFoundError: () =>
            Effect.succeed(
              c.json({ message: 本人が見つからないメッセージ }, 404),
            ),
          UserNameTakenError: () =>
            Effect.succeed(c.json({ message: IDが使用済みのメッセージ }, 409)),
        }),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
      ),
    );
  })
  .openapi(updateMyImageRoute, async (c) => {
    const { image } = c.req.valid("form");

    return runtime.runPromise(
      アイコンを更新する(image).pipe(
        Effect.map((updated) => c.json(updated, 200)),
        Effect.catchTags({
          InvalidAvatarError: () =>
            Effect.succeed(c.json({ message: 画像が不正なメッセージ }, 400)),
          CurrentUserNotFoundError: () =>
            Effect.succeed(
              c.json({ message: 本人が見つからないメッセージ }, 404),
            ),
        }),
        Effect.tapError((error) => Effect.logError(error.message)),
        Effect.provideService(AuthContext, { userId: c.get("userId") }),
        Effect.provideService(R2Storage, c.env.R2),
      ),
    );
  });
