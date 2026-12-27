import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { getRouter } from "@storybook/nextjs-vite/navigation.mock";
import { expect, fn, mocked, userEvent, waitFor, within } from "storybook/test";
import { メールでログインした直後の印 } from "@/feature/passkey/just-signed-in";
import { LoginScene } from "@/feature/signin/components/login-scene/login-scene";
import { stayAt } from "@/lib/navigation/stay-at";
import type {
  AcceptInvitationResult,
  CheckInvitationResult,
  InvitationFlow,
} from "../invitation";
import { SignupPanel } from "./signup-panel";

const aFlow = (overrides: Partial<InvitationFlow> = {}): InvitationFlow => ({
  checkInvitation: async (): Promise<CheckInvitationResult> => ({
    ok: true,
    email: "hanako@example.com",
  }),
  acceptInvitation: async (): Promise<AcceptInvitationResult> => ({ ok: true }),
  ...overrides,
});

const meta: Meta<typeof SignupPanel> = {
  title: "登録/SignupPanel",
  component: SignupPanel,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <LoginScene>
        <Story />
      </LoginScene>
    ),
  ],
  args: { token: "invitation-token", flow: aFlow(), loadPage: fn() },
  beforeEach: () => {
    メールでログインした直後の印.消す();
  },
};

export default meta;

type Story = StoryObj<typeof SignupPanel>;

const fillAndSubmit = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.type(await canvas.findByLabelText("表示名"), "山田 花子");
  await userEvent.type(canvas.getByLabelText("ID"), "hanako");
  await userEvent.click(canvas.getByRole("button", { name: "登録する" }));
};

export const Ready: Story = {
  name: "使える招待なら、最初の入力欄から書き始められる",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() =>
      expect(canvas.getByText("hanako@example.com")).toBeVisible(),
    );
    await waitFor(() => expect(canvas.getByLabelText("表示名")).toHaveFocus());
  },
};

export const Checking: Story = {
  name: "招待を確かめているあいだは、使えないとは言わない",
  args: {
    flow: aFlow({
      checkInvitation: () => new Promise<CheckInvitationResult>(() => {}),
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole("status")).toHaveTextContent(
      "招待を確認しています",
    );
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
};

export const InvalidInvitation: Story = {
  name: "使えない招待は、送り直してもらうよう案内する",
  args: {
    flow: aFlow({
      checkInvitation: async () => ({ ok: false, reason: "invalidInvitation" }),
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "この招待リンクは無効です。招待した方に、もう一度招待を送ってもらってください。",
    );
    await expect(
      canvas.getByRole("link", { name: "登録済みの方はログイン" }),
    ).toHaveAttribute("href", "/signin");
  },
};

export const LinkIncomplete: Story = {
  name: "招待の情報が無いリンクは、メールから開き直すよう案内する",
  args: { token: null },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "招待の情報を読み取れませんでした。招待メールのリンクを、もう一度開いてください。",
    );
  },
};

export const OfflineThenRetry: Story = {
  name: "通信できずに確かめられなくても、その場でもう一度確かめられる",
  args: {
    flow: aFlow({
      checkInvitation: fn(
        async (): Promise<CheckInvitationResult> => ({
          ok: false,
          reason: "offline",
        }),
      ),
    }),
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "通信できませんでした。インターネットの接続を確認して、もう一度お試しください。",
    );
    await expect(canvas.queryByText(/この招待リンクは無効です/)).toBeNull();
    if (args.flow) {
      mocked(args.flow.checkInvitation).mockResolvedValue({
        ok: true,
        email: "hanako@example.com",
      });
    }
    await userEvent.click(
      canvas.getByRole("button", { name: "もう一度確認する" }),
    );

    await waitFor(() => expect(canvas.getByLabelText("ID")).toBeVisible());
  },
};

export const CheckFailed: Story = {
  name: "原因が分からず確かめられないときは、招待が使えないとは言わない",
  args: {
    flow: aFlow({
      checkInvitation: async () => ({ ok: false, reason: "unknown" }),
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "招待を確認できませんでした。時間をおいて再試行してください。",
    );
    await expect(canvas.queryByText(/この招待リンクは無効です/)).toBeNull();
  },
};

export const Registered: Story = {
  name: "登録すると、直後の印を付けてアプリへ進む",
  args: {
    flow: aFlow({
      acceptInvitation: fn(
        async (): Promise<AcceptInvitationResult> => ({ ok: true }),
      ),
    }),
  },
  play: async ({ args, canvasElement }) => {
    await fillAndSubmit(canvasElement);

    await waitFor(() => expect(getRouter().replace).toHaveBeenCalledWith("/"));
    await expect(メールでログインした直後の印.ある()).toBe(true);
    await expect(args.flow?.acceptInvitation).toHaveBeenCalledWith({
      token: "invitation-token",
      displayName: "山田 花子",
      userName: "hanako",
    });
  },
};

export const StuckAfterRegistered: Story = {
  name: "登録したのにアプリへ移れなければ、全体を読み込む",
  beforeEach: () => stayAt("/signup"),
  play: async ({ args, canvasElement }) => {
    await fillAndSubmit(canvasElement);

    await waitFor(() => expect(args.loadPage).toHaveBeenCalledWith("/"));
  },
};

export const AlreadyRegistered: Story = {
  name: "登録済みなら、ログインへ案内する",
  args: {
    flow: aFlow({
      acceptInvitation: async () => ({
        ok: false,
        reason: "alreadyRegistered",
      }),
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await fillAndSubmit(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "ログイン画面からログインしてください",
    );
    await expect(
      canvas.getByRole("link", { name: "ログインへ進む" }),
    ).toHaveAttribute("href", "/signin");
    await expect(メールでログインした直後の印.ある()).toBe(false);
  },
};

export const InvalidatedWhileFilling: Story = {
  name: "入力しているあいだに使えなくなった招待も、使えないと伝える",
  args: {
    flow: aFlow({
      acceptInvitation: async () => ({
        ok: false,
        reason: "invalidInvitation",
      }),
    }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await fillAndSubmit(canvasElement);

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "この招待リンクは無効です",
    );
  },
};
