# タスク管理アプリ

カンバンボード・ガントチャート・カレンダーでタスクを管理する業務アプリ。
Next.js（App Router）+ Snowflakeで構築。

> このテンプレート自体の一般的なビルド手順（`querySnowflake`の使い方、secrets、デプロイ等）は
> [`docs/BUILD_GUIDE.md`](docs/BUILD_GUIDE.md) を参照してください。このREADMEはこのアプリ
> 固有の機能・DB設計・使い方をまとめたものです。

## 主な機能

- **3つのビュー** — カンバンボード（`/`）、ガントチャート（`/gantt`）、カレンダー（`/calendar`）。
  いずれも同じタスクデータを表示し、担当者・エピック・タグ・検索語での絞り込みを共有する
  （絞り込み状態はURLクエリパラメータ`?q=&assignee=&epic=&tag=`に同期され、リロード・共有が可能）
- **カスタムステータス列** — カンバンの列（ステータス）は自由に追加・編集・並び替え可能。
  列ごとにWIP制限（同時進行数の上限）を設定できる
- **サブタスク** — 親タスクに紐づく子タスク。親タスクと同じくカンバン/ガントに通常のタスクとして
  表示され、独立タスク化（`promoteSubtask`）もできる（1階層のみ、孫タスクは作成不可）
- **エピック / タグ** — タスクの分類軸。エピックは単一選択、タグは複数付与可能
- **依存関係・マイルストーン** — タスク間の依存（1件のみ）とマイルストーン表示
- **コメント** — Markdown対応。投稿者本人のみ編集・削除可能
- **チェックリスト** — サブタスクとは別の、テキスト＋チェックのみの軽量ToDo
- **時間トラッキング** — 日付・時間・メモの手入力（タイマーUIは無し）
- **タスクの概要（description）** — 自由記述のテキストエリア
- **タスク複製** — タイトル・ステータス・担当者・エピック・優先度・タグをコピーした
  「（コピー）〇〇」という新規タスクを作成
- **削除は即時完全削除** — タスク・ユーザー・エピック・ステータス・タグの削除はいずれも
  即時完全削除で、ゴミ箱・復元機能は無い（元に戻せない）
- **ユーザー管理** — 担当者候補となるユーザー（ロースター）の追加・表示名編集・
  メールアドレス編集・削除。詳細は下記「ユーザー管理の設計」を参照

## 技術スタック

- Next.js 16（App Router） / React 19 / TypeScript
- Tailwind CSS v4 + shadcn/ui
- Snowflake（`lib/snowflake.ts`の`querySnowflake`経由でアクセス）
- vitest（`lib/*.test.ts`）/ playwright-cli（手動E2E検証）

## セットアップ（新しいPC・新しいメンバーで初回のみ）

このリポジトリには実際のSnowflake接続情報を含まない（`.gitignore`対象のローカル専用ファイルに
分離している）ため、clone後に以下を用意する:

