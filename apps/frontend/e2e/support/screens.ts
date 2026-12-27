import { expect, type Page } from "playwright/test";
import { receiveCode } from "./mailbox";
import type { Member } from "./records";

type Person = Pick<Member, "email" | "displayName">;

interface PersonInput {
  readonly page: Page;
  readonly person: Person;
}

interface AddressInput {
  readonly page: Page;
  readonly email: string;
}

const waitForSignInScreen = async ({
  page,
  open,
}: {
  readonly page: Page;
  readonly open: () => Promise<unknown>;
}): Promise<void> => {
  const checkedWhoIsSignedIn = page.waitForResponse(
    /\/api\/auth\/get-session\?disableCookieCache=true$/,
  );
  await open();
  await checkedWhoIsSignedIn;
  await expect(page).toHaveURL("/signin");
};

export const openSignIn = (page: Page): Promise<void> =>
  waitForSignInScreen({ page, open: () => page.goto("/signin") });

export const openAppWithoutSignIn = (page: Page): Promise<void> =>
  waitForSignInScreen({ page, open: () => page.goto("/") });

export const requestCode = async ({
  page,
  email,
}: AddressInput): Promise<void> => {
  await page.getByLabel("メールアドレス", { exact: true }).fill(email);
  await page.getByRole("button", { name: "確認コードを受け取る" }).click();
  await expect(
    page.getByRole("heading", { name: "確認コードを入力" }),
  ).toBeVisible();
};

export const enterCode = async ({
  page,
  code,
}: {
  readonly page: Page;
  readonly code: string;
}): Promise<void> => {
  await page.getByLabel("確認コード", { exact: true }).fill(code);
};

const accountMenu = ({ page, person }: PersonInput) =>
  page.getByRole("button", { name: person.displayName, exact: true });

export const expectSignedIn = async ({
  page,
  person,
}: PersonInput): Promise<void> => {
  await expect(page).toHaveURL("/");
  await expect(
    page.locator("button").filter({ hasText: person.displayName }).first(),
  ).toBeVisible();
};

export const passCodeSignIn = async ({
  page,
  person,
}: PersonInput): Promise<void> => {
  const code = await receiveCode({
    to: person.email,
    send: () => requestCode({ page, email: person.email }),
  });
  await enterCode({ page, code });
  await expectSignedIn({ page, person });
};

export const signInWithCode = async (input: PersonInput): Promise<void> => {
  await openSignIn(input.page);
  await passCodeSignIn(input);
};

export const signInWithPasskey = async ({
  page,
  person,
}: PersonInput): Promise<void> => {
  await page.getByRole("button", { name: "パスキーでログイン" }).click();
  await expectSignedIn({ page, person });
};

export const passkeyPrompt = (page: Page) =>
  page.getByRole("dialog").filter({ hasText: "この端末にパスキーを追加" });

export const addPasskeyFromPrompt = async (page: Page): Promise<void> => {
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "パスキーを追加" })
    .click();
  await expect(
    page.getByRole("heading", { name: "パスキーを追加しました" }),
  ).toBeVisible();
  await page
    .getByRole("dialog")
    .getByText("閉じる", { exact: true })
    .last()
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
};

export const postponePasskey = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: "あとで" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
};

export const signOut = async ({ page, person }: PersonInput): Promise<void> => {
  await waitForSignInScreen({
    page,
    open: async () => {
      await accountMenu({ page, person }).click();
      await page.getByRole("menuitem", { name: "ログアウト" }).click();
    },
  });
};

export const openProfile = async ({
  page,
  person,
}: PersonInput): Promise<void> => {
  await accountMenu({ page, person }).click();
  await page.getByRole("menuitem", { name: "プロフィール設定" }).click();
  await expect(
    page.getByRole("heading", { name: "パスキー", exact: true }),
  ).toBeVisible();
};

export const deleteOnlyPasskey = async (page: Page): Promise<void> => {
  await page.getByRole("button", { name: /^「.+」を削除$/ }).click();
  await page.getByRole("button", { name: "削除する" }).click();
};

export const timelineOf = (page: Page) =>
  page.getByRole("region", { name: "タイムライン" });

export const detailOf = (page: Page) => page.locator("#detail");
