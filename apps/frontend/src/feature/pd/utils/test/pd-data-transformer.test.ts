import { describe, expect, test } from "vitest";
import type { RawPd, UserDetail } from "../../types/pd";
import {
  PDを詳細化する,
  ユーザーIDリストを抽出する,
} from "../pd-data-transformer";
import { RawPdMother, UserDetailMother } from "./utils";

describe("ユーザーIDリストを抽出する", () => {
  test("PDsからユーザーIDといいねユーザーIDを重複なしで抽出する", () => {
    const rawPds = [
      RawPdMother({
        id: "pd-1",
        userId: "user-1",
        likes: [{ userId: "user-2" }, { userId: "user-1" }],
      }),
      RawPdMother({
        id: "pd-2",
        userId: "user-2",
        likes: [{ userId: "user-3" }],
      }),
    ];

    const result = ユーザーIDリストを抽出する(rawPds);

    expect(result).toEqual(["user-1", "user-2", "user-3"]);
  });

  test("重複するユーザーIDは一意にする", () => {
    const rawPds = [
      RawPdMother({
        id: "pd-1",
        userId: "user-1",
        likes: [{ userId: "user-2" }, { userId: "user-1" }],
      }),
      RawPdMother({
        id: "pd-2",
        userId: "user-2",
        likes: [{ userId: "user-3" }],
      }),
    ];

    const result = ユーザーIDリストを抽出する(rawPds);

    expect(result).toEqual(["user-1", "user-2", "user-3"]);
  });

  test("いいねが空の場合はPD作成者のIDのみを抽出する", () => {
    const rawPds = [
      RawPdMother({ userId: "user-1", likes: [] }),
      RawPdMother({ userId: "user-2", likes: [] }),
    ];

    const result = ユーザーIDリストを抽出する(rawPds);

    expect(result).toEqual(["user-1", "user-2"]);
  });

  test("同一PDで複数のいいねがある場合は全てのユーザーIDを抽出する", () => {
    const rawPds = [
      RawPdMother({
        userId: "user-1",
        likes: [
          { userId: "user-2" },
          { userId: "user-3" },
          { userId: "user-4" },
        ],
      }),
    ];

    const result = ユーザーIDリストを抽出する(rawPds);

    expect(result).toEqual(["user-1", "user-2", "user-3", "user-4"]);
  });

  test("引用元の投稿者のIDも抽出する", () => {
    const rawPds = [
      RawPdMother({
        userId: "user-1",
        likes: [],
        quotedPd: {
          id: "pd-0",
          content: "引用元",
          createdAt: "2026-03-12T00:00:00.000Z",
          userId: "user-9",
          mentions: [],
        },
      }),
    ];

    const result = ユーザーIDリストを抽出する(rawPds);

    expect(result).toEqual(["user-1", "user-9"]);
  });

  test("宛先のユーザーも取得の対象に含める", () => {
    const rawPds = [
      RawPdMother({
        userId: "user-1",
        mentions: [{ handle: "taro", userId: "user-taro" }],
        quotedPd: {
          id: "pd-0",
          content: "@hanako 引用元",
          createdAt: "2026-03-12T00:00:00.000Z",
          userId: "user-9",
          mentions: [{ handle: "hanako", userId: "user-hanako" }],
        },
      }),
    ];

    const result = ユーザーIDリストを抽出する(rawPds);

    expect(new Set(result)).toEqual(
      new Set(["user-1", "user-taro", "user-9", "user-hanako"]),
    );
  });
});

