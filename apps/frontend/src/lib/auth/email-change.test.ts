import { describe, expect, it, vi } from "vitest";
import {
  confirmEmailChange,
  type EmailAccount,
  type EmailAddressEntry,
  startEmailChange,
} from "./email-change";

const anAddress = (
  overrides: Partial<EmailAddressEntry> = {},
): EmailAddressEntry => ({
  id: "email_old",
  emailAddress: "old@example.com",
  isVerified: true,
  sendCode: vi.fn(async () => undefined),
  verifyCode: vi.fn(async () => true),
  remove: vi.fn(async () => undefined),
  ...overrides,
});

const aNewAddress = (overrides: Partial<EmailAddressEntry> = {}) =>
  anAddress({
    id: "email_new",
    emailAddress: "new@example.com",
    isVerified: false,
    ...overrides,
  });

const anAccount = (overrides: Partial<EmailAccount> = {}): EmailAccount => ({
  load: vi.fn(async () => ({
    primaryId: "email_old",
    addresses: [anAddress()],
  })),
  add: vi.fn(async () => aNewAddress()),
  setPrimary: vi.fn(async (id: string) => id),
  isOnline: () => true,
  ...overrides,
});

const accountWith = (
  addresses: readonly EmailAddressEntry[],
  overrides: Partial<EmailAccount> = {},
) =>
  anAccount({
    load: vi.fn(async () => ({ primaryId: "email_old", addresses })),
    ...overrides,
  });

describe("メールアドレス変更の開始", () => {
  it("新しいアドレスを追加して確認コードを送り、まだ切り替えない", async () => {
    const added = aNewAddress();
    const account = anAccount({ add: vi.fn(async () => added) });

    const result = await startEmailChange({
      account,
      email: "new@example.com",
    });

    expect(result).toEqual({ ok: true, step: "codeSent" });
    expect(account.add).toHaveBeenCalledWith("new@example.com");
    expect(added.sendCode).toHaveBeenCalledOnce();
    expect(account.setPrimary).not.toHaveBeenCalled();
  });

  it("追加済みで未確認のアドレスは、追加し直さずコードだけ送る", async () => {
    const pending = aNewAddress();
    const account = accountWith([anAddress(), pending]);

    const result = await startEmailChange({
      account,
      email: "New@Example.com",
    });

    expect(result).toEqual({ ok: true, step: "codeSent" });
    expect(account.add).not.toHaveBeenCalled();
    expect(pending.sendCode).toHaveBeenCalledOnce();
  });

  it("確認済みのアドレスは、コードを送らずに切り替える", async () => {
    const old = anAddress();
    const verified = aNewAddress({ isVerified: true });
    const account = accountWith([old, verified]);

    const result = await startEmailChange({
      account,
      email: "new@example.com",
    });

    expect(result).toEqual({
      ok: true,
      step: "changed",
      previousEmail: "removed",
    });
    expect(verified.sendCode).not.toHaveBeenCalled();
    expect(account.setPrimary).toHaveBeenCalledWith("email_new");
    expect(old.remove).toHaveBeenCalledOnce();
  });

  it("大文字小文字だけが違う現在のアドレスは、同じアドレスとして断る", async () => {
    const account = anAccount();

    const result = await startEmailChange({
      account,
      email: "OLD@example.com",
    });

    expect(result).toEqual({ ok: false, reason: "sameAsCurrent" });
    expect(account.add).not.toHaveBeenCalled();
  });

  it("通信できないときは、コードを送ったことにしない", async () => {
    const account = anAccount({ isOnline: () => false });

    const result = await startEmailChange({
      account,
      email: "new@example.com",
    });

    expect(result).toEqual({ ok: false, reason: "offline" });
  });

  it("コードを送る途中で通信が切れたら、送ったことにしない", async () => {
    let online = true;
    const account = anAccount({
      add: vi.fn(async () =>
        aNewAddress({
          sendCode: vi.fn(async () => {
            online = false;
          }),
        }),
      ),
      isOnline: () => online,
    });

    const result = await startEmailChange({
      account,
      email: "new@example.com",
    });

    expect(result).toEqual({ ok: false, reason: "offline" });
  });
});

