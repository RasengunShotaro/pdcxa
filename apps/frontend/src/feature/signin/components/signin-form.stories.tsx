import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { メールでログインした直後の印 } from "@/feature/passkey/just-signed-in";
import { 本人と確認できない人のログアウト } from "@/feature/reverification/forced-sign-out";
import { パスキーの印 } from "@/lib/auth/passkey-mark";
import { stayAt } from "@/lib/navigation/stay-at";
import { SignInForm } from "./signin-form";

const CODE_SENT = "登録済みのメールアドレスの場合は、確認コードを送信しました";

const NOTICE = "パスワードログインは廃止しました";

const windowの値を差し替える = ({
  name,
  descriptor,
}: {
  name: "localStorage" | "PublicKeyCredential";
  descriptor: PropertyDescriptor;
}) => {
  const original = Object.getOwnPropertyDescriptor(window, name);
  Object.defineProperty(window, name, { configurable: true, ...descriptor });
  return () => {
    if (original) {
      Object.defineProperty(window, name, original);
    }
  };
};

const パスキーを使ったことがある端末 = () => {
  パスキーの印.付ける();
};

const meta: Meta<typeof SignInForm> = {
  title: "サインイン/SignInForm",
  component: SignInForm,
  parameters: { layout: "centered" },
  decorators: [
    (Story) => (
      <div className="w-81 max-w-full">
        <Story />
      </div>
    ),
  ],
  beforeEach: () => {
    パスキーの印.消す();
    return () => パスキーの印.消す();
  },
  args: {
    flow: {
      signInWithPasskey: fn(async () => ({ ok: true }) as const),
      sendCode: fn(async () => ({ ok: true }) as const),
      signInWithCode: fn(async () => ({ ok: true }) as const),
    },
    sendSupportRequest: fn(async () => ({ ok: true }) as const),
    loadPage: fn(),
    now: () => new Date("2027-01-10T12:00:00+09:00"),
  },
};

export default meta;

type Story = StoryObj<typeof SignInForm>;

const 前の人のデータが残る端末 = new QueryClient();

const okFlow = {
  signInWithPasskey: async () => ({ ok: true }) as const,
  sendCode: async () => ({ ok: true }) as const,
  signInWithCode: async () => ({ ok: true }) as const,
};

const コードを送る = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.type(
    await canvas.findByLabelText("メールアドレス"),
    "user@example.com",
  );
  await userEvent.click(
    canvas.getByRole("button", { name: "確認コードを受け取る" }),
  );
  return canvas.findByLabelText("確認コード");
};

const ログインの完了を待つ = () =>
  waitFor(() => expect(getRouter().push).toHaveBeenCalledWith("/"));

export const SupportLockedWhileSending: Story = {
  name: "コードを送っている間は、メールが使えない方の画面へ移れない",
  args: {
    flow: { ...okFlow, sendCode: () => new Promise<never>(() => undefined) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(
      await canvas.findByLabelText("メールアドレス"),
      "user@example.com",
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "確認コードを受け取る" }),
    );

    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: "メールが使えない方" }),
      ).toBeDisabled(),
    );
  },
};

export const FirstVisit: Story = {
  name: "パスキーを使ったことがない端末では、両方の手段を出す",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole("button", { name: "パスキーでログイン" }),
    ).toBeVisible();
    await expect(canvas.getByLabelText("メールアドレス")).toBeVisible();
  },
};

export const MethodChangeNotice: Story = {
  name: "パスキーを使ったことがない端末では、初回はメール、次回からパスキーと知らせる",
  play: async ({ canvasElement }) => {
    const notice = within(
      await within(canvasElement).findByRole("note", { name: NOTICE }),
    );

    const steps = notice.getAllByRole("listitem");
    await expect(steps).toHaveLength(2);
    await expect(steps[0]).toHaveTextContent(
      "初回はメールでログインしてください",
    );
    await expect(steps[1]).toHaveTextContent(
      "次回からはパスキーでログインできます",
    );
  },
};

export const MethodChangeNoticeWithoutPasskey: Story = {
  name: "パスキーに対応していないブラウザでは、メールでのログインだけを知らせる",
  beforeEach: () =>
    windowの値を差し替える({
      name: "PublicKeyCredential",
      descriptor: { value: undefined, writable: true },
    }),
  play: async ({ canvasElement }) => {
    const notice = within(
      await within(canvasElement).findByRole("note", { name: NOTICE }),
    );

    const steps = notice.getAllByRole("listitem");
    await expect(steps).toHaveLength(1);
    await expect(steps[0]).toHaveTextContent(
      "これからはメールでログインしてください",
    );
  },
};

