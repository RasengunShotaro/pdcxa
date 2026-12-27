import {
  countMails,
  receiveCode,
  receiveInvitationLink,
} from "./support/mailbox";
import { aMember } from "./support/records";
import {
  addPasskeyFromPrompt,
  deleteOnlyPasskey,
  detailOf,
  enterCode,
  expectSignedIn,
  openAppWithoutSignIn,
  openProfile,
  openSignIn,
  passCodeSignIn,
  passkeyPrompt,
  postponePasskey,
  requestCode,
  signInWithCode,
  signInWithPasskey,
  signOut,
  timelineOf,
} from "./support/screens";
import { expect, test } from "./support/test";

const ICON = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test("招待された人は、メールのリンクから登録し、追加したパスキーでログインできる", async ({
  openDevice,
  records,
}) => {
  const inviter = await records.addMember();
  const invited = aMember();
  const inviterPage = await openDevice();
  await signInWithCode({ page: inviterPage, person: inviter });
  await postponePasskey(inviterPage);
  const link = await receiveInvitationLink({
    to: invited.email,
    send: async () => {
      await inviterPage
        .getByRole("button", { name: "招待", exact: true })
        .click();
      await inviterPage.getByLabel("メールアドレス").fill(invited.email);
      await inviterPage
        .getByRole("button", { name: "PDCXAの世界に招待" })
        .click();
    },
  });

  const page = await openDevice();
  await page.goto(link);
  await expect(page.getByText(invited.email)).toBeVisible();
  await page.getByLabel("表示名", { exact: true }).fill(invited.displayName);
  await page.getByLabel("ID", { exact: true }).fill(invited.userName);
  await page.getByRole("button", { name: "登録する" }).click();
  await expectSignedIn({ page, person: invited });
  await addPasskeyFromPrompt(page);
  await signOut({ page, person: invited });
  await signInWithPasskey({ page, person: invited });
});

test("2 台の端末にパスキーを追加すると、どちらの端末でもパスキーでログインできる", async ({
  openDevice,
  records,
}) => {
  const person = await records.addMember();
  const first = await openDevice();
  await signInWithCode({ page: first, person });
  await addPasskeyFromPrompt(first);

  const second = await openDevice();
  await signInWithCode({ page: second, person });
  await addPasskeyFromPrompt(second);
  await signOut({ page: first, person });
  await signOut({ page: second, person });

  await signInWithPasskey({ page: first, person });
  await signInWithPasskey({ page: second, person });
});

test("パスキーを消した端末では、パスキーに失敗した後にメールの確認コードでログインできる", async ({
  openDevice,
  records,
}) => {
  const person = await records.addMember();
  const page = await openDevice();
  await signInWithCode({ page, person });
  await addPasskeyFromPrompt(page);
  await openProfile({ page, person });
  await deleteOnlyPasskey(page);
  await expect(
    page.getByRole("heading", { name: "パスキーはまだありません" }),
  ).toBeVisible();
  await page.goto("/");
  await signOut({ page, person });

  await page.getByRole("button", { name: "パスキーでログイン" }).click();
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "パスキーでログインできませんでした" }),
  ).toBeVisible();
  await passCodeSignIn({ page, person });
});

test("ログインから 11 分たつと、パスキーの削除は本人確認の後に続けられる", async ({
  openDevice,
  records,
}) => {
  const person = await records.addMember();
  const page = await openDevice();
  await signInWithCode({ page, person });
  await addPasskeyFromPrompt(page);
  await records.passElevenMinutes(person);
  await openProfile({ page, person });

  await deleteOnlyPasskey(page);
  await page
    .getByRole("dialog", { name: "本人確認" })
    .getByRole("button", { name: "パスキーで確認する" })
    .click();

  await expect(
    page.getByRole("heading", { name: "パスキーはまだありません" }),
  ).toBeVisible();
});

test("ログインから 11 分たつと、メールアドレスの変更は本人確認の後に続けられる", async ({
  openDevice,
  records,
}) => {
  const person = await records.addMember();
  const newEmail = aMember().email;
  const page = await openDevice();
  await signInWithCode({ page, person });
  await postponePasskey(page);
  await records.passElevenMinutes(person);
  await openProfile({ page, person });

  await page.getByRole("button", { name: "メールアドレスを変更する" }).click();
  await page.getByLabel("新しいメールアドレス").fill(newEmail);
  const reverification = page.getByRole("dialog", { name: "本人確認" });
  const currentAddressCode = await receiveCode({
    to: person.email,
    send: async () => {
      await page.getByRole("button", { name: "確認コードを送信する" }).click();
      await reverification
        .getByRole("button", { name: "メールの確認コードで確認する" })
        .click();
    },
  });
  const newAddressCode = await receiveCode({
    to: newEmail,
    send: () => enterCode({ page, code: currentAddressCode }),
  });
  await expect(reverification).toHaveCount(0);
  await enterCode({ page, code: newAddressCode });

  await expect(
    page
      .getByRole("status")
      .filter({ hasText: "メールアドレスを変更しました" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "メールアドレス" })
      .getByRole("paragraph")
      .filter({ hasText: newEmail }),
  ).toBeVisible();
});

test("ログインしていない人がアプリを開くと、ログインした後に再読み込みなしでアプリに着く", async ({
  openDevice,
  records,
}) => {
  const person = await records.addMember();
  const page = await openDevice();
  await openAppWithoutSignIn(page);
  const loadedPages: string[] = [];
  page.on("domcontentloaded", (loaded) => loadedPages.push(loaded.url()));

  await passCodeSignIn({ page, person });

  await expect(passkeyPrompt(page)).toBeVisible();
  expect(loadedPages).toEqual([]);
});

