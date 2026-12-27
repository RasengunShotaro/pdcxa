import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useQueryClient } from "@tanstack/react-query";
import { HttpResponse, http } from "msw";
import { type ReactNode, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import type { Pd } from "@/feature/pd/types";
import { pdListQueryOptions } from "@/hooks/use-pd";
import { PdComposer } from "./pd-composer";

function ComposerHarness({ initialOpen = true }: { initialOpen?: boolean }) {
  const [open, setOpen] = useState(initialOpen);
  return (
    <div>
      <button onClick={() => setOpen(true)} type="button">
        コンポーザを開く
      </button>
      <PdComposer onOpenChange={setOpen} open={open} />
    </div>
  );
}

const createPdOk = () =>
  http.post("*/pd/create", () =>
    HttpResponse.json({ mentions: [] }, { status: 201 }),
  );

const createPdFail = () =>
  http.post("*/pd/create", () => new HttpResponse(null, { status: 500 }));

const meta: Meta<typeof PdComposer> = {
  title: "ホーム/PdComposer",
  component: PdComposer,
  parameters: { layout: "centered" },
};

export default meta;

type Story = StoryObj<typeof PdComposer>;

const getDialog = () => within(document.body).getByRole("dialog");

export const SubmitSuccess: Story = {
  name: "投稿に成功するとダイアログを閉じる",
  parameters: { msw: { handlers: [createPdOk()] } },
  render: () => <ComposerHarness />,
  play: async () => {
    const dialog = within(getDialog());
    const textarea = await dialog.findByRole("textbox");

    await userEvent.type(textarea, "今日気づいたこと");
    await userEvent.click(dialog.getByRole("button", { name: "PDする" }));

    await waitFor(() =>
      expect(
        within(document.body).queryByRole("dialog"),
      ).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(within(document.body).getByText("PDしました")).toBeInTheDocument(),
    );
  },
};

export const BlocksWhitespaceOnly: Story = {
  name: "空白だけのときは送信ボタンを押せない",
  parameters: { msw: { handlers: [createPdOk()] } },
  render: () => <ComposerHarness />,
  play: async () => {
    const dialog = within(getDialog());
    const textarea = await dialog.findByRole("textbox");

    await userEvent.type(textarea, "   ");

    expect(dialog.getByRole("button", { name: "PDする" })).toBeDisabled();
  },
};

export const CounterAndOverLimit: Story = {
  name: "文字数カウンタが更新され上限超過で送信できない",
  parameters: { msw: { handlers: [createPdOk()] } },
  render: () => <ComposerHarness />,
  play: async () => {
    const dialog = within(getDialog());
    const textarea = await dialog.findByRole("textbox");

    await userEvent.type(textarea, "あいうえお");
    expect(dialog.getByText("残り 195 / 200")).toBeInTheDocument();

    await userEvent.clear(textarea);
    await userEvent.click(textarea);
    await userEvent.paste("あ".repeat(201));

    await waitFor(() =>
      expect(dialog.getByText("残り -1 / 200")).toBeInTheDocument(),
    );
    expect(dialog.getByRole("button", { name: "PDする" })).toBeDisabled();
  },
};

export const DraftRetainedAfterClose: Story = {
  name: "閉じても下書きが保持される",
  parameters: { msw: { handlers: [createPdOk()] } },
  render: () => <ComposerHarness />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const dialog = within(getDialog());
    const textarea = await dialog.findByRole("textbox");

    await userEvent.type(textarea, "書きかけの下書き");
    await userEvent.click(dialog.getByRole("button", { name: "Close" }));

    await waitFor(() =>
      expect(
        within(document.body).queryByRole("dialog"),
      ).not.toBeInTheDocument(),
    );

    await userEvent.click(
      canvas.getByRole("button", { name: "コンポーザを開く" }),
    );

    await waitFor(() =>
      expect(
        within(getDialog()).getByDisplayValue("書きかけの下書き"),
      ).toBeInTheDocument(),
    );
  },
};

export const ImageAttachAndRemove: Story = {
  name: "画像を添付するとプレビューが出て削除で消える",
  parameters: { msw: { handlers: [createPdOk()] } },
  render: () => <ComposerHarness />,
  play: async () => {
    const dialog = within(getDialog());
    const fileInput = dialog.getByLabelText("画像ファイルを選択");
    const file = new File(["x"], "photo.png", { type: "image/png" });

    await userEvent.upload(fileInput, file);

    await waitFor(() =>
      expect(
        dialog.getByRole("img", { name: "添付する画像のプレビュー" }),
      ).toBeInTheDocument(),
    );

    await userEvent.click(dialog.getByRole("button", { name: "画像を削除" }));

    await waitFor(() =>
      expect(
        dialog.queryByRole("img", { name: "添付する画像のプレビュー" }),
      ).not.toBeInTheDocument(),
    );
  },
};