export const MethodChangeNoticeEnded: Story = {
  name: "1月31日になると、ログイン方法の変更を知らせない",
  args: { now: () => new Date("2027-01-31T00:00:00+09:00") },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByLabelText("メールアドレス");

    await expect(canvas.queryByRole("note")).not.toBeInTheDocument();
  },
};

export const MethodChangeNoticeHidden: Story = {
  name: "パスキーを使ったことがある端末では、ログイン方法の変更を知らせない",
  beforeEach: パスキーを使ったことがある端末,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole("heading", { name: "おかえりなさい" });

    await expect(canvas.queryByRole("note")).not.toBeInTheDocument();
  },
};

export const PasskeyUsedBefore: Story = {
  name: "パスキーを使ったことがある端末では、パスキーだけを出す",
  beforeEach: パスキーを使ったことがある端末,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      await canvas.findByRole("button", { name: "パスキーでログイン" }),
    ).toBeVisible();
    await expect(
      canvas.getByRole("heading", { name: "おかえりなさい" }),
    ).toBeVisible();
    await expect(
      canvas.queryByLabelText("メールアドレス"),
    ).not.toBeInTheDocument();
    await expect(
      canvas.queryByRole("button", { name: "メールが使えない方" }),
    ).not.toBeInTheDocument();
  },
};

export const ChooseEmail: Story = {
  name: "パスキーを使ったことがある端末でも、メールでログインを選ぶとすぐアドレスを入力できる",
  beforeEach: パスキーを使ったことがある端末,
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "メールでログイン" }),
    );

    const email = await canvas.findByLabelText("メールアドレス");
    await waitFor(() => expect(email).toHaveFocus());
    await expect(
      canvas.queryByRole("button", { name: "メールでログイン" }),
    ).not.toBeInTheDocument();
    await expect(args.flow?.signInWithPasskey).not.toHaveBeenCalled();
    await expect(パスキーの印.ある()).toBe(true);
  },
};

export const ChooseEmailLockedWhilePending: Story = {
  name: "パスキーの確認を待つ間は、メールでログインに切り替えられない",
  beforeEach: パスキーを使ったことがある端末,
  args: {
    flow: { ...okFlow, signInWithPasskey: () => new Promise(() => {}) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "パスキーでログイン" }),
    );

    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: "メールでログイン" }),
      ).toBeDisabled(),
    );
  },
};

export const PasskeyUnsupported: Story = {
  name: "パスキーに対応していないブラウザでは、メールだけを出す",
  beforeEach: () =>
    windowの値を差し替える({
      name: "PublicKeyCredential",
      descriptor: { value: undefined, writable: true },
    }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByLabelText("メールアドレス")).toBeVisible();
    await expect(
      canvas.queryByRole("button", { name: "パスキーでログイン" }),
    ).not.toBeInTheDocument();
  },
};

export const StorageUnavailable: Story = {
  name: "端末に印を保存できなくても、両方の手段を出してログインできる",
  beforeEach: () =>
    windowの値を差し替える({
      name: "localStorage",
      descriptor: {
        get: () => {
          throw new DOMException("denied", "SecurityError");
        },
      },
    }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByLabelText("メールアドレス")).toBeVisible();
    await userEvent.click(
      canvas.getByRole("button", { name: "パスキーでログイン" }),
    );

    await ログインの完了を待つ();
  },
};

export const PasskeySuccess: Story = {
  name: "パスキーでログインすると、その端末に使った印を残す",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "パスキーでログイン" }),
    );

    await ログインの完了を待つ();
    await expect(パスキーの印.ある()).toBe(true);
  },
};

export const StuckAfterSignIn: Story = {
  name: "ログインしたのにアプリへ移れなければ、全体を読み込む",
  beforeEach: () => stayAt("/signin"),
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "パスキーでログイン" }),
    );

    await waitFor(() => expect(args.loadPage).toHaveBeenCalledWith("/"));
    await expect(args.loadPage).toHaveBeenCalledOnce();
  },
};

