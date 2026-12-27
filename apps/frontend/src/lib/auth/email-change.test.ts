import { describe, expect, it, vi } from "vitest";
import { type EmailChangeResult, startEmailChange } from "./email-change";

const aSender = (result: EmailChangeResult = { ok: true }) =>
  vi.fn(async (_email: string) => result);

describe("メールアドレスの変更を始める", () => {
  it("新しいアドレスへコードを送る", async () => {
    const sendCode = aSender();

    const result = await startEmailChange({
      currentEmail: "old@example.com",
      email: "new@example.com",
      sendCode,
    });

    expect(result).toEqual({ ok: true });
    expect(sendCode.mock.calls).toEqual([["new@example.com"]]);
  });

  it("大文字と小文字だけが違う今のアドレスには、コードを送らず断る", async () => {
    const sendCode = aSender();

    const result = await startEmailChange({
      currentEmail: "old@example.com",
      email: "Old@Example.com",
      sendCode,
    });

    expect(result).toEqual({ ok: false, reason: "sameAsCurrent" });
    expect(sendCode).not.toHaveBeenCalled();
  });

  it("今のアドレスが無い人にもコードを送る", async () => {
    const sendCode = aSender();

    await startEmailChange({
      currentEmail: null,
      email: "new@example.com",
      sendCode,
    });

    expect(sendCode).toHaveBeenCalledOnce();
  });

  it("送信の失敗の理由をそのまま返す", async () => {
    const result = await startEmailChange({
      currentEmail: "old@example.com",
      email: "new@example.com",
      sendCode: aSender({ ok: false, reason: "notFresh" }),
    });

    expect(result).toEqual({ ok: false, reason: "notFresh" });
  });
});