test("以前からの利用者は、初めてのログインで自分の投稿といいねをそのまま見られる", async ({
  openDevice,
  records,
}) => {
  const person = await records.addMember();
  const other = await records.addMember();
  const ownContent = `自分の投稿 ${person.userName}`;
  const likedContent = `いいねした投稿 ${person.userName}`;
  const notLikedContent = `いいねしていない投稿 ${person.userName}`;
  const ownReply = `自分の返信 ${person.userName}`;
  const likedReply = `いいねした返信 ${person.userName}`;
  await records.addPd({ author: person, content: ownContent });
  await records.addPd({ author: other, content: notLikedContent });
  const likedPdId = await records.addPd({
    author: other,
    content: likedContent,
  });
  await records.likePd({ pdId: likedPdId, by: person });
  await records.addRePd({ pdId: likedPdId, author: person, content: ownReply });
  const likedRePdId = await records.addRePd({
    pdId: likedPdId,
    author: other,
    content: likedReply,
  });
  await records.likeRePd({ rePdId: likedRePdId, by: person });
  const page = await openDevice();

  await signInWithCode({ page, person });
  await expect(passkeyPrompt(page)).toBeVisible();
  await postponePasskey(page);

  const listed = (content: string) =>
    timelineOf(page).getByRole("article").filter({ hasText: content });
  await expect(
    listed(ownContent).getByRole("button", {
      name: "自分の投稿にはいいねできません",
    }),
  ).toBeVisible();
  await expect(
    listed(likedContent).getByRole("button", {
      name: "1件のいいね、いいね済み",
    }),
  ).toBeVisible();
  await expect(
    listed(notLikedContent).getByRole("button", {
      name: "0件のいいね、未いいね",
    }),
  ).toBeVisible();

  await page.goto(`/pd/${likedPdId}`);
  const reply = (content: string) =>
    detailOf(page).getByRole("article").filter({ hasText: content });
  await expect(
    reply(ownReply).getByRole("button", {
      name: "自分の返信にはいいねできません",
    }),
  ).toBeVisible();
  await expect(
    reply(likedReply).getByRole("button", { name: "1件のいいね、いいね済み" }),
  ).toBeVisible();
});

test("ログインしたまま 2 日たってからアプリを使うと、ログインの期限が 90 日に戻る", async ({
  openDevice,
  records,
}) => {
  const person = await records.addMember();
  const page = await openDevice();
  await signInWithCode({ page, person });
  await postponePasskey(page);
  await page.goto("about:blank");
  await records.passTwoDays(person);
  await page.context().clearCookies({ name: /session_data/ });
  expect(await records.daysUntilSignedOut(person)).toBeLessThan(89);
  const signedInCookie = async () =>
    (await page.context().cookies()).find(({ name }) =>
      name.endsWith("session_token"),
    );
  const before = await signedInCookie();

  await page.goto("/");
  await expectSignedIn({ page, person });

  await expect
    .poll(() => records.daysUntilSignedOut(person))
    .toBeGreaterThan(89.9);
  await expect
    .poll(async () => (await signedInCookie())?.expires)
    .toBeGreaterThan(before?.expires ?? Number.POSITIVE_INFINITY);
});

test("表示名とアイコンを変えると、投稿の一覧と詳細に出る", async ({
  openDevice,
  records,
}) => {
  const person = await records.addMember();
  const renamed = { ...person, displayName: `改名 ${person.userName}` };
  const content = `アイコンを確かめる投稿 ${person.userName}`;
  const pdId = await records.addPd({ author: person, content });
  const page = await openDevice();
  await signInWithCode({ page, person });
  await postponePasskey(page);
  await openProfile({ page, person });

  const nameSection = page.getByRole("region", { name: "表示名" });
  await nameSection.getByRole("textbox").fill(renamed.displayName);
  await nameSection.getByRole("button", { name: "保存する" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "表示名を変更しました" }),
  ).toBeVisible();
  await page
    .getByLabel("プロフィール画像ファイルを選択")
    .setInputFiles({ name: "icon.png", mimeType: "image/png", buffer: ICON });
  await expect(
    page.getByRole("status").filter({ hasText: "画像を変更しました" }),
  ).toBeVisible();

  await page.goto("/");
  const listed = timelineOf(page)
    .getByRole("article")
    .filter({ hasText: content });
  await expect(listed).toContainText(renamed.displayName);
  await expect(listed.locator('img[src^="/api/avatar/"]')).toBeVisible();

  await page.goto(`/pd/${pdId}`);
  const detail = detailOf(page)
    .getByRole("article")
    .filter({ hasText: content });
  await expect(detail).toContainText(renamed.displayName);
  await expect(detail.locator('img[src^="/api/avatar/"]')).toBeVisible();
});

test("未登録のアドレスでも、確認コードの画面と誤りの文言が登録済みのときと変わらない", async ({
  openDevice,
  records,
}) => {
  const registered = await records.addMember();
  const unregistered = aMember();
  const seenBy = async (email: string) => {
    const page = await openDevice();
    await openSignIn(page);
    await requestCode({ page, email });
    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", { name: "ログイン", exact: true }),
    ).toHaveCount(0);
    const afterRequest = await main.ariaSnapshot();
    await enterCode({ page, code: "000000" });
    const failure = page.getByRole("alert").filter({ hasText: "確認コード" });
    await expect(failure).toBeVisible();
    return {
      afterRequest: afterRequest.replace(email, "").replace(/\d+秒/, ""),
      afterMistake: await failure.textContent(),
    };
  };

  const unregisteredView = await seenBy(unregistered.email);
  const registeredView = await seenBy(registered.email);

  expect(unregisteredView).toEqual(registeredView);
  await expect.poll(() => countMails(registered.email)).toBe(1);
  expect(await countMails(unregistered.email)).toBe(0);
});