export const PreviousPersonForgotten: Story = {
  name: "ログインすると、前の人のデータを端末から消す",
  beforeEach: () => {
    前の人のデータが残る端末.setQueryData(["user"], "前の人");
  },
  decorators: [
    (Story) => (
      <QueryClientProvider client={前の人のデータが残る端末}>
        <Story />
      </QueryClientProvider>
    ),
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "パスキーでログイン" }),
    );

    await ログインの完了を待つ();
    await expect(
      前の人のデータが残る端末.getQueryData(["user"]),
    ).toBeUndefined();
  },
};

export const ReleasesForcedSignOut: Story = {
  name: "ログインし直すと、前のログアウトのやり直しを求めない",
  beforeEach: async () => {
    await 本人と確認できない人のログアウト.start({
      userId: "user_b",
      signOut: () => Promise.reject(new Error("offline")),
    });
    return () => 本人と確認できない人のログアウト.reset();
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "パスキーでログイン" }),
    );

    await ログインの完了を待つ();
    await expect(本人と確認できない人のログアウト.read()).toBe("none");
    await expect(本人と確認できない人のログアウト.needsResume()).toBe(false);
  },
};

export const PasskeyFailure: Story = {
  name: "パスキーに失敗すると、メールの欄が現れ、印が消える",
  beforeEach: パスキーを使ったことがある端末,
  args: {
    flow: { ...okFlow, signInWithPasskey: async () => ({ ok: false }) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "パスキーでログイン" }),
    );

    const email = await canvas.findByLabelText("メールアドレス");
    await waitFor(() => expect(email).toBeVisible());
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "パスキーでログインできませんでした。もう一度試すか、メールの確認コードでログインしてください。",
    );
    await expect(canvas.queryByRole("note")).not.toBeInTheDocument();
    await expect(パスキーの印.ある()).toBe(false);
  },
};

export const PasskeyPending: Story = {
  name: "パスキーの確認を待つ間は、ほかの操作を受け付けない",
  args: {
    flow: { ...okFlow, signInWithPasskey: () => new Promise(() => {}) },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(
      await canvas.findByRole("button", { name: "パスキーでログイン" }),
    );

    await expect(
      await canvas.findByRole("button", { name: "確認しています" }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "確認コードを受け取る" }),
    ).toBeDisabled();
  },
};

export const InvalidEmail: Story = {
  name: "メールアドレスの形式が不正なら、送る前に断る",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(
      await canvas.findByLabelText("メールアドレス"),
      "not-an-email",
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "確認コードを受け取る" }),
    );

    await expect(
      await canvas.findByText("メールアドレスの形式が正しくありません"),
    ).toBeVisible();
    await expect(args.flow?.sendCode).not.toHaveBeenCalled();
  },
};

export const CodeSent: Story = {
  name: "コードを送ると、送信先と届かないときの案内を出す",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const code = await コードを送る(canvasElement);

    await expect(canvas.getByRole("status")).toHaveTextContent(CODE_SENT);
    await waitFor(() =>
      expect(canvas.getByText("「プロモーション」を確認")).toBeVisible(),
    );
    await expect(canvas.getByText("user@example.com")).toBeInTheDocument();
    await waitFor(() => expect(code).toHaveFocus());
  },
};

export const ResendWait: Story = {
  name: "送った直後は、再送できるまでの残り時間を見せる",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await コードを送る(canvasElement);

    await expect(
      canvas.getByRole("button", { name: /^再送する（あと\d+秒）$/ }),
    ).toBeDisabled();
  },
};

export const SendTooMany: Story = {
  name: "コードを送る回数が上限を超えると、時間をおくよう伝える",
  args: {
    flow: {
      ...okFlow,
      sendCode: async () => ({ ok: false, reason: "tooMany" }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.type(
      await canvas.findByLabelText("メールアドレス"),
      "user@example.com",
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "確認コードを受け取る" }),
    );

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "操作の回数が多すぎます。時間をおいて再試行してください。",
    );
  },
};

