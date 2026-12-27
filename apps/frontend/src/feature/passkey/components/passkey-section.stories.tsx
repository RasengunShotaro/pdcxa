import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { Passkey } from "../hooks/use-passkeys";
import { PasskeySection } from "./passkey-section";

const MAC: Passkey = {
  id: "mac",
  name: "Mac の Chrome",
  createdAt: new Date(2026, 10, 4),
};

const IPHONE: Passkey = {
  id: "iphone",
  name: "iPhone の Safari",
  createdAt: new Date(2026, 11, 12),
};

const meta: Meta<typeof PasskeySection> = {
  title: "プロフィール/PasskeySection",
  component: PasskeySection,
  decorators: [
    (Story) => (
      <div className="mx-auto w-full max-w-lg p-4">
        <Story />
      </div>
    ),
  ],
  parameters: { layout: "fullscreen" },
  args: {
    createDefaultName: () => "Windows の Edge",
    isSupported: true,
    list: { status: "ready", passkeys: [MAC, IPHONE] },
    onAdd: fn(async () => ({ ok: true }) as const),
    onDelete: fn(async () => ({ ok: true }) as const),
    onReload: fn(),
    onRename: fn(async () => ({ ok: true }) as const),
  },
};

export default meta;

type Story = StoryObj<typeof PasskeySection>;

const openAdd = async (canvasElement: HTMLElement) => {
  const canvas = within(canvasElement);
  await userEvent.click(
    canvas.getByRole("button", { name: "この端末にパスキーを追加" }),
  );
  return canvas.findByLabelText("パスキーの名前");
};

export const Populated: Story = {
  name: "登録したパスキーの名前と登録日を並べる",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Mac の Chrome")).toBeVisible();
    await expect(canvas.getByText("2026/11/4 に登録")).toBeVisible();
  },
};

export const MissingDetails: Story = {
  name: "名前や登録日が無いパスキーも見分けて操作できる",
  args: {
    list: {
      status: "ready",
      passkeys: [{ id: "old", name: null, createdAt: null }],
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("登録日は不明")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "「名前のないパスキー」を削除" }),
    ).toBeEnabled();
  },
};

export const Empty: Story = {
  name: "1つも無いときは、できることを伝えて追加を促す",
  args: { list: { status: "ready", passkeys: [] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("パスキーはまだありません")).toBeVisible();
    await expect(
      canvas.getByRole("button", { name: "この端末にパスキーを追加" }),
    ).toBeEnabled();
  },
};

export const Loading: Story = {
  name: "読み込みの間は、一覧の形を先に見せる",
  args: { list: { status: "loading" } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByRole("status", {
        name: "パスキーを読み込み中",
      }),
    ).toBeVisible();
  },
};

export const LoadFailed: Story = {
  name: "一覧を読めないときは、無いとは言わずに再試行を促す",
  args: { list: { status: "error" } },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("alert")).toHaveTextContent(
      "パスキーを読み込めませんでした",
    );
    await userEvent.click(canvas.getByRole("button", { name: "再試行" }));

    await expect(args.onReload).toHaveBeenCalledOnce();
  },
};

export const Unsupported: Story = {
  name: "対応していないブラウザでは、追加できない理由を伝える",
  args: { isSupported: false },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByRole("button", { name: "この端末にパスキーを追加" }),
    ).toBeDisabled();
    await expect(
      canvas.getByText(
        "このブラウザはパスキーに対応していないため、追加できません",
      ),
    ).toBeVisible();
  },
};

export const Add: Story = {
  name: "端末から作った名前を直してパスキーを追加できる",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const name = await openAdd(canvasElement);
    await expect(name).toHaveValue("Windows の Edge");

    await userEvent.clear(name);
    await userEvent.type(name, "仕事用");
    await userEvent.click(canvas.getByRole("button", { name: "追加する" }));

    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "パスキーを追加しました",
      ),
    );
    await expect(args.onAdd).toHaveBeenCalledWith("仕事用");
  },
};