describe("PDを詳細化する（メンション）", () => {
  test("宛先に今の ID を付ける", () => {
    const rawPds = [
      RawPdMother({ mentions: [{ handle: "old", userId: "user-taro" }] }),
    ];
    const userDetails = [
      UserDetailMother({ id: "user-taro", userName: "new" }),
    ];

    const [result] = PDを詳細化する(rawPds, userDetails);

    expect(result.mentions).toEqual([
      { handle: "old", userId: "user-taro", userName: "new" },
    ]);
  });

  test("引用元の宛先に今の ID を付ける", () => {
    const rawPds = [
      RawPdMother({
        quotedPd: {
          id: "pd-0",
          content: "@old 引用元",
          createdAt: "2026-03-12T00:00:00.000Z",
          userId: "user-9",
          mentions: [{ handle: "old", userId: "user-taro" }],
        },
      }),
    ];
    const userDetails = [
      UserDetailMother({ id: "user-taro", userName: "new" }),
    ];

    const [result] = PDを詳細化する(rawPds, userDetails);

    expect(result.quotedPd?.mentions).toEqual([
      { handle: "old", userId: "user-taro", userName: "new" },
    ]);
  });

  test("情報が取れない人と ID の無い人は mentions から除く", () => {
    const rawPds = [
      RawPdMother({
        mentions: [
          { handle: "left", userId: "user-left" },
          { handle: "noid", userId: "user-noid" },
          { handle: "taro", userId: "user-taro" },
        ],
      }),
    ];
    const userDetails = [
      UserDetailMother({ id: "user-noid", userName: null }),
      UserDetailMother({ id: "user-taro", userName: "taro" }),
    ];

    const [result] = PDを詳細化する(rawPds, userDetails);

    expect(result.mentions).toEqual([
      { handle: "taro", userId: "user-taro", userName: "taro" },
    ]);
  });
});

describe("PDを詳細化する（引用）", () => {
  test("引用元に投稿者の表示名とハンドルを付ける", () => {
    const rawPds = [
      RawPdMother({
        userId: "user-1",
        quotedPd: {
          id: "pd-0",
          content: "引用元",
          createdAt: "2026-03-12T00:00:00.000Z",
          userId: "user-9",
          mentions: [],
        },
      }),
    ];
    const userDetails = [
      UserDetailMother({
        id: "user-9",
        displayName: "陽 佐藤",
        imageUrl: "https://example.com/hinata.jpg",
        userName: "hinata",
      }),
    ];

    const result = PDを詳細化する(rawPds, userDetails);

    expect(result[0].quotedPd).toEqual({
      id: "pd-0",
      content: "引用元",
      createdAt: "2026-03-12T00:00:00.000Z",
      userId: "user-9",
      mentions: [],
      userDetail: {
        userFullName: "陽 佐藤",
        imageUrl: "https://example.com/hinata.jpg",
        userName: "hinata",
        badges: [],
      },
    });
  });

  test("引用元の投稿者に付いているバッジを引用元の投稿者情報に載せる", () => {
    const rawPds = [
      RawPdMother({
        userId: "user-1",
        quotedPd: {
          id: "pd-0",
          content: "引用元",
          createdAt: "2026-03-12T00:00:00.000Z",
          userId: "user-9",
          mentions: [],
        },
      }),
    ];
    const userDetails = [
      UserDetailMother({ id: "user-9", badges: ["originator"] }),
    ];

    const result = PDを詳細化する(rawPds, userDetails);

    expect(result[0].quotedPd?.userDetail.badges).toEqual(["originator"]);
  });
});