describe("メールアドレス変更の確定", () => {
  it("コードが合うと切り替えてから以前のアドレスを削除する", async () => {
    const calls: string[] = [];
    const old = anAddress({
      remove: vi.fn(async () => {
        calls.push("remove");
      }),
    });
    const account = accountWith([old, aNewAddress()], {
      setPrimary: vi.fn(async () => {
        calls.push("setPrimary");
        return "email_new";
      }),
    });

    const result = await confirmEmailChange({
      account,
      email: "new@example.com",
      code: "123456",
    });

    expect(result).toEqual({
      ok: true,
      step: "changed",
      previousEmail: "removed",
    });
    expect(calls).toEqual(["setPrimary", "remove"]);
  });

  it("確認済みにならなかったときは切り替えない", async () => {
    const account = accountWith([
      anAddress(),
      aNewAddress({ verifyCode: vi.fn(async () => false) }),
    ]);

    const result = await confirmEmailChange({
      account,
      email: "new@example.com",
      code: "000000",
    });

    expect(result).toEqual({ ok: false, reason: "incorrectCode" });
    expect(account.setPrimary).not.toHaveBeenCalled();
  });

  it("前回コードの確認まで済んでいれば、コードを使い回さず切り替える", async () => {
    const verified = aNewAddress({ isVerified: true });
    const account = accountWith([anAddress(), verified]);

    await confirmEmailChange({
      account,
      email: "new@example.com",
      code: "123456",
    });

    expect(verified.verifyCode).not.toHaveBeenCalled();
    expect(account.setPrimary).toHaveBeenCalledWith("email_new");
  });

  it("切り替えに失敗したら以前のアドレスを削除しない", async () => {
    const old = anAddress();
    const account = accountWith([old, aNewAddress()], {
      setPrimary: vi.fn(async () => {
        throw new Error("cancelled");
      }),
    });

    const change = confirmEmailChange({
      account,
      email: "new@example.com",
      code: "123456",
    });

    await expect(change).rejects.toThrow("cancelled");
    expect(old.remove).not.toHaveBeenCalled();
  });

  it("切り替えの応答が以前のアドレスのままなら、失敗として扱い以前のアドレスを削除しない", async () => {
    const old = anAddress();
    const account = accountWith([old, aNewAddress()], {
      setPrimary: vi.fn(async () => "email_old"),
    });

    const result = await confirmEmailChange({
      account,
      email: "new@example.com",
      code: "123456",
    });

    expect(result).toEqual({ ok: false, reason: "unknown" });
    expect(old.remove).not.toHaveBeenCalled();
  });

  it("以前のアドレスが無いアカウントでは、残っているものは無いと伝える", async () => {
    const account = anAccount({
      load: vi.fn(async () => ({
        primaryId: null,
        addresses: [aNewAddress()],
      })),
    });

    const result = await confirmEmailChange({
      account,
      email: "new@example.com",
      code: "123456",
    });

    expect(result).toEqual({
      ok: true,
      step: "changed",
      previousEmail: "removed",
    });
  });

  it("以前のアドレスの削除だけ失敗したら、変更済みで残っていると伝える", async () => {
    const old = anAddress({
      remove: vi.fn(async () => {
        throw new Error("failed");
      }),
    });
    const account = accountWith([old, aNewAddress()]);

    const result = await confirmEmailChange({
      account,
      email: "new@example.com",
      code: "123456",
    });

    expect(result).toEqual({
      ok: true,
      step: "changed",
      previousEmail: "remains",
    });
  });

  it("既に切り替え済みのアドレスを確定しても、そのアドレスを削除しない", async () => {
    const current = aNewAddress({ isVerified: true });
    const account = anAccount({
      load: vi.fn(async () => ({
        primaryId: "email_new",
        addresses: [anAddress(), current],
      })),
    });

    const result = await confirmEmailChange({
      account,
      email: "new@example.com",
      code: "123456",
    });

    expect(result).toEqual({
      ok: true,
      step: "changed",
      previousEmail: "remains",
    });
    expect(current.remove).not.toHaveBeenCalled();
  });

  it("変更先のアドレスが見つからなければ原因不明として扱う", async () => {
    const account = anAccount();

    const result = await confirmEmailChange({
      account,
      email: "new@example.com",
      code: "123456",
    });

    expect(result).toEqual({ ok: false, reason: "unknown" });
  });

  it("通信が切れて確認できなかったコードを、間違いとは扱わない", async () => {
    let online = true;
    const unconfirmed = aNewAddress({
      verifyCode: vi.fn(async () => {
        online = false;
        return false;
      }),
    });
    const account = accountWith([anAddress(), unconfirmed], {
      isOnline: () => online,
    });

    const result = await confirmEmailChange({
      account,
      email: "new@example.com",
      code: "123456",
    });

    expect(result).toEqual({ ok: false, reason: "offline" });
  });

  it("切り替えの途中で通信が切れたら、通信の失敗として扱う", async () => {
    let online = true;
    const account = accountWith([anAddress(), aNewAddress()], {
      setPrimary: vi.fn(async () => {
        online = false;
        return "email_old";
      }),
      isOnline: () => online,
    });

    const result = await confirmEmailChange({
      account,
      email: "new@example.com",
      code: "123456",
    });

    expect(result).toEqual({ ok: false, reason: "offline" });
  });

  it("以前のアドレスを削除する途中で通信が切れたら、残っていると伝える", async () => {
    let online = true;
    const old = anAddress({
      remove: vi.fn(async () => {
        online = false;
      }),
    });
    const account = accountWith([old, aNewAddress()], {
      isOnline: () => online,
    });

    const result = await confirmEmailChange({
      account,
      email: "new@example.com",
      code: "123456",
    });

    expect(result).toEqual({
      ok: true,
      step: "changed",
      previousEmail: "remains",
    });
  });
});
