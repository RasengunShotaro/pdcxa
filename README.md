# PDCXA

PDCXA は、PD に関する投稿とフィードバックを共有するプラットフォームです。

## 開発環境のセットアップ

Bun のバージョン管理は [mise](https://mise.jdx.dev/) の利用を推奨([mise.toml](./mise.toml) にピン留め済み)

### 1. リポジトリのクローン

```bash
git clone https://github.com/RasengunShotaro/pdcxa.git
cd pdcxa
```

### 2. 依存関係のインストール

```bash
bun install
```

### 3. 環境変数の設定

`apps/backend/.env` に、以下の環境変数を設定してください。どれかが無いと、API は足りない名前をログに残して 500 を返します。

```env
# データベース
DATABASE_URL=your_neon_database_url

# 画面の URL（ログインの cookie、パスキー、メールのリンクに使う）
APP_URL=http://localhost:3000

# ログインの署名に使う 32 文字以上の乱数（openssl rand -base64 32 で作る）
BETTER_AUTH_SECRET=your_random_secret

# メールの送信（Resend）
RESEND_API_KEY=your_resend_api_key

# ログインできない方からの問い合わせの通知先
SUPPORT_NOTIFY_ADDRESS=your_notify_address
```

dev と本番の `APP_URL` は `apps/backend/wrangler.jsonc` の `vars` にあります。残りは Worker の secret に登録します（`bunx wrangler secret put <名前>`、dev は `--env dev` を付ける）。

### 4. データベースのマイグレーション

```bash
cd apps/backend
bun db:push
```

### 5. 開発サーバーの起動

```bash
bun dev
```

開発サーバーは http://localhost:3000 で起動します。
