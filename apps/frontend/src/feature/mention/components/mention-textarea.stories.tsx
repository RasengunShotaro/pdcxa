import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { delay, HttpResponse, http } from "msw";
import { useState } from "react";
import {
  expect,
  fireEvent,
  fn,
  userEvent,
  waitFor,
  within,
} from "storybook/test";
import type { MentionCandidate } from "../types";
import { MentionTextarea } from "./mention-textarea";

const 候補の人 = (
  userName: string,
  firstName: string,
  lastName: string,
): MentionCandidate => ({
  id: `user_${userName}`,
  userFullName: `${firstName} ${lastName}`,
  userName,
  imageUrl: "",
});

const 手元の人たち = [
  候補の人("haruka", "遥", "佐藤"),
  候補の人("ren", "蓮", "高橋"),
  候補の人("misaki", "美咲", "中村"),
];

const 検索結果の人 = (
  userName: string,
  firstName: string,
  lastName: string,
) => ({
  id: `user_${userName}`,
  firstName,
  lastName,
  imageUrl: "",
  userName,
});

const 田中 = 検索結果の人("tanaka", "太郎", "田中");
const 高田 = 検索結果の人("takada", "健", "高田");

const 検索された = fn();
const 遅い応答を返した = fn();

const 検索の応答 = (people: ReturnType<typeof 検索結果の人>[]) =>
  http.get("*/user/search", ({ request }) => {
    検索された(new URL(request.url).searchParams.get("q"));
    return HttpResponse.json(people);
  });

interface HarnessProps {
  suggestedUsers?: MentionCandidate[];
  side?: "top" | "bottom";
}

function MentionHarness({
  suggestedUsers = 手元の人たち,
  side = "bottom",
}: HarnessProps) {
  const [value, setValue] = useState("");
  return (
    <div className="w-[min(26rem,calc(100vw-2rem))] space-y-4 pb-80">
      <MentionTextarea
        appearance="field"
        aria-label="本文"
        className="min-h-32 resize-none text-base"
        onValueChange={setValue}
        placeholder="いま考えていること"
        side={side}
        suggestedUsers={suggestedUsers}
        value={value}
      />
      <p>欄の外の文章</p>
    </div>
  );
}

const meta: Meta<typeof MentionTextarea> = {
  title: "共通/MentionTextarea",
  component: MentionTextarea,
  parameters: {
    layout: "centered",
    msw: { handlers: [検索の応答([田中, 高田])] },
  },
  render: () => <MentionHarness />,
};

export default meta;

type Story = StoryObj<typeof MentionTextarea>;

const 入力欄 = () =>
  within(document.body).getByRole("textbox", { name: "本文" });
const 候補の一覧 = () => within(document.body).queryByRole("listbox");
const 候補の枠 = (): HTMLElement => {
  const popup = document.body.querySelector<HTMLElement>(
    "[data-slot=popover-content]",
  );
  if (!popup) {
    throw new Error("候補が開いていない");
  }
  return popup;
};
const 出ている人のID = () =>
  within(document.body)
    .getAllByRole("option")
    .map((option) => within(option).getByText(/^@/).textContent);
const 名前が出るのを待つ = (name: RegExp) =>
  within(document.body).findByRole("option", { name });

export const SuggestsWithoutRequest: Story = {
  name: "@ だけで通信せずに候補を出す",
  play: async () => {
    await userEvent.type(入力欄(), "@");

    await 名前が出るのを待つ(/遥 佐藤/);
    expect(within(document.body).getAllByRole("option")).toHaveLength(3);
    expect(within(document.body).getByText("候補 3 人")).toBeInTheDocument();
    expect(検索された).not.toHaveBeenCalled();
  },
};

export const SelectsWithArrowAndEnter: Story = {
  name: "矢印と Enter で選ぶ",
  play: async () => {
    await userEvent.type(入力欄(), "ねえ@");
    await 名前が出るのを待つ(/遥 佐藤/);

    await userEvent.keyboard("{ArrowDown}");
    const active = within(document.body).getByRole("option", {
      selected: true,
    });
    expect(active).toHaveTextContent("蓮 高橋");
    expect(入力欄()).toHaveAttribute("aria-activedescendant", active.id);
    await userEvent.keyboard("{Enter}");

    expect(入力欄()).toHaveValue("ねえ@ren ");
    expect(入力欄()).toHaveFocus();
    expect(候補の一覧()).not.toBeInTheDocument();
  },
};