export const SendOffline: Story = {
  name: "通信できずコードを送れないときは、接続の確認を促して入力を残す",
  args: {
    flow: {
      ...okFlow,
      sendCode: async () => ({ ok: false, reason: "offline" }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const email = await canvas.findByLabelText("メールアドレス");

    await userEvent.type(email, "user@example.com");
    await userEvent.click(
      canvas.getByRole("button", { name: "確認コードを受け取る" }),
    );

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。",
    );
    await expect(email).toHaveValue("user@example.com");
  },
};

export const CodeSuccess: Story = {
  name: "6桁そろうと、ボタンを押さなくてもログインする",
  play: async ({ args, canvasElement }) => {
    const code = await コードを送る(canvasElement);

    await userEvent.type(code, "123456");

    await ログインの完了を待つ();
    await expect(args.flow?.signInWithCode).toHaveBeenCalledOnce();
    await expect(args.flow?.signInWithCode).toHaveBeenCalledWith({
      email: "user@example.com",
      code: "123456",
    });
  },
};

export const CodeSuccessLeadsToPasskeyPrompt: Story = {
  name: "コードでログインすると、次の画面でパスキーの追加を案内できる",
  beforeEach: () => {
    メールでログインした直後の印.消す();
    return () => メールでログインした直後の印.消す();
  },
  play: async ({ canvasElement }) => {
    const code = await コードを送る(canvasElement);

    await userEvent.type(code, "123456");

    await ログインの完了を待つ();
    await expect(メールでログインした直後の印.ある()).toBe(true);
  },
};

export const IncorrectCode: Story = {
  name: "違うコードを入れると、理由を伝えて最初の桁から入れ直せる",
  args: {
    flow: {
      ...okFlow,
      signInWithCode: async () => ({ ok: false, reason: "incorrectCode" }),
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const code = await コードを送る(canvasElement);

    await userEvent.type(code, "000000");

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "確認コードが正しくありません。最新のメールに記載されたコードを入力してください。",
    );
    await expect(code).toHaveValue("");
    await expect(code).toHaveFocus();
  },
};

export const ChangeAddress: Story = {
  name: "戻るを押すと、入力したアドレスを残して最初の画面に戻る",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await コードを送る(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "戻る" }));

    const email = await canvas.findByLabelText("メールアドレス");
    await expect(email).toHaveValue("user@example.com");
    await waitFor(() => expect(email).toHaveFocus());
  },
};

export const OpenSupport: Story = {
  name: "メールが使えない方を押すと、アドレスを引き継いで窓口に替わる",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      await canvas.findByLabelText("メールアドレス"),
      "user@example.com",
    );

    await userEvent.click(
      canvas.getByRole("button", { name: "メールが使えない方" }),
    );

    await expect(
      await canvas.findByLabelText("登録済みのメールアドレス"),
    ).toHaveValue("user@example.com");
    await expect(
      canvas.getByRole("region", { name: "メールが使えない方" }),
    ).toBeVisible();
  },
};

export const BackToMethods: Story = {
  name: "窓口で戻るを押すと、入力したアドレスを残して最初の画面に戻る",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      await canvas.findByLabelText("メールアドレス"),
      "user@example.com",
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "メールが使えない方" }),
    );

    await userEvent.click(await canvas.findByRole("button", { name: "戻る" }));

    await expect(await canvas.findByLabelText("メールアドレス")).toHaveValue(
      "user@example.com",
    );
  },
};

export const BackToCode: Story = {
  name: "コードの入力から窓口を開いて戻ると、コードの入力に戻る",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await コードを送る(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "メールが使えない方" }),
    );
    await expect(
      await canvas.findByLabelText("登録済みのメールアドレス"),
    ).toHaveValue("user@example.com");

    await userEvent.click(canvas.getByRole("button", { name: "戻る" }));

    await expect(
      await canvas.findByLabelText("確認コード"),
    ).toBeInTheDocument();
    await expect(canvas.getByText("user@example.com")).toBeInTheDocument();
  },
};

export const SupportAccepted: Story = {
  name: "窓口に送ると、受け付けたことと急ぐときの連絡先を伝える",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      await canvas.findByLabelText("メールアドレス"),
      "user@example.com",
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "メールが使えない方" }),
    );
    await userEvent.type(
      await canvas.findByLabelText("お問い合わせ内容"),
      "機種変更をしました",
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "問い合わせを送信する" }),
    );

    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "お問い合わせを受け付けました。登録済みのメールアドレスの場合は、運営に届きます。お急ぎの場合は、運営に直接ご連絡ください。",
      ),
    );
    await expect(args.sendSupportRequest).toHaveBeenCalledOnce();
    await expect(args.sendSupportRequest).toHaveBeenCalledWith({
      email: "user@example.com",
      message: "機種変更をしました",
    });
  },
};
