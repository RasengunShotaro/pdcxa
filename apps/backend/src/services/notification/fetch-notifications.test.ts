import { describe, expect, it } from "vitest";
import type { RawNotification } from "#/domain/notification/types";
import type { UserDetail } from "#/domain/user/service";
import { 通知にユーザーを反映する } from "./fetch-notifications";

const 通知 = (
  actorUserId: string,
  overrides: Partial<RawNotification> = {},
): RawNotification => ({
  kind: "pdLike",
  actorUserId,
  pdId: "pd-1",
  rePdId: null,
  content: "本文",
  mentions: [],
  createdAt: new Date("2026-06-24T00:00:00.000Z"),
  ...overrides,
});

const ユーザー = (
  id: string,
  overrides: Partial<UserDetail> = {},
): UserDetail => ({
  id,
  firstName: "太郎",
  lastName: "田中",
  imageUrl: "https://example.com/a.png",
  userName: "taro",
  badges: [],
  ...overrides,
});

describe("通知にユーザーを反映する", () => {
  it("行為者IDに一致するユーザー詳細を紐付ける", () => {
    const result = 通知にユーザーを反映する({
      items: [通知("user-1")],
      users: [ユーザー("user-1")],
    });

    expect(result[0].actor.id).toBe("user-1");
    expect(result[0].actor.userName).toBe("taro");
  });

  it("行為者が見つからない場合は不明な行為者で埋める", () => {
    const result = 通知にユーザーを反映する({
      items: [通知("missing")],
      users: [],
    });

    expect(result[0].actor).toEqual({
      id: "missing",
      firstName: null,
      lastName: null,
      imageUrl: "",
      userName: null,
      badges: [],
    });
  });

  it("抜粋のメンションを今の ID に置き換えてから100字に切る", () => {
    const result = 通知にユーザーを反映する({
      items: [
        通知("user-1", {
          content: `@old ${"あ".repeat(95)}`,
          mentions: [{ handle: "old", userId: "user-2" }],
        }),
      ],
      users: [ユーザー("user-2", { userName: "new_name" })],
    });

    expect(result[0].excerpt).toBe(`@new_name ${"あ".repeat(90)}…`);
  });

  it("退会した人のメンションは投稿時の文字のまま", () => {
    const result = 通知にユーザーを反映する({
      items: [
        通知("user-1", {
          content: "@old 今日暇？",
          mentions: [{ handle: "old", userId: "user-left" }],
        }),
      ],
      users: [],
    });

    expect(result[0].excerpt).toBe("@old 今日暇？");
  });

  it("本文の全文と宛先の一覧は通知に載せない", () => {
    const result = 通知にユーザーを反映する({
      items: [通知("user-1")],
      users: [],
    });

    expect(Object.keys(result[0]).toSorted()).toEqual([
      "actor",
      "actorUserId",
      "createdAt",
      "excerpt",
      "kind",
      "pdId",
      "rePdId",
    ]);
  });
});
