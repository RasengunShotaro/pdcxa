import { describe, expect, it } from "vitest";
import { createAuthTestServer } from "@/lib/auth/auth-test-server";
import { createAddPasskey, createPasskeyRequests } from "./passkey-requests";

describe("createPasskeyRequests", () => {
  it("登録済みのパスキーを、名前と登録日で返す", async () => {
    const { client, requests } = createAuthTestServer({
      status: 200,
      body: [
        {
          id: "passkey_1",
          name: "Mac の Chrome",
          publicKey: "key",
          userId: "user_a",
          credentialID: "credential",
          counter: 0,
          deviceType: "multiDevice",
          backedUp: true,
          createdAt: "2026-12-27T09:30:00.000Z",
        },
        { id: "passkey_2", name: null, createdAt: null },
      ],
    });

    const passkeys = await createPasskeyRequests(client).list();

    expect(passkeys).toEqual([
      {
        id: "passkey_1",
        name: "Mac の Chrome",
        createdAt: new Date("2026-12-27T09:30:00.000Z"),
      },
      { id: "passkey_2", name: null, createdAt: null },
    ]);
    expect(requests).toMatchObject([
      { method: "GET", path: "/api/auth/passkey/list-user-passkeys" },
    ]);
  });

  it("一覧を読めなかったら、空の一覧にせず失敗にする", async () => {
    const { client } = createAuthTestServer({ status: 500 });

    await expect(createPasskeyRequests(client).list()).rejects.toThrow();
  });

  it("選んだパスキーの名前を変える", async () => {
    const { client, requests } = createAuthTestServer({
      status: 200,
      body: { passkey: { id: "passkey_1" } },
    });

    const result = await createPasskeyRequests(client).rename({
      id: "passkey_1",
      name: "仕事用の Mac",
    });

    expect(result).toEqual({ ok: true });
    expect(requests).toEqual([
      {
        method: "POST",
        path: "/api/auth/passkey/update-passkey",
        body: { id: "passkey_1", name: "仕事用の Mac" },
      },
    ]);
  });

  it("選んだパスキーを削除する", async () => {
    const { client, requests } = createAuthTestServer({
      status: 200,
      body: { status: true },
    });

    const result = await createPasskeyRequests(client).remove("passkey_1");

    expect(result).toEqual({ ok: true });
    expect(requests).toEqual([
      {
        method: "POST",
        path: "/api/auth/passkey/delete-passkey",
        body: { id: "passkey_1" },
      },
    ]);
  });

  it("ログインから時間がたって削除を断られたら、本人確認が要ると伝える", async () => {
    const { client } = createAuthTestServer({
      status: 403,
      body: { code: "SESSION_NOT_FRESH", message: "Session is not fresh" },
    });

    const result = await createPasskeyRequests(client).remove("passkey_1");

    expect(result).toEqual({ ok: false, reason: "notFresh" });
  });
});

describe("createAddPasskey", () => {
  it("付けた名前でパスキーの登録を始める", async () => {
    const { client, requests } = createAuthTestServer({ status: 500 });

    await createAddPasskey(client)("Mac");

    expect(requests).toMatchObject([
      {
        method: "GET",
        path: "/api/auth/passkey/generate-register-options?name=Mac",
      },
    ]);
  });

  it("ログインから時間がたって追加を断られたら、本人確認が要ると伝える", async () => {
    const { client } = createAuthTestServer({
      status: 403,
      body: { code: "SESSION_NOT_FRESH", message: "Session is not fresh" },
    });

    expect(await createAddPasskey(client)("Mac")).toEqual({
      ok: false,
      reason: "notFresh",
    });
  });
});
