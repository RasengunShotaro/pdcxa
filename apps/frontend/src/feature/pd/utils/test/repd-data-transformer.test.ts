import { describe, expect, test } from "vitest";
import type { RawRePd } from "../../types/pd";
import {
  RePdのユーザーIDリストを抽出する,
  RePdを詳細化する,
} from "../repd-data-transformer";
import { UserDetailMother } from "./utils";

const RawRePdMother = (override: Partial<RawRePd>): RawRePd => ({
  id: "repd-1",
  pdId: "pd-1",
  content: "とても参考になりました",
  createdAt: "2024-01-01T00:00:00.000Z",
  userId: "user-1",
  likeCount: 0,
  likes: [],
  mentions: [],
  isMyRePd: false,
  ...override,
});

describe("RePdのユーザーIDリストを抽出する", () => {
  test("投稿者・いいねした人・宛先のユーザーを重複なく取得の対象にする", () => {
    const rawRePds = [
      RawRePdMother({
        userId: "user-1",
        likes: [{ userId: "user-2" }],
        mentions: [
          { handle: "taro", userId: "user-taro" },
          { handle: "one", userId: "user-1" },
        ],
      }),
    ];

    const result = RePdのユーザーIDリストを抽出する(rawRePds);

    expect(result.toSorted()).toEqual(["user-1", "user-2", "user-taro"]);
  });
});

describe("RePdを詳細化する", () => {
  test("宛先に今の ID を付け、情報が取れない人は除く", () => {
    const rawRePds = [
      RawRePdMother({
        mentions: [
          { handle: "old", userId: "user-taro" },
          { handle: "left", userId: "user-left" },
        ],
      }),
    ];
    const userDetails = [
      UserDetailMother({ id: "user-taro", userName: "new" }),
    ];

    const [result] = RePdを詳細化する(rawRePds, userDetails);

    expect(result.mentions).toEqual([
      { handle: "old", userId: "user-taro", userName: "new" },
    ]);
  });

  test("投稿者の userDetail を紐付ける", () => {
    const rawRePds = [RawRePdMother({ userId: "user-1" })];
    const userDetails = [
      UserDetailMother({
        id: "user-1",
        firstName: "花子",
        lastName: "鈴木",
        userName: "hanako",
        imageUrl: "https://example.com/hanako.jpg",
      }),
    ];

    const [result] = RePdを詳細化する(rawRePds, userDetails);

    expect(result.userDetail).toEqual({
      id: "user-1",
      userFullName: "花子 鈴木",
      imageUrl: "https://example.com/hanako.jpg",
      userName: "hanako",
      badges: [],
    });
  });

  test("投稿者に付いているバッジを RePd の投稿者情報に載せる", () => {
    const rawRePds = [RawRePdMother({ userId: "user-1" })];
    const userDetails = [
      UserDetailMother({ id: "user-1", badges: ["originator"] }),
    ];

    const [result] = RePdを詳細化する(rawRePds, userDetails);

    expect(result.userDetail.badges).toEqual(["originator"]);
  });

  test("いいねユーザーをアバター用 likeUsers と名前 likeUserNames の両方に詳細化する", () => {
    const rawRePds = [
      RawRePdMother({
        userId: "user-1",
        likeCount: 1,
        likes: [{ userId: "user-2" }],
      }),
    ];
    const userDetails = [
      UserDetailMother({ id: "user-1" }),
      UserDetailMother({
        id: "user-2",
        firstName: "次郎",
        lastName: "佐藤",
        userName: "jiro",
        imageUrl: "https://example.com/jiro.jpg",
      }),
    ];

    const [result] = RePdを詳細化する(rawRePds, userDetails);

    expect(result.likeUsers).toEqual([
      {
        userId: "user-2",
        userFullName: "次郎 佐藤",
        imageUrl: "https://example.com/jiro.jpg",
        userName: "jiro",
      },
    ]);
    expect(result.likeUserNames).toEqual(["次郎 佐藤"]);
  });

  test("ユーザー詳細が見つからないときは空文字でフォールバックする", () => {
    const rawRePds = [RawRePdMother({ userId: "missing" })];

    const [result] = RePdを詳細化する(rawRePds, []);

    expect(result.userDetail).toEqual({
      id: "",
      userFullName: "",
      imageUrl: "",
      userName: "",
      badges: [],
    });
  });
});