describe("PDを詳細化する", () => {
  test("投稿者に付いているバッジを PD の投稿者情報に載せる", () => {
    const rawPds = [RawPdMother({ userId: "user-1" })];
    const userDetails = [
      UserDetailMother({ id: "user-1", badges: ["originator"] }),
    ];

    const [result] = PDを詳細化する(rawPds, userDetails);

    expect(result.userDetail.badges).toEqual(["originator"]);
  });

  test("正しく詳細化される", () => {
    const rawPds = [
      RawPdMother({
        id: "pd-1",
        userId: "user-1",
        likes: [{ userId: "user-2" }, { userId: "user-3" }],
      }),
    ];
    const userDetails = [
      UserDetailMother({
        id: "user-1",
        displayName: "田中1 太郎1",
        imageUrl: "https://example.com/avatar1.jpg",
        userName: "user1",
      }),
      UserDetailMother({
        id: "user-2",
        displayName: "田中2 太郎2",
        imageUrl: "https://example.com/avatar2.jpg",
        userName: "user2",
      }),
      UserDetailMother({
        id: "user-3",
        displayName: "田中3 太郎3",
        imageUrl: "https://example.com/avatar3.jpg",
        userName: "user3",
      }),
    ];

    const result = PDを詳細化する(rawPds, userDetails);

    expect(result).toEqual([
      {
        ...rawPds[0],
        userDetail: {
          id: "user-1",
          userFullName: "田中1 太郎1",
          imageUrl: "https://example.com/avatar1.jpg",
          userName: "user1",
          badges: [],
        },
        likeUserNames: ["田中2 太郎2", "田中3 太郎3"],
        likeUsers: [
          {
            userId: "user-2",
            userFullName: "田中2 太郎2",
            imageUrl: "https://example.com/avatar2.jpg",
            userName: "user2",
          },
          {
            userId: "user-3",
            userFullName: "田中3 太郎3",
            imageUrl: "https://example.com/avatar3.jpg",
            userName: "user3",
          },
        ],
      },
    ]);
  });

  test("空配列を渡した場合は空配列を返す", () => {
    const rawPds: RawPd[] = [];
    const userDetails = [
      UserDetailMother({ id: "user-1" }),
      UserDetailMother({ id: "user-2" }),
      UserDetailMother({ id: "user-3" }),
    ];

    const result = PDを詳細化する(rawPds, userDetails);

    expect(result).toEqual([]);
  });

  test("ユーザー詳細情報が見つからない場合、空文字として扱われる", () => {
    const rawPds = [
      RawPdMother({
        userId: "unknown-user",
        likes: [{ userId: "unknown-user-2" }],
      }),
    ];
    const userDetails: UserDetail[] = [];

    const result = PDを詳細化する(rawPds, userDetails);

    expect(result).toEqual([
      {
        ...rawPds[0],
        userDetail: {
          id: "",
          userFullName: "",
          imageUrl: "",
          userName: "",
          badges: [],
        },
        likeUserNames: [""],
        likeUsers: [
          {
            userId: "unknown-user-2",
            userFullName: "",
            imageUrl: "",
            userName: "",
          },
        ],
      },
    ]);
  });

  test("表示名がない場合、空文字として扱われる", () => {
    const rawPds = [
      RawPdMother({
        userId: "user-2",
        likes: [{ userId: "user-3" }, { userId: "user-4" }],
      }),
    ];
    const userDetails = [
      UserDetailMother({
        id: "user-1",
        displayName: "田中 太郎",
        userName: "user1",
      }),
      UserDetailMother({
        id: "user-2",
        displayName: "次郎",
        userName: "user2",
      }),
      UserDetailMother({
        id: "user-3",
        displayName: "三郎",
        userName: "user3",
      }),
      UserDetailMother({
        id: "user-4",
        displayName: null,
        userName: null,
      }),
    ];

    const result = PDを詳細化する(rawPds, userDetails);

    expect(result).toEqual([
      {
        ...rawPds[0],
        userDetail: {
          id: "user-2",
          userFullName: "次郎",
          imageUrl: userDetails[1].imageUrl || "",
          userName: "user2",
          badges: [],
        },
        likeUserNames: ["三郎", ""],
        likeUsers: [
          {
            userId: "user-3",
            userFullName: "三郎",
            imageUrl: userDetails[2].imageUrl || "",
            userName: "user3",
          },
          {
            userId: "user-4",
            userFullName: "",
            imageUrl: userDetails[3].imageUrl || "",
            userName: "",
          },
        ],
      },
    ]);
  });

  test("複数のPDが存在する場合", () => {
    const rawPds = [
      RawPdMother({
        id: "pd-1",
        userId: "user-1",
        likes: [],
      }),
      RawPdMother({
        id: "pd-2",
        userId: "user-2",
        likes: [{ userId: "user-3" }],
      }),
    ];
    const userDetails = [
      UserDetailMother({
        id: "user-1",
        displayName: "田中1 太郎1",
        userName: "user1",
      }),
      UserDetailMother({
        id: "user-2",
        displayName: "田中2 太郎2",
        userName: "user2",
      }),
      UserDetailMother({
        id: "user-3",
        displayName: "田中3 太郎3",
        userName: "user3",
      }),
    ];

    const result = PDを詳細化する(rawPds, userDetails);

    expect(result).toEqual([
      {
        ...rawPds[0],
        userDetail: {
          id: "user-1",
          userFullName: "田中1 太郎1",
          imageUrl: userDetails[0].imageUrl || "",
          userName: "user1",
          badges: [],
        },
        likeUserNames: [],
        likeUsers: [],
      },
      {
        ...rawPds[1],
        userDetail: {
          id: "user-2",
          userFullName: "田中2 太郎2",
          imageUrl: userDetails[1].imageUrl || "",
          userName: "user2",
          badges: [],
        },
        likeUserNames: ["田中3 太郎3"],
        likeUsers: [
          {
            userId: "user-3",
            userFullName: "田中3 太郎3",
            imageUrl: userDetails[2].imageUrl || "",
            userName: "user3",
          },
        ],
      },
    ]);
  });

  test("同一ユーザーが複数のPDを投稿している場合", () => {
    const rawPds = [
      RawPdMother({ id: "pd-1", userId: "user-1", likes: [] }),
      RawPdMother({
        id: "pd-2",
        userId: "user-1",
        likes: [{ userId: "user-2" }],
      }),
    ];
    const userDetails = [
      UserDetailMother({
        id: "user-1",
        displayName: "田中1 太郎1",
        userName: "user1",
      }),
      UserDetailMother({
        id: "user-2",
        displayName: "田中2 太郎2",
        userName: "user2",
      }),
    ];

    const result = PDを詳細化する(rawPds, userDetails);

    expect(result).toEqual([
      {
        ...rawPds[0],
        userDetail: {
          id: "user-1",
          userFullName: "田中1 太郎1",
          imageUrl: userDetails[0].imageUrl || "",
          userName: "user1",
          badges: [],
        },
        likeUserNames: [],
        likeUsers: [],
      },
      {
        ...rawPds[1],
        userDetail: {
          id: "user-1",
          userFullName: "田中1 太郎1",
          imageUrl: userDetails[0].imageUrl || "",
          userName: "user1",
          badges: [],
        },
        likeUserNames: ["田中2 太郎2"],
        likeUsers: [
          {
            userId: "user-2",
            userFullName: "田中2 太郎2",
            imageUrl: userDetails[1].imageUrl || "",
            userName: "user2",
          },
        ],
      },
    ]);
  });
});

