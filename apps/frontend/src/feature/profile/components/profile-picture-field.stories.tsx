import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { ProfilePictureField } from "./profile-picture-field";

const meta: Meta<typeof ProfilePictureField> = {
  title: "プロフィール/ProfilePictureField",
  component: ProfilePictureField,
  parameters: { layout: "centered" },
  args: {
    imageUrl: null,
    displayName: "Dev User",
    onUpload: fn(async () => undefined),
  },
};

export default meta;

type Story = StoryObj<typeof ProfilePictureField>;

const getFileInput = (canvasElement: HTMLElement): HTMLInputElement => {
  const input =
    canvasElement.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) {
    throw new Error("ファイル入力が見つかりません");
  }
  return input;
};

const aPicture = (): Promise<File> => {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 480;
  return new Promise((resolve, reject) =>
    canvas.toBlob((image) =>
      image
        ? resolve(new File([image], "avatar.png", { type: "image/png" }))
        : reject(new Error("画像を作れません")),
    ),
  );
};

const inlineStatusText = (canvasElement: HTMLElement): string | undefined =>
  canvasElement.querySelector('p[role="status"]')?.textContent ?? undefined;

export const SelectSuccess: Story = {
  name: "画像を選ぶと変更完了を画面内に表示する",
  play: async ({ args, canvasElement }) => {
    const file = await aPicture();

    await userEvent.upload(getFileInput(canvasElement), file);

    await waitFor(() =>
      expect(inlineStatusText(canvasElement)).toBe("画像を変更しました"),
    );
    await expect(args.onUpload).toHaveBeenCalledWith(
      expect.objectContaining({ type: "image/jpeg" }),
    );
  },
};

export const OversizeRejected: Story = {
  name: "10MBを超える画像は選んだ時点で拒否しエラーを表示する",
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const tooBig = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "big.png", {
      type: "image/png",
    });

    await userEvent.upload(getFileInput(canvasElement), tooBig);

    await waitFor(() =>
      expect(
        canvas.getByText("ファイルサイズは10MB以下にしてください"),
      ).toBeInTheDocument(),
    );
  },
};

export const UploadFailureKeepsError: Story = {
  name: "アップロードに失敗すると画面内 Alert を出す",
  args: {
    onUpload: () => Promise.reject(new Error("network down")),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const file = await aPicture();

    await userEvent.upload(getFileInput(canvasElement), file);

    await waitFor(() =>
      expect(
        canvas.getByText(
          "画像のアップロードに失敗しました。時間をおいて再試行してください。",
        ),
      ).toBeInTheDocument(),
    );
  },
};

export const InitialWithoutImage: Story = {
  name: "画像が無い人は、名前の頭文字を見せる",
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText("D")).toBeVisible();
  },
};

export const UnreadableImage: Story = {
  name: "開けない画像だと、別の画像を選ぶよう伝えて送らない",
  play: async ({ args, canvasElement }) => {
    const broken = new File([new Uint8Array(1024)], "broken.png", {
      type: "image/png",
    });

    await userEvent.upload(getFileInput(canvasElement), broken);

    await expect(
      await within(canvasElement).findByText(
        "この画像は読み込めませんでした。別の画像を選んでください。",
      ),
    ).toBeInTheDocument();
    await expect(args.onUpload).not.toHaveBeenCalled();
  },
};

export const Uploading: Story = {
  name: "送っている間は、ボタンの中で待ちを伝える",
  args: { onUpload: () => new Promise<never>(() => undefined) },
  play: async ({ canvasElement }) => {
    await userEvent.upload(getFileInput(canvasElement), await aPicture());

    await expect(
      await within(canvasElement).findByRole("button", {
        name: "アップロード中",
      }),
    ).toBeDisabled();
  },
};