export const SubmitFailureKeepsDraft: Story = {
  name: "送信に失敗したら閉じず入力を保持してエラーを出す",
  parameters: { msw: { handlers: [createPdFail()] } },
  render: () => <ComposerHarness />,
  play: async () => {
    const dialog = within(getDialog());
    const textarea = await dialog.findByRole("textbox");

    await userEvent.type(textarea, "送信に失敗するはずの本文");
    await userEvent.click(dialog.getByRole("button", { name: "PDする" }));

    await waitFor(() =>
      expect(
        within(getDialog()).getByText("通信に失敗しました。再試行してください"),
      ).toBeInTheDocument(),
    );
    expect(
      within(getDialog()).getByDisplayValue("送信に失敗するはずの本文"),
    ).toBeInTheDocument();
  },
};

export const QuoteWithLongAuthor: Story = {
  name: "引用元の名前やハンドルが極端に長くてもダイアログの幅に収まる",
  render: () => (
    <PdComposer
      onOpenChange={() => {}}
      open
      quotedPd={{
        id: "0190d2c0-0000-7000-8000-00000000000a",
        content: "あ".repeat(200),
        createdAt: "2026-06-24T00:00:00.000Z",
        userId: "user_long",
        mentions: [],
        userDetail: {
          userFullName:
            "寿限無寿限無五劫の擦り切れ海砂利水魚の水行末雲来末風来末食う寝る処に住む処やぶら小路の藪柑子",
          userName:
            "a_very_long_username_that_hits_the_sixty_four_character_limit_x",
          imageUrl: "",
          badges: [],
        },
      }}
    />
  ),
  play: async () => {
    const dialog = getDialog();
    await within(dialog).findByRole("textbox");

    expect(dialog.scrollWidth).toBeLessThanOrEqual(dialog.clientWidth);
  },
};

const タイムラインのPD = (id: string, userName: string, name: string): Pd => ({
  id,
  content: "読み込み済みの投稿",
  createdAt: "2026-06-24T00:00:00.000Z",
  userId: `user_${userName}`,
  likeCount: 0,
  replyCount: 0,
  likes: [],
  mentions: [],
  isMyPd: false,
  isBookmarked: false,
  imageFileName: null,
  quotedPd: null,
  quoteCount: 0,
  userDetail: {
    id: `user_${userName}`,
    userFullName: name,
    imageUrl: "",
    userName,
    badges: [],
  },
  likeUserNames: [],
  likeUsers: [],
});

function LoadedTimeline({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  useState(() =>
    queryClient.setQueryData(pdListQueryOptions({}).queryKey, {
      pages: [
        {
          items: [
            タイムラインのPD("pd-1", "haruka", "遥 佐藤"),
            タイムラインのPD("pd-2", "ren", "蓮 高橋"),
          ],
          nextCursor: undefined,
        },
      ],
      pageParams: [undefined],
    }),
  );
  return <>{children}</>;
}

export const EscapeClosesOnlyCandidates: Story = {
  name: "Esc は候補だけを閉じる",
  decorators: [
    (Story) => (
      <LoadedTimeline>
        <Story />
      </LoadedTimeline>
    ),
  ],
  render: () => <ComposerHarness />,
  play: async () => {
    const body = within(document.body);
    const textarea = await within(getDialog()).findByRole("textbox");
    await userEvent.type(textarea, "@");
    await body.findByRole("option", { name: /遥 佐藤/ });

    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(body.queryByRole("listbox")).not.toBeInTheDocument(),
    );
    expect(getDialog()).toBeInTheDocument();
    expect(textarea).toHaveFocus();

    await userEvent.keyboard("{Escape}");
    await waitFor(() =>
      expect(body.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  },
};

export const MentionsTimelineAuthor: Story = {
  name: "タイムラインの投稿者をクリックでメンションできる",
  decorators: [
    (Story) => (
      <LoadedTimeline>
        <Story />
      </LoadedTimeline>
    ),
  ],
  render: () => <ComposerHarness />,
  play: async () => {
    const textarea = await within(getDialog()).findByRole("textbox");
    await userEvent.type(textarea, "@");

    await userEvent.click(
      await within(document.body).findByRole("option", { name: /蓮 高橋/ }),
    );

    expect(textarea).toHaveValue("@ren ");
    expect(textarea).toHaveFocus();
    expect(within(getDialog()).getByText("残り 195 / 200")).toBeInTheDocument();
  },
};
