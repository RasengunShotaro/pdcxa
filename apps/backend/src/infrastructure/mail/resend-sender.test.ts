import { Effect, Fiber, Result } from "effect";
import { TestClock } from "effect/testing";
import { describe, expect, it } from "vitest";
import { MailSendError } from "#/domain/errors";
import type { メール } from "#/domain/mail/sender";
import { Resendで送る } from "./resend-sender";

const 送信先の代わり = (respond: () => Promise<Response>) => {
  const requests: Request[] = [];
  const fetch = (input: string, init: RequestInit) => {
    requests.push(new Request(input, init));
    return respond();
  };
  return { requests, fetch };
};

const 受け付ける = async () => Response.json({ id: "mail-1" });

const ログインのメール: メール = {
  kind: "sign-in",
  to: "taro@example.com",
  code: "482913",
};

const 送った結果 = ({
  fetch,
  apiKey = "re_test",
}: {
  fetch: (input: string, init: RequestInit) => Promise<Response>;
  apiKey?: string;
}) =>
  Effect.runPromise(
    Effect.result(Resendで送る({ apiKey, fetch }).送る(ログインのメール)),
  );

describe("Resendで送る", () => {
  it("差出人・宛先・件名・2 つの形式の本文だけを渡す", async () => {
    const { requests, fetch } = 送信先の代わり(受け付ける);

    await 送った結果({ fetch });

    expect(await requests[0]?.json()).toEqual({
      from: "PDCXA <support@pdcxa.com>",
      to: "taro@example.com",
      subject: expect.stringContaining("確認コード"),
      html: expect.stringContaining("482913"),
      text: expect.stringContaining("482913"),
    });
  });

  it("送信の窓口に、鍵と送り手の名前を付けて 1 回だけ頼む", async () => {
    const { requests, fetch } = 送信先の代わり(受け付ける);

    await 送った結果({ fetch, apiKey: "re_dummy" });

    expect(
      requests.map(({ method, url, headers }) => ({
        method,
        url,
        authorization: headers.get("authorization"),
        contentType: headers.get("content-type"),
        userAgent: headers.get("user-agent"),
      })),
    ).toEqual([
      {
        method: "POST",
        url: "https://api.resend.com/emails",
        authorization: "Bearer re_dummy",
        contentType: "application/json",
        userAgent: "mail-sender/1.0",
      },
    ]);
  });

  it("受け付けられたら成功する", async () => {
    const { fetch } = 送信先の代わり(受け付ける);

    expect(Result.isSuccess(await 送った結果({ fetch }))).toBe(true);
  });

  it("断られたら、状態コードとエラーの種類だけを伝える", async () => {
    const { fetch } = 送信先の代わり(async () =>
      Response.json(
        {
          statusCode: 422,
          name: "validation_error",
          message: "Invalid `to` field: taro@example.com 482913",
        },
        { status: 422 },
      ),
    );

    expect(await 送った結果({ fetch })).toEqual(
      Result.fail(
        new MailSendError({
          message: "メールの送信を断られた: 422 validation_error",
        }),
      ),
    );
  });

  it.each([
    ["形式の違う応答", "<html>taro@example.com</html>"],
    ["種類の欄に宛先が入った応答", `{"name":"taro@example.com"}`],
  ])("%sで断られたら、状態コードだけを伝える", async (_, body) => {
    const { fetch } = 送信先の代わり(
      async () => new Response(body, { status: 503 }),
    );

    expect(await 送った結果({ fetch })).toEqual(
      Result.fail(
        new MailSendError({ message: "メールの送信を断られた: 503" }),
      ),
    );
  });

  it("通信に失敗したら、宛先とコードを含めずに失敗を伝える", async () => {
    const { fetch } = 送信先の代わり(() =>
      Promise.reject(new TypeError("failed: taro@example.com 482913")),
    );

    expect(await 送った結果({ fetch })).toEqual(
      Result.fail(
        new MailSendError({ message: "メールの送信先と通信できない" }),
      ),
    );
  });

  it("文面を作れない不具合は、通信の失敗とせずに不具合のまま伝える", async () => {
    const { requests, fetch } = 送信先の代わり(受け付ける);
    const 文面を作れないメール: メール = {
      kind: "invitation",
      to: "guest@example.com",
      url: "https://pdcxa.com/signup",
      get 招待した人の名前(): string {
        throw new Error("文面の不具合");
      },
    };

    const sending = Effect.runPromise(
      Effect.result(
        Resendで送る({ apiKey: "re_test", fetch }).送る(文面を作れないメール),
      ),
    );

    await expect(sending).rejects.toThrow("文面の不具合");
    expect(requests).toEqual([]);
  });

  it("応答が無いまま 10 秒たったら打ち切る", async () => {
    const { requests, fetch } = 送信先の代わり(() => new Promise(() => {}));

    const result = await Effect.runPromise(
      Effect.gen(function* () {
        const fiber = yield* Effect.forkChild(
          Effect.result(
            Resendで送る({ apiKey: "re_test", fetch }).送る(ログインのメール),
          ),
          { startImmediately: true },
        );
        yield* TestClock.adjust("10 seconds");
        return yield* Fiber.join(fiber);
      }).pipe(Effect.provide(TestClock.layer())),
    );

    expect(result).toEqual(
      Result.fail(
        new MailSendError({ message: "メールの送信が時間内に終わらない" }),
      ),
    );
    expect(requests[0]?.signal.aborted).toBe(true);
  });

  it.each([undefined, "", "  "])(
    "鍵が %j なら、足りない設定の名前を伝えて送らない",
    async (apiKey) => {
      const { requests, fetch } = 送信先の代わり(受け付ける);

      const result = await Effect.runPromise(
        Effect.result(Resendで送る({ apiKey, fetch }).送る(ログインのメール)),
      );

      expect(result).toEqual(
        Result.fail(
          new MailSendError({ message: "RESEND_API_KEY が設定されていない" }),
        ),
      );
      expect(requests).toEqual([]);
    },
  );
});
