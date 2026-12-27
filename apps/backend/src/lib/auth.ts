import { Effect } from "effect";
import {
  type Auth,
  type ログインの状態,
  認証を作る,
} from "#/infrastructure/auth/create-auth";
import { runtime } from "#/infrastructure/runtime";
import { type 応答の後に行う, 応答の後の受け口を作る } from "./after-response";
import { 認証の招待をつなぐ } from "./auth-invitation";
import { 認証のメールをつなぐ } from "./auth-mail";
import { db } from "./db";
import { 環境変数がそろっているか確かめる, 環境変数を読む } from "./env";

const 受け口 = 応答の後の受け口を作る();
const 作った認証: { 実体?: Auth } = {};

const 環境変数を確かめて認証を作る = (): Auth => {
  環境変数がそろっているか確かめる();
  return 認証を作る({
    db,
    appUrl: 環境変数を読む("APP_URL"),
    secret: 環境変数を読む("BETTER_AUTH_SECRET"),
    ...認証のメールをつなぐ((effect) => runtime.runPromise(effect)),
    ...認証の招待をつなぐ((effect) => runtime.runPromise(effect)),
    待つ: (ミリ秒) => runtime.runPromise(Effect.sleep(ミリ秒)),
    応答の後に行う: 受け口.渡す,
  });
};

export const 認証を取得する = (): Auth => {
  作った認証.実体 ??= 環境変数を確かめて認証を作る();
  return 作った認証.実体;
};

export const 認証の要求に応える = ({
  request,
  応答の後に行う,
}: {
  request: Request;
  応答の後に行う: 応答の後に行う;
}): Promise<Response> =>
  受け口.要求の中で行う({
    応答の後に行う,
    処理: async () => 認証を取得する().handler(request),
  });

export const ログイン中の人を確かめる = ({
  headers,
  応答の後に行う,
}: {
  headers: Headers;
  応答の後に行う: 応答の後に行う;
}): Promise<ログインの状態> =>
  受け口.要求の中で行う({
    応答の後に行う,
    処理: async () => 認証を取得する().ログイン中の人を確かめる(headers),
  });
