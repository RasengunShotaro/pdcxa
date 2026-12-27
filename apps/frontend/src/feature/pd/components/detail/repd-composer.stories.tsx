import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { RePdComposer } from "./repd-composer";

const meta: Meta<typeof RePdComposer> = {
  title: "PD詳細/RePdComposer",
  component: RePdComposer,
  parameters: { layout: "padded" },
  args: {
    isPending: false,
    onSubmitRePd: () => Promise.resolve(),
    suggestedUsers: [
      {
        id: "user_haruka",
        userFullName: "遥 佐藤",
        userName: "haruka",
        imageUrl: "",
      },
      {
        id: "user_ren",
        userFullName: "蓮 高橋",
        userName: "ren",
        imageUrl: "",
      },
    ],
  },
};

export default meta;

type Story = StoryObj<typeof RePdComposer>;

export const SubmitSuccess: Story = {
  name: "返信に成功すると入力欄を空に戻す",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = await canvas.findByRole("textbox");

    await userEvent.type(textarea, "とても参考になりました");
    await userEvent.click(canvas.getByRole("button", { name: "RePDする" }));

    await waitFor(() => expect(textarea).toHaveValue(""));
    await waitFor(() =>
      expect(
        within(document.body).getByText("RePDしました"),
      ).toBeInTheDocument(),
    );
  },
};

export const BlankIsDisabled: Story = {
  name: "空白のみでは送信できない",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = await canvas.findByRole("textbox");

    await userEvent.type(textarea, "   ");

    expect(canvas.getByRole("button", { name: "RePDする" })).toBeDisabled();
  },
};

export const OverLimitIsDisabled: Story = {
  name: "200文字超で残数が警告色になり送信できない",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = await canvas.findByRole("textbox");

    await userEvent.click(textarea);
    await userEvent.paste("あ".repeat(201));

    expect(canvas.getByRole("button", { name: "RePDする" })).toBeDisabled();
    await waitFor(() =>
      expect(canvas.getByText("残り -1 / 200")).toBeInTheDocument(),
    );
  },
};

export const SubmitFailureKeepsInput: Story = {
  name: "送信に失敗しても入力を保持し画面内 Alert を出す",
  args: { onSubmitRePd: () => Promise.reject(new Error("network down")) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const textarea = await canvas.findByRole("textbox");

    await userEvent.type(textarea, "送信に失敗するはずの返信");
    await userEvent.click(canvas.getByRole("button", { name: "RePDする" }));

    await waitFor(() =>
      expect(canvas.getByRole("alert")).toHaveTextContent(
        "通信に失敗しました。再試行してください",
      ),
    );
    expect(
      canvas.getByDisplayValue("送信に失敗するはずの返信"),
    ).toBeInTheDocument();
  },
};

export const CandidatesOpenAbove: Story = {
  name: "候補を入力欄の上に出す",
  decorators: [
    (Story) => (
      <div className="flex min-h-[calc(100svh-2rem)] flex-col">
        <Story />
      </div>
    ),
  ],
  play: async ({ canvasElement }) => {
    const textarea = await within(canvasElement).findByRole("textbox");

    await userEvent.type(textarea, "@");
    const listbox = await within(document.body).findByRole("listbox");
    const popup = listbox.closest("[data-slot=popover-content]");

    await waitFor(() =>
      expect(popup?.getBoundingClientRect().top).toBeGreaterThan(0),
    );
    expect(popup?.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      textarea.getBoundingClientRect().top,
    );
  },
};