export const SelectsWithTab: Story = {
  name: "Tab で選ぶ",
  play: async () => {
    await userEvent.type(入力欄(), "@");
    await 名前が出るのを待つ(/遥 佐藤/);

    await userEvent.tab();

    expect(入力欄()).toHaveValue("@haruka ");
    expect(入力欄()).toHaveFocus();
  },
};

export const SelectsWithClick: Story = {
  name: "クリックで選び、そのまま続きを書ける",
  play: async () => {
    await userEvent.type(入力欄(), "@");

    await userEvent.click(await 名前が出るのを待つ(/美咲 中村/));
    expect(入力欄()).toHaveFocus();
    await userEvent.keyboard("さん");

    expect(入力欄()).toHaveValue("@misaki さん");
  },
};

export const SearchResults: Story = {
  name: "文字を打つと検索した人を届いた順に出す",
  play: async () => {
    await userEvent.type(入力欄(), "@ta");

    await 名前が出るのを待つ(/太郎 田中/);
    expect(出ている人のID()).toEqual(["@tanaka", "@takada"]);
    expect(検索された).toHaveBeenLastCalledWith("ta");
  },
};

export const IgnoresEnterWhileComposing: Story = {
  name: "変換中の Enter では選ばない",
  play: async () => {
    await userEvent.type(入力欄(), "@");
    await 名前が出るのを待つ(/遥 佐藤/);

    fireEvent.keyDown(入力欄(), { key: "Enter", isComposing: true });

    expect(入力欄()).toHaveValue("@");
    expect(候補の一覧()).toBeInTheDocument();
  },
};

export const IgnoresLateResponse: Story = {
  name: "遅れて届いた古い結果を出さない",
  parameters: {
    msw: {
      handlers: [
        http.get("*/user/search", async ({ request }) => {
          const q = new URL(request.url).searchParams.get("q");
          検索された(q);
          if (q === "t") {
            await delay(500);
            遅い応答を返した();
            return HttpResponse.json([高田]);
          }
          return HttpResponse.json([田中]);
        }),
      ],
    },
  },
  play: async () => {
    await userEvent.type(入力欄(), "@t");
    await waitFor(() => expect(検索された).toHaveBeenCalledWith("t"));
    await userEvent.keyboard("a");
    await 名前が出るのを待つ(/太郎 田中/);

    await waitFor(() => expect(遅い応答を返した).toHaveBeenCalled());
    await delay(100);

    expect(出ている人のID()).toEqual(["@tanaka"]);
  },
};

export const NoMatch: Story = {
  name: "一致なしを伝え、さらに文字を続けたら閉じる",
  parameters: { msw: { handlers: [検索の応答([])] } },
  play: async () => {
    await userEvent.type(入力欄(), "@xx");
    await waitFor(() =>
      expect(候補の枠()).toHaveTextContent("一致する人がいません"),
    );

    await userEvent.keyboard("y");

    expect(() => 候補の枠()).toThrow("候補が開いていない");
  },
};

export const FastEnterKeepsTypedId: Story = {
  name: "検索を待つ間の Enter で入力と違う人を選ばない",
  parameters: {
    msw: {
      handlers: [
        http.get("*/user/search", async () => {
          await delay("infinite");
          return HttpResponse.json([]);
        }),
      ],
    },
  },
  play: async () => {
    await userEvent.type(入力欄(), "@tanaka{Enter}");

    expect(入力欄()).toHaveValue("@tanaka\n");
  },
};

export const FastEnterSelectsMatching: Story = {
  name: "検索を待つ間の Enter では入力に合う人を選ぶ",
  parameters: FastEnterKeepsTypedId.parameters,
  play: async () => {
    await userEvent.type(入力欄(), "@mi{Enter}");

    expect(入力欄()).toHaveValue("@misaki ");
  },
};

export const FailureAndRetry: Story = {
  name: "失敗して再試行",
  parameters: {
    msw: {
      handlers: [
        http.get(
          "*/user/search",
          () => HttpResponse.json({ message: "失敗" }, { status: 503 }),
          { once: true },
        ),
        検索の応答([田中]),
      ],
    },
  },
  play: async () => {
    await userEvent.type(入力欄(), "@ta");
    const retry = await within(document.body).findByRole("button", {
      name: "再試行",
    });
    expect(候補の枠()).toHaveTextContent("候補を読み込めませんでした");

    await userEvent.click(retry);

    await 名前が出るのを待つ(/太郎 田中/);
    expect(入力欄()).toHaveFocus();
  },
};

