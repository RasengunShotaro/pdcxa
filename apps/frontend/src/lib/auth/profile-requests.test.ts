import { describe, expect, it } from "vitest";
import { ApiError } from "../api-error";
import {
  createUpdateProfileHandle,
  createUpdateProfileName,
} from "./profile-requests";

const createServer = (failure?: Error) => {
  const received: unknown[] = [];
  return {
    received,
    updateMe: async (body: unknown) => {
      received.push(body);
      if (failure) {
        throw failure;
      }
    },
  };
};

describe("表示名の変更", () => {
  it("表示名だけを送り、IDは送らない", async () => {
    const { received, updateMe } = createServer();

    await createUpdateProfileName({ updateMe })("山田 太郎");

    expect(received).toEqual([{ displayName: "山田 太郎" }]);
  });

  it("断られたら、呼び出し元に失敗を伝える", async () => {
    const { updateMe } = createServer(new ApiError(500));

    await expect(
      createUpdateProfileName({ updateMe })("山田 太郎"),
    ).rejects.toThrow();
  });
});

describe("IDの変更", () => {
  it("新しいIDだけを送る", async () => {
    const { received, updateMe } = createServer();

    const result = await createUpdateProfileHandle({
      updateMe,
      currentHandle: "taro",
    })("jiro");

    expect(result).toEqual({ ok: true });
    expect(received).toEqual([{ userName: "jiro" }]);
  });

  it("今のIDと同じなら、送らずに成功にする", async () => {
    const { received, updateMe } = createServer();

    const result = await createUpdateProfileHandle({
      updateMe,
      currentHandle: "taro",
    })("taro");

    expect(result).toEqual({ ok: true });
    expect(received).toEqual([]);
  });

  it.each([
    { failure: new ApiError(409), reason: "taken" },
    { failure: new ApiError(400), reason: "unknown" },
    { failure: new ApiError(429), reason: "unknown" },
    { failure: new ApiError(500), reason: "unknown" },
    { failure: new TypeError("Failed to fetch"), reason: "unknown" },
  ])(
    "$failure.message のときは $reason と伝える",
    async ({ failure, reason }) => {
      const { updateMe } = createServer(failure);

      const result = await createUpdateProfileHandle({
        updateMe,
        currentHandle: "taro",
      })("jiro");

      expect(result).toEqual({ ok: false, reason });
    },
  );
});