1. `~/.snowflake/connections.toml`にこのプロジェクト用のプロファイルを用意する
   （account/user/秘密鍵パス/role/warehouse/database/schemaを設定。プロファイル名は自由に決めてよい。
   書式は
   [Snowflake公式ドキュメント](https://docs.snowflake.com/en/developer-guide/snowflake-cli/connecting/configure-connections)参照）
2. `cp .env.local.example .env.local` してから、`SNOWFLAKE_DB_SCHEMA`を実際の
   `<データベース名>.<スキーマ名>`に書き換える（既定のプレースホルダー値のままだと
   実DBに接続できない）
3. デプロイ（`snow app run`/`snow app deploy`）する場合のみ:
   `cp snowflake.yml.example snowflake.yml` してから、`YOUR_EMAIL@YOUR_COMPANY.COM`と
   `YOUR_WAREHOUSE`を自分の値に書き換える
4. Claude Codeでこのプロジェクトを扱う場合:
   `cp ../.claude/CLAUDE.local.md.example ../.claude/CLAUDE.local.md` してから中身を実値で埋める
   （ガードレールの詳細は[`CLAUDE.md`](../CLAUDE.md)参照）

## ローカル開発

```bash
npm install
npm run dev
```

`http://localhost:3000`（使用中なら次のポート）で起動する。

**このプロジェクトのSnowflake接続は、セットアップ手順1で用意した専用プロファイル限定です。**
他プロジェクトの接続名がシェル環境に残っていると誤接続することがあるため、devサーバー起動時は
明示的に指定すること。実際のプロファイル名は`.claude/CLAUDE.local.md`（Claude Codeを使わない場合は
自分の控えを別途）を参照。詳細は [`CLAUDE.md`](../CLAUDE.md) を参照:

```bash
SNOWFLAKE_CONNECTION_NAME=<自分のプロファイル名> npm run dev
```

## DB設計

対象データベース: `YOUR_DB.YOUR_SCHEMA`（既定値は`lib/constants.ts`参照。`SNOWFLAKE_DB_SCHEMA`で上書き可能）

| テーブル / ビュー | 役割 |
|---|---|
| `tasks` | カンバン/サブタスク/ガント共通のタスク本体。`parent_task_id`で1階層のサブタスク、`depends_on_task_id`で依存関係、`status`は`task_statuses.status_id`を参照（FK制約はアプリ層で担保） |
| `task_statuses` | カンバンの列（ステータス）マスタ。ラベル・色・完了フラグ・WIP制限・並び順 |
| `task_progress` | サブタスクの進捗率をロールアップするビュー（`tasks`から動的に計算、実テーブルではない） |
| `task_users` | 担当者候補のロースター。`user_id`が不変の実質的な主キー（DB上のPRIMARY KEY制約自体は`email`列にある）、`email`は編集可能な属性、`login_name`はSnowflakeログインとの相関用の内部キー（絶対に変更しない） — 詳細は次項 |
| `epics` | タスクの分類（単一選択） |
| `tags` / `task_tags` | タグとタスクの多対多関連 |
| `task_comments` | タスクへのコメント（Markdown本文） |
| `task_checklist_items` | タスクのチェックリスト項目 |
| `time_entries` | タスクの工数記録（日付・時間・メモ） |
| `saved_views` | ~~保存済みフィルタビュー~~ — アプリからは削除済みの旧機能。テーブル自体はDBに残置 |

全テーブルを一から作成でき、App Runtimeデプロイ時に必要な権限設定（caller's rights用GRANT）も
含んだ統合スキーマは [`docs/schema.sql`](docs/schema.sql)を参照
（過去の段階的なALTER差分・旧`docs/migrations/`はこのファイルに集約済みのため削除済み）。

### ユーザー管理の設計（`task_users`）

`task_users.email`は当初、Snowflakeの`CURRENT_USER()`（ログインアカウント）と同一視される
主キーだったが、「メールアドレスを後から編集したい」という要望に対応するため、識別子の役割を
分離した:

- `user_id` — 不変のランダムID。他テーブル（`tasks.owner_user_id`・`task_comments.author_user_id`・
  `time_entries.user_id`）から参照される、実質的な主キー
- `login_name` — その行が作られた時点の`CURRENT_USER()`を固定で保持する内部専用キー。
  `/api/me`が毎回実行する「アプリを開いたユーザーをロースターに自動登録するMERGE」は
  この列だけを照合に使う。**絶対に更新しない**（更新するとMERGEが自分の行を見失い、
  再訪問のたびに重複行を作ってしまう）
- `email` — 人間向けの、自由に編集できる連絡先。表示・重複チェックのみに使う

## API概要

`app/api/`配下。主なリソース: `tasks`（サブタスク・複製・並び替え含む）、`gantt`、`users`、
`epics`、`tags`、`statuses`、`me`（現在のユーザー）。各ルートは
`lib/*.ts`の対応する関数（`lib/tasks.ts`・`lib/task-users.ts`等）を呼び出す薄いハンドラ。
削除は全リソースとも即時完全削除（ソフトデリート/ゴミ箱機能は廃止済み）。

## デプロイ（Snowflake App Runtime）

`snowflake.yml`は開発者ごとの個人ワークスペース識別子（`USER$<自分のメールアドレス>`）を含むため
gitignore対象。初回`snow app run`/`snow app deploy`の前に[`snowflake.yml.example`](snowflake.yml.example)を
`snowflake.yml`にコピーし、`YOUR_EMAIL@YOUR_COMPANY.COM`と`YOUR_WAREHOUSE`を自分の値に置き換えること。

`snow app deploy`でデプロイ自体は完了しても、caller's rights（`querySnowflake(sql, { callersRights:
true })`）で実行される全APIが権限エラーで失敗する場合、デプロイ先スキーマに対する`CALLER`系権限が
アプリの実行ロールに付与されていないことが原因。通常のOWNERSHIP/USAGE/SELECTとは別に、以下のGRANTが
必要（[`docs/schema.sql`](docs/schema.sql)末尾参照）:

```sql
GRANT CALLER USAGE ON SCHEMA YOUR_DB.YOUR_SCHEMA TO ROLE SYSADMIN;
GRANT ALL INHERITED CALLER PRIVILEGES ON ALL TABLES IN SCHEMA YOUR_DB.YOUR_SCHEMA TO ROLE SYSADMIN;
GRANT INHERITED CALLER SELECT ON ALL VIEWS IN SCHEMA YOUR_DB.YOUR_SCHEMA TO ROLE SYSADMIN;
```

`ON FUTURE TABLES`/`ON FUTURE VIEWS`はこの権限タイプで構文エラーになり使えないため、新しい
テーブル/ビューを追加した際は`ON ALL TABLES`/`ON ALL VIEWS`のGRANTを再実行する必要がある。

デプロイ状態の確認・取り消しには`snow app events`（コンテナログ確認）・`snow app teardown`
（デプロイしたアプリと関連オブジェクトの削除）を使う。

## テスト

```bash
npm test
```

`lib/*.test.ts`のうちSnowflakeにアクセスするファイル（`tasks`・`task-users`・`epics`・`tags`・
`task-statuses`・`task-comments`・`checklist`・`time-entries`）は`vi.mock("@/lib/snowflake")`で
SQL文字列・bindパラメータを検証する（実DBには接続しない）。`priority`・`status-colors`・
`url-params`・`utils`はDBにアクセスしない純粋関数のテストで、モックを使わない通常のユニットテスト。
# task-management-app