describe("内部関数の振る舞い", () => {
  test("いいねしたユーザーのフルネーム一覧が取得できる", () => {
    const rawPds = [
      RawPdMother({
        userId: "user-1",
        likes: [
          { userId: "user-2" },
          { userId: "user-3" },
          { userId: "user-4" },
        ],
      }),
    ];
    const userDetails = [
      UserDetailMother({
        id: "user-2",
        displayName: "次郎",
        userName: "user2",
      }),
      UserDetailMother({
        id: "user-3",
        displayName: "三郎",
        userName: "user3",
      }),
      UserDetailMother({
        id: "user-4",
        displayName: null,
        userName: null,
      }),
    ];

    const result = PDを詳細化する(rawPds, userDetails);

    expect(result[0].likeUserNames).toEqual(["次郎", "三郎", ""]);
  });

  test("いいねしたユーザーの識別子・表示名・アバター・ユーザー名をまとめて取得できる", () => {
    const rawPds = [
      RawPdMother({
        userId: "user-1",
        likes: [{ userId: "user-2" }],
      }),
    ];
    const userDetails = [
      UserDetailMother({
        id: "user-2",
        displayName: "花子 鈴木",
        imageUrl: "https://example.com/hanako.jpg",
        userName: "hanako",
      }),
    ];

    const result = PDを詳細化する(rawPds, userDetails);

    expect(result[0].likeUsers).toEqual([
      {
        userId: "user-2",
        userFullName: "花子 鈴木",
        imageUrl: "https://example.com/hanako.jpg",
        userName: "hanako",
      },
    ]);
  });

  test("アイコンを設定していない人は、画像なしとして扱う", () => {
    const rawPds = [
      RawPdMother({ userId: "user-1", likes: [{ userId: "user-1" }] }),
    ];
    const userDetails = [UserDetailMother({ id: "user-1", imageUrl: null })];

    const result = PDを詳細化する(rawPds, userDetails);

    expect(result[0].userDetail.imageUrl).toBe("");
    expect(result[0].likeUsers[0].imageUrl).toBe("");
  });
});