export const FailureStays: Story = {
  name: "失敗しても ID を手で打って書き続けられる",
  parameters: {
    msw: {
      handlers: [
        http.get("*/user/search", () =>
          HttpResponse.json({ message: "失敗" }, { status: 503 }),
        ),
      ],
    },
  },
  play: async () => {
    await userEvent.type(入力欄(), "@ta");
    await within(document.body).findByRole("button", { name: "再試行" });

    await userEvent.keyboard("ro と話した");

    expect(入力欄()).toHaveValue("@taro と話した");
  },
};

export const Loading: Story = {
  name: "読み込み中",
  parameters: {
    msw: {
      handlers: [
        http.get("*/user/search", async () => {
          await delay("infinite");
          return HttpResponse.json([]);
        }),
      ],
    },
  },
  play: async () => {
    await userEvent.type(入力欄(), "@ta");

    const loading = await within(document.body).findByRole("status", {
      name: "候補を読み込み中",
    });
    expect(loading.children).toHaveLength(3);
  },
};

export const EnterBreaksLineWithoutCandidates: Story = {
  name: "候補が無いとき Enter は改行になる",
  parameters: { msw: { handlers: [検索の応答([])] } },
  play: async () => {
    await userEvent.type(入力欄(), "@xx");
    await waitFor(() =>
      expect(候補の枠()).toHaveTextContent("一致する人がいません"),
    );

    await userEvent.keyboard("{Enter}");

    expect(入力欄()).toHaveValue("@xx\n");
  },
};

export const HintWithoutSuggestions: Story = {
  name: "出せる人がいなければ「名前か ID を入力」を出す",
  render: () => <MentionHarness suggestedUsers={[]} />,
  play: async () => {
    await userEvent.type(入力欄(), "@");

    await waitFor(() =>
      expect(候補の枠()).toHaveTextContent("名前か ID を入力"),
    );
  },
};

export const ClosesWhenCaretLeaves: Story = {
  name: "カーソルを離すと閉じる",
  play: async () => {
    await userEvent.type(入力欄(), "@");
    await 名前が出るのを待つ(/遥 佐藤/);

    await userEvent.keyboard("{ArrowLeft}");

    await waitFor(() => expect(候補の一覧()).not.toBeInTheDocument());
  },
};

export const ClosesWhenPressingOutside: Story = {
  name: "欄の外を押すと閉じる",
  play: async () => {
    await userEvent.type(入力欄(), "@");
    await 名前が出るのを待つ(/遥 佐藤/);

    await userEvent.click(within(document.body).getByText("欄の外の文章"));

    await waitFor(() => expect(候補の一覧()).not.toBeInTheDocument());
  },
};

export const EscapeKeepsClosedForSameMention: Story = {
  name: "Esc で閉じた後は同じ @ では開き直さない",
  play: async () => {
    await userEvent.type(入力欄(), "@");
    await 名前が出るのを待つ(/遥 佐藤/);

    await userEvent.keyboard("{Escape}");
    await userEvent.keyboard("ta");

    expect(入力欄()).toHaveValue("@ta");
    expect(() => 候補の枠()).toThrow("候補が開いていない");
  },
};

export const StaysDismissedAfterCaretReturns: Story = {
  name: "Esc で閉じた @ にカーソルを戻しても開き直さない",
  play: async () => {
    await userEvent.type(入力欄(), "@");
    await 名前が出るのを待つ(/遥 佐藤/);

    await userEvent.keyboard("{Escape}{ArrowLeft}{ArrowRight}");

    expect(候補の一覧()).not.toBeInTheDocument();
  },
};

export const OpensAgainAfterRetype: Story = {
  name: "Esc で閉じた @ を消して打ち直すと候補を出す",
  play: async () => {
    await userEvent.type(入力欄(), "@");
    await 名前が出るのを待つ(/遥 佐藤/);

    await userEvent.keyboard("{Escape}{Backspace}@");

    await 名前が出るのを待つ(/遥 佐藤/);
    expect(入力欄()).toHaveValue("@");
  },
};
