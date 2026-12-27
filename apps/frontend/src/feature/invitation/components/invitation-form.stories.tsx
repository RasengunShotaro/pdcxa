import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { HttpResponse, http } from "msw";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { InvitationForm } from "./invitation-form";

const createInvitationOk = () =>
  http.post("*/invitation/create", () =>
    HttpResponse.json({}, { status: 200 }),
  );

const createInvitationFail = (status: number) =>
  http.post("*/invitation/create", () => new HttpResponse(null, { status }));

const meta: Meta<typeof InvitationForm> = {
  title: "招待/InvitationForm",
  component: InvitationForm,
  parameters: { layout: "centered" },
};

export default meta;

type Story = StoryObj<typeof InvitationForm>;

export const SubmitSuccess: Story = {
  name: "送信に成功すると成功表示が出て入力がクリアされる",
  parameters: { msw: { handlers: [createInvitationOk()] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("メールアドレス");
    await userEvent.type(input, "invite@example.com");
    await userEvent.click(
      canvas.getByRole("button", { name: "PDCXAの世界に招待" }),
    );

    await waitFor(() =>
      expect(
        canvas.getByText("invite@example.comに招待を送信しました。"),
      ).toBeInTheDocument(),
    );
    expect(input).toHaveValue("");
  },
};

export const InvalidEmail: Story = {
  name: "メール形式が不正だとフィールドエラーを出し送信しない",
  parameters: { msw: { handlers: [createInvitationOk()] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(
      canvas.getByLabelText("メールアドレス"),
      "not-an-email",
    );
    await userEvent.click(
      canvas.getByRole("button", { name: "PDCXAの世界に招待" }),
    );

    await waitFor(() =>
      expect(
        canvas.getByText("メールアドレスの形式が正しくありません"),
      ).toBeInTheDocument(),
    );
    expect(canvas.queryByText(/に招待を送信しました/)).not.toBeInTheDocument();
  },
};

export const SubmitFailure: Story = {
  name: "送信に失敗すると固定文言のAlertを出し入力を保持する",
  parameters: { msw: { handlers: [createInvitationFail(500)] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("メールアドレス");
    await userEvent.type(input, "invite@example.com");
    await userEvent.click(
      canvas.getByRole("button", { name: "PDCXAの世界に招待" }),
    );

    await waitFor(() =>
      expect(canvas.getByRole("alert")).toHaveTextContent(
        "通信に失敗しました。再試行してください",
      ),
    );
    expect(input).toHaveValue("invite@example.com");
  },
};

export const TooManyInvitations: Story = {
  name: "招待の回数が上限を超えると、時間をおいて再試行するよう伝える",
  parameters: { msw: { handlers: [createInvitationFail(429)] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("メールアドレス");
    await userEvent.type(input, "invite@example.com");
    await userEvent.click(
      canvas.getByRole("button", { name: "PDCXAの世界に招待" }),
    );

    await waitFor(() =>
      expect(canvas.getByRole("alert")).toHaveTextContent(
        "操作の回数が多すぎます。時間をおいて再試行してください。",
      ),
    );
    expect(input).toHaveValue("invite@example.com");
  },
};

export const MailNotSent: Story = {
  name: "招待メールを送信できないと、送信できなかったことを伝える",
  parameters: { msw: { handlers: [createInvitationFail(502)] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText("メールアドレス");
    await userEvent.type(input, "invite@example.com");
    await userEvent.click(
      canvas.getByRole("button", { name: "PDCXAの世界に招待" }),
    );

    await waitFor(() =>
      expect(canvas.getByRole("alert")).toHaveTextContent(
        "招待メールを送信できませんでした。時間をおいて再試行してください。",
      ),
    );
    expect(input).toHaveValue("invite@example.com");
  },
};
