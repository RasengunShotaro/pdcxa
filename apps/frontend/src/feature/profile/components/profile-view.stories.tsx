import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { ProfileEditorContent, ProfileView } from "./profile-view";

const meta: Meta<typeof ProfileView> = {
  title: "プロフィール/ProfileView",
  component: ProfileView,
  decorators: [
    (Story) => (
      <div className="mx-auto w-full max-w-2xl p-4">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "fullscreen" },
};

export default meta;

type Story = StoryObj<typeof ProfileView>;

export const Populated: Story = {
  name: "現在の表示名と画像変更ボタンを表示する",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("heading", { name: "プロフィール画像" }),
    ).toBeInTheDocument();
    await expect(canvas.getByRole("textbox", { name: "表示名" })).toHaveValue(
      "Dev User",
    );
    await expect(
      canvas.getByRole("button", { name: "画像を変更する" }),
    ).toBeVisible();
  },
};

const retry = fn();

export const LoadFailed: Story = {
  name: "自分の情報を読み込めないと、失敗を伝えて再試行できる",
  beforeEach: () => {
    retry.mockClear();
  },
  render: () => (
    <ProfileEditorContent
      onRetry={retry}
      state={{ status: "failed", user: null }}
    />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "プロフィールを読み込めませんでした。時間をおいて再試行してください。",
    );
    await expect(
      canvas.queryByLabelText("プロフィールを読み込み中"),
    ).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "再試行" }));

    await expect(retry).toHaveBeenCalledOnce();
  },
};

export const SaveDisabledUntilChanged: Story = {
  name: "変更前は保存できない理由を添えて保存ボタンを押せなくする",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nameSection = within(canvas.getByRole("region", { name: "表示名" }));
    const handleSection = within(canvas.getByRole("region", { name: "ID" }));

    await expect(
      nameSection.getByRole("button", { name: "保存する" }),
    ).toHaveAccessibleDescription("表示名を変更すると保存できます");
    await expect(
      handleSection.getByRole("button", { name: "保存する" }),
    ).toHaveAccessibleDescription("IDを変更すると保存できます");
  },
};

export const NameValidationError: Story = {
  name: "表示名を空にして保存するとエラーを表示する",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nameSection = within(canvas.getByRole("region", { name: "表示名" }));

    await userEvent.clear(canvas.getByRole("textbox", { name: "表示名" }));
    await userEvent.click(
      nameSection.getByRole("button", { name: "保存する" }),
    );

    await waitFor(() =>
      expect(canvas.getByText("表示名を入力してください")).toBeInTheDocument(),
    );
  },
};

export const NameSubmitSuccess: Story = {
  name: "表示名の保存に成功すると完了メッセージを表示する",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const nameSection = within(canvas.getByRole("region", { name: "表示名" }));

    await userEvent.type(canvas.getByRole("textbox", { name: "表示名" }), "x");
    await userEvent.click(
      nameSection.getByRole("button", { name: "保存する" }),
    );

    await waitFor(() =>
      expect(nameSection.getByText("表示名を変更しました")).toBeInTheDocument(),
    );
  },
};

export const HandleSubmitSuccess: Story = {
  name: "ID の保存に成功すると完了メッセージを表示する",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const handleSection = within(canvas.getByRole("region", { name: "ID" }));

    await userEvent.type(handleSection.getByLabelText("ID"), "x");
    await userEvent.click(
      handleSection.getByRole("button", { name: "保存する" }),
    );

    await waitFor(() =>
      expect(handleSection.getByText("IDを変更しました")).toBeInTheDocument(),
    );
  },
};

export const PasskeyAddedThenDeleted: Story = {
  name: "追加したパスキーが一覧に出て、削除すると消える",
  play: async ({ canvasElement }) => {
    const section = within(
      within(canvasElement).getByRole("region", { name: "パスキー" }),
    );
    await userEvent.click(
      await section.findByRole("button", { name: "この端末にパスキーを追加" }),
    );
    const name = await section.findByLabelText("パスキーの名前");
    await userEvent.clear(name);
    await userEvent.type(name, "仕事用");
    await userEvent.click(section.getByRole("button", { name: "追加する" }));

    await userEvent.click(
      await section.findByRole("button", { name: "「仕事用」を削除" }),
    );
    await userEvent.click(
      await section.findByRole("button", { name: "削除する" }),
    );

    await waitFor(() =>
      expect(section.queryByText("仕事用")).not.toBeInTheDocument(),
    );
    await expect(section.getByText("Mac の Chrome")).toBeInTheDocument();
  },
};
