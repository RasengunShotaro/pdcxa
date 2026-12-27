import { describe, expect, it } from "vitest";
import type { UserDetail } from "#/domain/user/service";
import { メンション候補を選ぶ } from "./candidates";

const aUser = (overrides: Partial<UserDetail> = {}): UserDetail => ({
  id: "user_default",
  firstName: null,
  lastName: null,
  imageUrl: "https://img.clerk.com/example.png",
  userName: "default",
  badges: [],
  ...overrides,
});

const 選ばれたID = (params: { users: UserDetail[]; query: string }) =>
  メンション候補を選ぶ({ ...params, 自分のID: "user_me" }).map(({ id }) => id);

describe("メンション候補を選ぶ", () => {
  it("メールアドレスだけに一致した人を返さない", () => {
    const メールだけ一致した人 = aUser({
      userName: "hanako",
      firstName: "花子",
      lastName: "高橋",
    });

    const result = 選ばれたID({
      users: [メールだけ一致した人],
      query: "gmail",
    });

    expect(result).toEqual([]);
  });

  it("IDの前方一致、名前の前方一致、部分一致の順に並べる", () => {
    const users = [
      aUser({ id: "partial", userName: "mota" }),
      aUser({ id: "name", userName: "zzz", lastName: "Tanaka" }),
      aUser({ id: "handle", userName: "taro" }),
    ];

    const result = 選ばれたID({ users, query: "ta" });

    expect(result).toEqual(["handle", "name", "partial"]);
  });

  it("自分を候補に出さない", () => {
    const users = [
      aUser({ id: "user_me", userName: "taro" }),
      aUser({ id: "user_other", userName: "taro2" }),
    ];

    const result = 選ばれたID({ users, query: "taro" });

    expect(result).toEqual(["user_other"]);
  });

  it("ID を設定していない人を候補に出さない", () => {
    const users = [aUser({ userName: null, firstName: "taro" })];

    const result = 選ばれたID({ users, query: "taro" });

    expect(result).toEqual([]);
  });

  it("候補は最大6人にとどめる", () => {
    const users = Array.from({ length: 10 }, (_, index) =>
      aUser({ id: `user_${index}`, userName: `taro${index}` }),
    );

    const result = 選ばれたID({ users, query: "taro" });

    expect(result).toHaveLength(6);
  });

  it("大文字と全角の違いを無視して探す", () => {
    const users = [aUser({ id: "user_taro", userName: "taro" })];

    const result = 選ばれたID({ users, query: "ＴＡＲＯ" });

    expect(result).toEqual(["user_taro"]);
  });

  it.each(["田中太郎", "太郎田中"])(
    "姓名をつなげた %s でも見つかる",
    (query) => {
      const users = [
        aUser({ id: "user_tanaka", firstName: "太郎", lastName: "田中" }),
      ];

      const result = 選ばれたID({ users, query });

      expect(result).toEqual(["user_tanaka"]);
    },
  );
});
