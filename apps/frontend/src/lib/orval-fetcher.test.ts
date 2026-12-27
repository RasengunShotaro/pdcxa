import { describe, expect, it } from "vitest";
import { handleOrvalResponse, requestApi } from "./orval-fetcher";

const createApi = (status: number) => {
  const requests: { path: string; init: RequestInit | undefined }[] = [];
  const expirations: string[] = [];
  return {
    requests,
    expirations,
    send: async (path: string, init?: RequestInit) => {
      requests.push({ path, init });
      return new Response("{}", { status });
    },
    onSessionExpired: () => {
      expirations.push("expired");
    },
  };
};

describe("requestApi", () => {
  it("渡されたパスを、接頭辞を足さずに同じドメインで呼ぶ", async () => {
    const { requests, send, onSessionExpired } = createApi(200);

    await requestApi({ path: "/api/pd", send, onSessionExpired });

    expect(requests[0].path).toBe("/api/pd");
  });

  it("認証の情報をヘッダーに付けず、渡された指定のまま送る", async () => {
    const { requests, send, onSessionExpired } = createApi(200);
    const options = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    };

    await requestApi({ path: "/api/pd", options, send, onSessionExpired });

    expect(requests[0].init).toEqual({
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
  });

  it("ログインが切れていると断られたら知らせて、呼び出し元にも失敗を返す", async () => {
    const { expirations, send, onSessionExpired } = createApi(401);

    await expect(
      requestApi({ path: "/api/pd", send, onSessionExpired }),
    ).rejects.toThrow("API request failed: 401");
    expect(expirations).toEqual(["expired"]);
  });

  it.each([200, 403, 500])(
    "%i の応答は、ログイン切れとして扱わない",
    async (status) => {
      const { expirations, send, onSessionExpired } = createApi(status);

      await Promise.allSettled([
        requestApi({ path: "/api/pd", send, onSessionExpired }),
      ]);

      expect(expirations).toEqual([]);
    },
  );
});

describe("API レスポンスを envelope に変換する", () => {
  it("成功レスポンスの JSON ボディを data に載せて返す", async () => {
    const res = new Response(JSON.stringify({ message: "ok" }), {
      status: 200,
    });

    const result = await handleOrvalResponse<{ data: { message: string } }>(
      res,
    );

    expect(result.data).toEqual({ message: "ok" });
  });

  it("失敗レスポンスでは HTTP ステータス付きの例外を投げる", async () => {
    const res = new Response("internal error", { status: 500 });

    await expect(handleOrvalResponse(res)).rejects.toThrow(
      "API request failed: 500",
    );
  });

  it("成功レスポンスのボディが壊れた JSON でも例外を投げず空オブジェクトを返す", async () => {
    const res = new Response("<<not json>>", { status: 200 });

    const result = await handleOrvalResponse<{ data: unknown }>(res);

    expect(result.data).toEqual({});
  });

  it("本文を持たない成功レスポンスでは data を空オブジェクトにする", async () => {
    const res = new Response(null, { status: 204 });

    const result = await handleOrvalResponse<{ data: unknown; status: number }>(
      res,
    );

    expect(result.data).toEqual({});
    expect(result.status).toBe(204);
  });

  it("画像レスポンスでは data に画像データを載せて返す", async () => {
    const res = new Response(new Uint8Array([1, 2, 3]), {
      status: 200,
      headers: { "Content-Type": "image/jpeg" },
    });

    const result = await handleOrvalResponse<{ data: Blob }>(res);

    expect(result.data).toBeInstanceOf(Blob);
  });
});
