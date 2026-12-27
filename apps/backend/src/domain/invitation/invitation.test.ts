import { describe, expect, it } from "vitest";
import {
  type Invitation,
  使える招待か,
  使用済みの招待か,
  招待の期限を決める,
} from "./invitation";

type 状態 = Pick<Invitation, "expiresAt" | "acceptedAt" | "revokedAt">;

const 今 = new Date("2027-01-10T10:00:00Z");

const anInvitation = (overrides: Partial<状態> = {}): 状態 => ({
  expiresAt: new Date("2027-02-09T10:00:00Z"),
  acceptedAt: null,
  revokedAt: null,
  ...overrides,
});

describe("招待の期限を決める", () => {
  it("招待した時刻の 30 日後にする", () => {
    expect(招待の期限を決める(new Date("2027-01-10T10:00:00Z"))).toEqual(
      new Date("2027-02-09T10:00:00Z"),
    );
  });
});

describe("使える招待か", () => {
  it.each([
    ["期限の 1 ミリ秒前", { expiresAt: new Date(今.getTime() + 1) }, true],
    ["期限ちょうど", { expiresAt: 今 }, false],
    ["使用済み", { acceptedAt: 今 }, false],
    ["無効化済み", { revokedAt: 今 }, false],
  ])("%sなら %s", (_, overrides, expected) => {
    expect(使える招待か({ invitation: anInvitation(overrides), now: 今 })).toBe(
      expected,
    );
  });
});

describe("使用済みの招待か", () => {
  it.each([
    ["登録に使った招待", { acceptedAt: 今 }, true],
    ["無効にしただけの招待", { revokedAt: 今 }, false],
  ])("%sなら %s", (_, overrides, expected) => {
    expect(使用済みの招待か(anInvitation(overrides))).toBe(expected);
  });
});
