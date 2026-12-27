interface 端末の様子 {
  readonly パスキー対応: boolean;
  readonly 使ったことがある: boolean;
  readonly パスキーに失敗した: boolean;
  readonly メールを選んだ: boolean;
}

export interface ログイン手段 {
  readonly パスキー: boolean;
  readonly メール: boolean;
}

export const ログイン手段を決める = ({
  パスキー対応,
  使ったことがある,
  パスキーに失敗した,
  メールを選んだ,
}: 端末の様子): ログイン手段 => ({
  パスキー: パスキー対応,
  メール:
    !パスキー対応 || !使ったことがある || パスキーに失敗した || メールを選んだ,
});
