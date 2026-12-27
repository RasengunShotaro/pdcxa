import { describe, expect, it } from "vitest";
import type { メール } from "#/domain/mail/sender";
import { メールの文面を作る } from "./templates";

const 返信できない旨 =
  "このメールには返信できません。困ったときは、招待した人か運営に直接ご連絡ください。";
const 本人の証明にならない旨 =
  "この通知は本人の証明になりません。前から知っている連絡先で、本人に確かめてから対応してください。";

const 招待メール = (招待した人の名前: string): メール => ({
  kind: "invitation",
  to: "guest@example.com",
  招待した人の名前,
  url: "https://pdcxa.com/signup?token=abc123",
});

const 問い合わせメール = (
  overrides: Partial<Extract<メール, { kind: "support-request" }>> = {},
): メール => ({
  kind: "support-request",
  to: "staff@example.com",
  名前: "太郎 田中",
  登録アドレス: "taro@example.com",
  お問い合わせ内容: "メールが届きません。",
  ...overrides,
});

const ログインのメール: メール = {
  kind: "sign-in",
  to: "taro@example.com",
  code: "482913",
};
const アドレス変更のメール: メール = {
  kind: "change-email",
  to: "taro@example.com",
  code: "482913",
};
const 変更済みのメール: メール = {
  kind: "email-changed",
  to: "taro@example.com",
};

const 利用者に送るメール: [string, メール][] = [
  ["招待", 招待メール("太郎")],
  ["ログイン", ログインのメール],
  ["アドレス変更の確認", アドレス変更のメール],
  ["アドレス変更の通知", 変更済みのメール],
];

const 出てくる回数 = ({ 全体, 語 }: { 全体: string; 語: string }) =>
  全体.split(語).length - 1;

