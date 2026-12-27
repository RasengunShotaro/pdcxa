import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useState } from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { Button } from "@/components/ui/button";
import { ProfileEditorContent } from "@/feature/profile/components/profile-view";
import type { CurrentUserState } from "@/lib/auth/current-user-state";
import { useUserLoadFailureNotice } from "./use-user-load-failure-notice";

const FAILED: CurrentUserState = { status: "failed", user: null };
const NOTICE = /^アカウントの情報を読み込めませんでした/;
const PROFILE_FAILURE = /^プロフィールを読み込めませんでした/;

interface FailedPageProps {
  retry: () => void;
  isProfileOpenAtFirst: boolean;
}

function FailedPage({ retry, isProfileOpenAtFirst }: FailedPageProps) {
  const [isProfileOpen, setIsProfileOpen] = useState(isProfileOpenAtFirst);
  useUserLoadFailureNotice({ status: FAILED.status, retry });

  return (
    <>
      <Button onClick={() => setIsProfileOpen((current) => !current)}>
        プロフィールの開閉
      </Button>
      {isProfileOpen ? (
        <ProfileEditorContent onRetry={retry} state={FAILED} />
      ) : null}
    </>
  );
}

const meta: Meta<typeof FailedPage> = {
  title: "本人確認/自分の情報の失敗の通知",
  component: FailedPage,
  args: { retry: fn(), isProfileOpenAtFirst: false },
};

export default meta;

type Story = StoryObj<typeof FailedPage>;

const toggleProfile = () =>
  userEvent.click(screen.getByRole("button", { name: "プロフィールの開閉" }));

export const HiddenWhileProfileTells: Story = {
  name: "プロフィールで失敗を伝えている間は通知を消し、閉じるとまた出す",
  play: async () => {
    await screen.findByText(NOTICE);

    await toggleProfile();
    await screen.findByText(PROFILE_FAILURE);
    await waitFor(() =>
      expect(screen.queryByText(NOTICE)).not.toBeInTheDocument(),
    );
    await expect(
      screen.getAllByRole("button", { name: "再試行" }),
    ).toHaveLength(1);

    await toggleProfile();
    await expect(await screen.findByText(NOTICE)).toBeInTheDocument();
  },
};

export const NeverShownWithProfile: Story = {
  name: "失敗したときにプロフィールを開いていれば、通知を出さない",
  args: { isProfileOpenAtFirst: true },
  play: async () => {
    await expect(screen.getByText(PROFILE_FAILURE)).toBeInTheDocument();

    await toggleProfile();
    await screen.findByText(NOTICE);
    await expect(screen.queryAllByText(NOTICE)).toHaveLength(1);
  },
};
