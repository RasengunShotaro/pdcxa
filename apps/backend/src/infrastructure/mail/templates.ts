import { 招待の有効日数 } from "#/domain/invitation/invitation";
import type { メール } from "#/domain/mail/sender";

export type メールの文面 = {
  readonly subject: string;
  readonly html: string;
  readonly text: string;
};

type 本文の部分 =
  | { readonly 形: "文"; readonly 文: string }
  | { readonly 形: "確認コード"; readonly code: string }
  | { readonly 形: "リンク"; readonly 案内: string; readonly url: string }
  | { readonly 形: "項目"; readonly 見出し: string; readonly 内容: string }
  | { readonly 形: "補足"; readonly 文: string };

type 文面の材料 = {
  readonly 件名: string;
  readonly 本文: readonly 本文の部分[];
};

const 返信できない旨: 本文の部分 = {
  形: "補足",
  文: "このメールには返信できません。困ったときは、招待した人か運営に直接ご連絡ください。",
};

const 心当たりがない場合: 本文の部分 = {
  形: "文",
  文: "心当たりがない場合は、このメールを無視してください。",
};

const 表示しない文字 = /(?!\u200D)[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;
const 目に見えない文字 =
  /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}\u2800]/gu;
const リンクに見える形 = /:\/\/|www\.|[a-z0-9-]\.[a-z]{2,}/i;

const 招待した人の呼び方 = (名前: string): string => {
  const 判定する名前 = 名前
    .normalize("NFKC")
    .replace(目に見えない文字, "")
    .trim();
  return 判定する名前 === "" || リンクに見える形.test(判定する名前)
    ? "メンバー"
    : `${名前.replace(表示しない文字, "").trim()}さん`;
};

const 材料をそろえる = (mail: メール): 文面の材料 => {
  switch (mail.kind) {
    case "invitation": {
      const 招待した人 = 招待した人の呼び方(mail.招待した人の名前);
      return {
        件名: `${招待した人}から招待が届いています`,
        本文: [
          {
            形: "文",
            文: `${招待した人}が、あなたを PDCXA に招待しました。`,
          },
          {
            形: "文",
            文: "PDCXA は、日々の投稿と、投稿への返信を共有するサービスです。",
          },
          {
            形: "リンク",
            案内: "次のリンクを開いて、登録してください。",
            url: mail.url,
          },
          {
            形: "文",
            文: `リンクの有効期限は、招待から${招待の有効日数}日です。`,
          },
          心当たりがない場合,
          返信できない旨,
        ],
      };
    }
    case "sign-in":
      return {
        件名: "確認コードのお知らせ",
        本文: [
          {
            形: "文",
            文: "PDCXA のログインまたは本人確認に使う確認コードです。確認コードの入力画面に、次の数字を入力してください。",
          },
          { 形: "確認コード", code: mail.code },
          { 形: "文", 文: "確認コードの有効期限は、発行から5分です。" },
          心当たりがない場合,
          返信できない旨,
        ],
      };
    case "change-email":
      return {
        件名: "メールアドレス変更の確認コード",
        本文: [
          {
            形: "文",
            文: "PDCXA に登録するメールアドレスを、このメールアドレスに変更するための確認コードです。確認コードの入力画面に、次の数字を入力してください。",
          },
          { 形: "確認コード", code: mail.code },
          { 形: "文", 文: "確認コードの有効期限は、発行から5分です。" },
          心当たりがない場合,
          返信できない旨,
        ],
      };
    case "email-changed":
      return {
        件名: "メールアドレスが変更されました",
        本文: [
          {
            形: "文",
            文: "PDCXA に登録されているメールアドレスが、このメールアドレスから別のメールアドレスに変更されました。",
          },
          {
            形: "文",
            文: "今後、ログインに使う確認コードは、変更後のメールアドレスに届きます。",
          },
          {
            形: "文",
            文: "変更した覚えがない場合は、すぐに運営に連絡してください。",
          },
          返信できない旨,
        ],
      };
    case "support-request":
      return {
        件名: "メールが使えない方からのお問い合わせ",
        本文: [
          {
            形: "文",
            文: "この通知は本人の証明になりません。前から知っている連絡先で、本人に確かめてから対応してください。",
          },
          {
            形: "文",
            文: "ログイン画面の「メールが使えない方」から、お問い合わせがありました。",
          },
          {
            形: "項目",
            見出し: "登録済みのメールアドレス",
            内容: mail.登録アドレス,
          },
          { 形: "項目", 見出し: "表示名", 内容: mail.名前 },
          {
            形: "項目",
            見出し: "お問い合わせ内容",
            内容: mail.お問い合わせ内容,
          },
        ],
      };
  }
};

const エスケープする = (text: string): string =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const 文字をHTMLにする = (text: string): string =>
  エスケープする(text).replace(/\r\n|[\r\n\u2028\u2029]/g, "<br>");

const HTMLにする = (part: 本文の部分): string => {
  switch (part.形) {
    case "文":
      return `<p style="margin:0 0 16px">${文字をHTMLにする(part.文)}</p>`;
    case "確認コード":
      return `<p style="margin:0 0 16px;font-family:monospace;font-size:32px;font-weight:bold;letter-spacing:4px">${エスケープする(part.code)}</p>`;
    case "リンク": {
      const url = エスケープする(part.url);
      return `<p style="margin:0 0 16px">${文字をHTMLにする(part.案内)}<br><a href="${url}">${url}</a></p>`;
    }
    case "項目":
      return `<p style="margin:0 0 16px"><strong>${文字をHTMLにする(part.見出し)}</strong><br>${文字をHTMLにする(part.内容)}</p>`;
    case "補足":
      return `<p style="margin:32px 0 0;font-size:12px;color:#666666">${文字をHTMLにする(part.文)}</p>`;
  }
};

const テキストにする = (part: 本文の部分): string => {
  switch (part.形) {
    case "文":
    case "補足":
      return part.文;
    case "確認コード":
      return part.code;
    case "リンク":
      return `${part.案内}\n${part.url}`;
    case "項目":
      return `${part.見出し}:\n${part.内容}`;
  }
};

export const メールの文面を作る = (mail: メール): メールの文面 => {
  const { 件名, 本文 } = 材料をそろえる(mail);
  return {
    subject: `【PDCXA】${件名}`,
    html: `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"></head><body style="margin:0;padding:24px;font-family:sans-serif;font-size:16px;line-height:1.7;overflow-wrap:anywhere">${本文.map(HTMLにする).join("")}</body></html>`,
    text: `${本文.map(テキストにする).join("\n\n")}\n`,
  };
};
