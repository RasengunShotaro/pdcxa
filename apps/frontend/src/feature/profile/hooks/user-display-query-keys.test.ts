import { describe, expect, it } from "vitest";
import { userDisplayQueryKeys } from "./user-display-query-keys";

const prefixes = () => userDisplayQueryKeys().map((queryKey) => queryKey[0]);

describe("プロフィール変更後に再取得すべきクエリの決定", () => {
  it("PD 一覧・タイムラインの表示を再取得対象に含める", () => {
    expect(prefixes()).toContain("/api/pd");
  });

  it("RePd といいねの表示を再取得対象に含める", () => {
    expect(prefixes()).toContain("/api/repd");
  });

  it("週次の貢献統計の表示を再取得対象に含める", () => {
    expect(prefixes()).toContain("/api/pd/stats/weekly");
  });

  it("自分の情報の表示を再取得対象に含める", () => {
    expect(prefixes()).toContain("/api/user/me");
  });

  it("返信の相手を選ぶ候補の表示を再取得対象に含める", () => {
    expect(prefixes()).toContain("/api/user/search");
  });

  it("通知の行為者の表示を再取得対象に含める", () => {
    expect(prefixes()).toContain("/api/notifications");
  });
});