export const Adding: Story = {
  name: "追加の間は、待ちを伝えてほかの操作を止める",
  args: { onAdd: () => new Promise<never>(() => undefined) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await openAdd(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "追加する" }));

    await expect(
      await canvas.findByRole("button", { name: "追加しています" }),
    ).toBeDisabled();
    await expect(
      canvas.getByRole("button", { name: "「Mac の Chrome」を削除" }),
    ).toBeDisabled();
  },
};

export const AlreadyRegistered: Story = {
  name: "既に登録済みの端末だと、その場で理由を伝える",
  args: { onAdd: async () => ({ ok: false, reason: "alreadyRegistered" }) },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await openAdd(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "追加する" }));

    await expect(await canvas.findByRole("alert")).toHaveTextContent(
      "この端末のパスキーは、既に登録されています。",
    );
  },
};

export const ReverificationStopped: Story = {
  name: "本人確認をやめると、変えていないことを穏当に伝える",
  args: {
    onDelete: async () => ({ ok: false, reason: "reverificationStopped" }),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "「Mac の Chrome」を削除" }),
    );

    await userEvent.click(
      await canvas.findByRole("button", { name: "削除する" }),
    );

    await waitFor(() =>
      expect(canvas.getByRole("status")).toHaveTextContent(
        "本人確認が完了しなかったため、パスキーは変更されていません",
      ),
    );
    await expect(canvas.queryByRole("alert")).not.toBeInTheDocument();
  },
};

export const Rename: Story = {
  name: "今の名前を直して変更できる",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "「Mac の Chrome」の名前を変更" }),
    );
    const name = await canvas.findByLabelText("パスキーの名前");

    await userEvent.clear(name);
    await userEvent.type(name, "自宅の Mac");
    await userEvent.click(canvas.getByRole("button", { name: "保存する" }));

    await waitFor(() =>
      expect(args.onRename).toHaveBeenCalledWith({
        id: "mac",
        name: "自宅の Mac",
      }),
    );
  },
};

export const BlankName: Story = {
  name: "名前を空にすると、送る前に入力を求める",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const name = await openAdd(canvasElement);

    await userEvent.clear(name);
    await userEvent.click(canvas.getByRole("button", { name: "追加する" }));

    await waitFor(() =>
      expect(canvas.getByText("名前を入力してください")).toBeVisible(),
    );
    await expect(args.onAdd).not.toHaveBeenCalled();
  },
};

export const CancelDelete: Story = {
  name: "削除の確認でやめると、消さずに元のボタンへ戻る",
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "「Mac の Chrome」を削除" }),
    );

    await userEvent.click(
      await canvas.findByRole("button", { name: "キャンセル" }),
    );

    await waitFor(() =>
      expect(
        canvas.getByRole("button", { name: "「Mac の Chrome」を削除" }),
      ).toHaveFocus(),
    );
    await expect(args.onDelete).not.toHaveBeenCalled();
  },
};

export const DeleteLast: Story = {
  name: "最後の1つは、メールでログインできると伝えてから消す",
  decorators: [
    (Story, { args }) => {
      const [passkeys, setPasskeys] = useState<readonly Passkey[]>([MAC]);
      return (
        <Story
          args={{
            ...args,
            list: { status: "ready", passkeys },
            onDelete: async (id) => {
              setPasskeys((current) =>
                current.filter((passkey) => passkey.id !== id),
              );
              return { ok: true };
            },
          }}
        />
      );
    },
  ],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      canvas.getByRole("button", { name: "「Mac の Chrome」を削除" }),
    );
    await expect(
      await canvas.findByText(/メールの確認コードでログインできます/),
    ).toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "削除する" }));

    await expect(
      await canvas.findByText("パスキーはまだありません"),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(canvas.queryByText("Mac の Chrome")).not.toBeInTheDocument(),
    );
  },
};