const 本文のURL = (body: string) => [
  ...new Set(body.match(/https?:\/\/[^\s"<]+/g)),
];

describe("メールの文面を作る", () => {
  it.each([
    ...利用者に送るメール,
    ["問い合わせの通知", 問い合わせメール()] satisfies [string, メール],
  ])("%sは、件名と 2 つの形式の本文がそろう", (_, mail) => {
    expect(メールの文面を作る(mail)).toEqual({
      subject: expect.stringMatching(/^【PDCXA】.+/),
      html: expect.stringMatching(/^<!DOCTYPE html>/),
      text: expect.stringMatching(/^[^<]+$/),
    });
  });

  it.each([
    ["ログイン", ログインのメール],
    ["アドレス変更の確認", アドレス変更のメール],
  ])("%sのメールに、確認コードと有効期限を書く", (_, mail) => {
    const { html, text } = メールの文面を作る(mail);

    expect(html).toContain(">482913<");
    expect(html).toContain("5分");
    expect(text).toMatch(/^482913$/m);
    expect(text).toContain("5分");
  });

  it.each([
    ["ログイン", ログインのメール],
    ["アドレス変更の確認", アドレス変更のメール],
  ])("%sのメールにリンクを入れない", (_, mail) => {
    const { html, text } = メールの文面を作る(mail);

    expect(`${html}${text}`).not.toContain("http");
  });

  it.each(利用者に送るメール)(
    "%sのメールの末尾に、返信できないことを 1 回だけ書く",
    (_, mail) => {
      const { html, text } = メールの文面を作る(mail);

      expect(text.trimEnd().endsWith(返信できない旨)).toBe(true);
      expect(出てくる回数({ 全体: text, 語: 返信できない旨 })).toBe(1);
      expect(html).toMatch(new RegExp(`${返信できない旨}</p></body></html>$`));
      expect(出てくる回数({ 全体: html, 語: 返信できない旨 })).toBe(1);
    },
  );

  it.each(利用者に送るメール)("%sのメールに LINE と書かない", (_, mail) => {
    const { subject, html, text } = メールの文面を作る(mail);

    expect(`${subject}${html}${text}`).not.toContain("LINE");
  });

  describe("問い合わせの通知", () => {
    it("本人の証明にならないことを冒頭に書く", () => {
      const { html, text } = メールの文面を作る(問い合わせメール());

      expect(text.startsWith(本人の証明にならない旨)).toBe(true);
      expect(html).toMatch(
        new RegExp(`<body[^>]*><p[^>]*>${本人の証明にならない旨}</p>`),
      );
    });

    it("返信できないことは書かない", () => {
      const { html, text } = メールの文面を作る(問い合わせメール());

      expect(`${html}${text}`).not.toContain("返信できません");
    });

    it("利用者が書いた HTML を、文字として見せる", () => {
      const { html } = メールの文面を作る(
        問い合わせメール({
          名前: `"太郎" & 'T'`,
          お問い合わせ内容: `<img src="https://evil.example/a.png">`,
        }),
      );

      expect(html).toContain("&quot;太郎&quot; &amp; &#39;T&#39;");
      expect(html).toContain(
        "&lt;img src=&quot;https://evil.example/a.png&quot;&gt;",
      );
      expect(html).not.toContain("<img");
    });

    it("お問い合わせ内容と名前の改行を、改行として見せる", () => {
      const { html } = メールの文面を作る(
        問い合わせメール({
          名前: "太郎\n田中",
          お問い合わせ内容: "1 行目\r\n2 行目\n\n4 行目",
        }),
      );

      expect(html).toContain("太郎<br>田中");
      expect(html).toContain("1 行目<br>2 行目<br><br>4 行目");
    });

    it("テキスト版には、書かれた文字をそのまま入れる", () => {
      const { text } = メールの文面を作る(
        問い合わせメール({
          名前: "<b>太郎</b>",
          お問い合わせ内容: "1 行目 & <b>\r\n2 行目",
        }),
      );

      expect(text).toContain("<b>太郎</b>");
      expect(text).toContain("1 行目 & <b>\r\n2 行目");
    });
  });

  describe("招待", () => {
    it("リンクは、渡した招待の URL だけにする", () => {
      const { html, text } = メールの文面を作る(招待メール("太郎"));

      expect(本文のURL(html)).toEqual([
        "https://pdcxa.com/signup?token=abc123",
      ]);
      expect(本文のURL(text)).toEqual([
        "https://pdcxa.com/signup?token=abc123",
      ]);
    });

    it("招待した人の名前を、件名と本文に書く", () => {
      const { subject, html, text } = メールの文面を作る(
        招待メール("太郎 田中"),
      );

      expect(subject).toContain("太郎 田中さん");
      expect(html).toContain("太郎 田中さん");
      expect(text).toContain("太郎 田中さん");
    });

    it("名前に書かれた HTML を、文字として見せる", () => {
      const { html } = メールの文面を作る(招待メール("<b>太郎</b>"));

      expect(html).toContain("&lt;b&gt;太郎&lt;/b&gt;さん");
      expect(html).not.toContain("<b>太郎");
    });

    it.each([
      `<a href="https://evil.example">`,
      "HTTP://evil.example",
      "ｈｔｔｐｓ：／／evil.example",
      "WWW.evil.example",
      "ｗｗｗ．evil.example",
      "https:\n//evil.example",
      "https:\u200b//evil.example",
      "",
      " 　\t\n",
      "\u200b",
    ])("名前が %j なら「メンバー」と書く", (名前) => {
      const { subject, html, text } = メールの文面を作る(招待メール(名前));

      expect(subject).toBe("【PDCXA】メンバーから招待が届いています");
      expect(html).toContain("メンバーが、");
      expect(text).toContain("メンバーが、");
      expect(`${subject}${html}${text}`).not.toContain("evil");
    });

    it.each([
      "\u202emoc.live//:sptth",
      "evil.example/login",
      "Evil.Example",
      "ｅｖｉｌ．ｅｘａｍｐｌｅ",
      "evil\u200d.example",
      "my-site.co",
      "J.Smith",
      "\u3164",
      " \u3164\u2800 ",
      "\u200d",
      "\ufe0f",
    ])("偽装に使える名前や見えない名前 %j は「メンバー」と書く", (名前) => {
      const { subject, text } = メールの文面を作る(招待メール(名前));

      expect(subject).toBe("【PDCXA】メンバーから招待が届いています");
      expect(text).toMatch(/^メンバーが、/);
    });

    it.each([
      ["\u202e郎太", "郎太"],
      ["太郎\n\n至急", "太郎至急"],
      ["　太郎\u200b ", "太郎"],
      ["👨\u200d👩\u200d👧", "👨\u200d👩\u200d👧"],
      ["ＴＡＲＯ①", "ＴＡＲＯ①"],
      ["J. Smith", "J. Smith"],
      ["山田.", "山田."],
    ])("名前 %j は、件名と本文に %j と書く", (名前, 表示) => {
      const { subject, html, text } = メールの文面を作る(招待メール(名前));

      expect(subject).toBe(`【PDCXA】${表示}さんから招待が届いています`);
      expect(html).toContain(`>${表示}さんが、`);
      expect(text.startsWith(`${表示}さんが、`)).toBe(true);
    });

    it("リンクの有効期限を書く", () => {
      const { html, text } = メールの文面を作る(招待メール("太郎"));

      expect(html).toContain("リンクの有効期限は、招待から30日です。");
      expect(text).toContain("リンクの有効期限は、招待から30日です。");
    });

    it("名前の改行と制御文字を、件名に入れない", () => {
      const { subject } = メールの文面を作る(
        招待メール("太郎\r\nBcc: x\u0000\u2028y"),
      );

      expect(subject).toBe("【PDCXA】太郎Bcc: xyさんから招待が届いています");
    });
  });
});
