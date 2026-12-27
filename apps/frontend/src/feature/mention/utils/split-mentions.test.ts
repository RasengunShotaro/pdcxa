import { describe, expect, it } from "vitest";
import type { Mention } from "@/feature/pd/types";
import { 本文をメンションで分ける } from "./split-mentions";

const aMention = (overrides: Partial<Mention> = {}): Mention => ({
  handle: "taro",
  userId: "user_taro",
  userName: "taro",
  ...overrides,
});

const 規則のテストの宛先 = ["id_test", "taro", "hana-ko", "example"].map(
  (handle) => aMention({ handle, userId: `user_${handle}`, userName: handle }),
);

describe("本文をメンションで分ける", () => {
  it.each([
    ["@id_test 今日暇？", ["id_test"]],
    ["ねえ@taroさん", ["taro"]],
    ["@Taro @taro", ["taro", "taro"]],
    ["@taro @hana-ko", ["taro", "hana-ko"]],
    ["foo@example.com", []],
    ["https://example.com/@taro を見て", []],
    ["HTTPS://example.com/?u=@taro を見て", []],
    ["example.com/@taro", []],
    ["@@taro", []],
    ["＠taro", []],
    ["@ だけ", []],
  ])("%s のうち宛先を指す所だけをメンションと見なす", (content, expected) => {
    const result = 本文をメンションで分ける({
      content,
      mentions: 規則のテストの宛先,
    });

    expect(
      result.flatMap((断片) =>
        断片.kind === "mention" ? [断片.userName] : [],
      ),
    ).toEqual(expected);
  });

  it("今の ID に置き換える", () => {
    const result = 本文をメンションで分ける({
      content: "ねえ@old さん",
      mentions: [aMention({ handle: "old", userName: "new" })],
    });

    expect(result).toEqual([
      { kind: "text", text: "ねえ", start: 0 },
      { kind: "mention", userName: "new", start: 2 },
      { kind: "text", text: " さん", start: 6 },
    ]);
  });

  it("宛先に無い @ID は文字のまま", () => {
    const result = 本文をメンションで分ける({
      content: "@ghost と @taro",
      mentions: [aMention({ handle: "taro", userName: "taro" })],
    });

    expect(result).toEqual([
      { kind: "text", text: "@ghost と ", start: 0 },
      { kind: "mention", userName: "taro", start: 9 },
    ]);
  });

  it("元の ID を別の人が取得しても、投稿時の宛先の今の ID を出す", () => {
    const result = 本文をメンションで分ける({
      content: "@taro",
      mentions: [
        aMention({ handle: "taro", userId: "user_1", userName: "taro_new" }),
        aMention({ handle: "hanako", userId: "user_2", userName: "taro" }),
      ],
    });

    expect(result).toEqual([
      { kind: "mention", userName: "taro_new", start: 0 },
    ]);
  });

  it("URL の中の @ID を残し、同じ本文のメンションだけを分ける", () => {
    const result = 本文をメンションで分ける({
      content: "https://x.com/@taro @taro",
      mentions: [aMention({ handle: "taro", userName: "new" })],
    });

    expect(result).toEqual([
      { kind: "text", text: "https://x.com/@taro ", start: 0 },
      { kind: "mention", userName: "new", start: 20 },
    ]);
  });

  it("宛先が無い本文は 1 つの文字のまとまりになる", () => {
    const result = 本文をメンションで分ける({
      content: "一行目\n二行目",
      mentions: [],
    });

    expect(result).toEqual([
      { kind: "text", text: "一行目\n二行目", start: 0 },
    ]);
  });
});
