import { OpenAPIHono } from "@hono/zod-openapi";
import { 認証の要求に応える } from "./lib/auth";
import type { Bindings } from "./lib/bindings";
import { ログイン状態Middleware } from "./lib/current-user";
import { 応答の後の預け先 } from "./lib/execution-context";
import { 境界エラーレスポンス } from "./lib/http-error";
import {
  メールの要求の回数を制限するMiddleware,
  メールを送りうる経路,
} from "./lib/mail-rate-limit";
import { キャッシュ無効化Middleware } from "./lib/no-store";
import { 同一オリジンMiddleware } from "./lib/same-origin";
import { avatarApp } from "./routes/avatar/app";
import { invitationApp } from "./routes/invitation/app";
import { notificationApp } from "./routes/notification/app";
import { pdApp } from "./routes/pd/app";
import { rePdApp } from "./routes/repd/app";
import { supportApp } from "./routes/support/app";
import { userApp } from "./routes/user/app";

const app = new OpenAPIHono<Bindings>();
app.onError((エラー) => 境界エラーレスポンス(エラー));
app.use("*", キャッシュ無効化Middleware);
app.use("*", 同一オリジンMiddleware);
app.on("POST", メールを送りうる経路, メールの要求の回数を制限するMiddleware);

app.all("/api/auth/*", (c) =>
  認証の要求に応える({
    request: c.req.raw,
    応答の後に行う: 応答の後の預け先(c),
  }),
);
app.route("/api/avatar", avatarApp);
app.route("/api/support", supportApp);
app.all("/api/avatar/*", (c) => c.notFound());
app.all("/api/support/*", (c) => c.notFound());

app.use("*", ログイン状態Middleware);

export const ルート = app
  .route("/api/invitation", invitationApp)
  .route("/api/user", userApp)
  .route("/api/pd", pdApp)
  .route("/api/repd", rePdApp)
  .route("/api/notifications", notificationApp);

export const openApiDocument = () =>
  ルート.getOpenAPIDocument({
    openapi: "3.1.0",
    info: {
      title: "PDCXA API",
      version: "1.0.0",
    },
  });

ルート.doc("/api/doc", {
  openapi: "3.1.0",
  info: {
    title: "PDCXA API",
    version: "1.0.0",
  },
});

export default {
  port: 8787,
  fetch: app.fetch,
};
