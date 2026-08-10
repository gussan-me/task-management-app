-- タスク管理アプリ 統合スキーマ
--
-- このファイルは現在のDB（YOUR_DB.YOUR_SCHEMA）を一発で再現するための
-- 統合スキーマであり、Snowflakeの GET_DDL() で実テーブルから直接取得した定義を元にしている。
-- 過去の段階的なALTER差分はこのファイルに集約済みのため削除済み。
--
-- 実行方法: 実行前に YOUR_DB / YOUR_SCHEMA を実際のデータベース名・スキーマ名に置換すること
-- （例: sed -i '' 's/YOUR_DB/実際のDB名/g; s/YOUR_SCHEMA/実際のスキーマ名/g' docs/schema.sql）。
-- その後 snowsql（CLAUDE.mdに記載のプロファイル限定）で実行する。
-- USE ROLE SYSADMIN; USE DATABASE YOUR_DB; USE SCHEMA YOUR_SCHEMA; を先に実行すること。
--
-- 注意: Snowflakeの PRIMARY KEY は参照整合性を強制しない（メタデータとしてのみ保持される）。
-- 1階層のみのサブタスク、依存は1行のみ、といった制約はアプリケーション層（lib/*.ts）で担保する。

-- tasks: カンバン/サブタスク/ガント共通のタスクテーブル。1階層の親子構造。
-- parent_task_id / depends_on_task_id は tasks 自身への自己参照（FK制約なし）。
-- status は task_statuses.status_id を参照する（FK制約なし）。
CREATE TABLE IF NOT EXISTS tasks (
  task_id             NUMBER(38,0) NOT NULL AUTOINCREMENT START 1 INCREMENT 1 NOORDER,
  parent_task_id      NUMBER(38,0),
  title               VARCHAR(200) NOT NULL,
  assignee            VARCHAR(100),
  status              VARCHAR(20) NOT NULL DEFAULT 'todo',
  start_date          DATE,
  end_date            DATE,
  sort_order          NUMBER(38,0) DEFAULT 0,
  is_milestone        BOOLEAN DEFAULT FALSE,
  depends_on_task_id  NUMBER(38,0),
  owner_email         VARCHAR(200),
  epic_id             VARCHAR,
  deleted_at          TIMESTAMP_NTZ,
  priority            VARCHAR,
  description         VARCHAR,
  owner_user_id       VARCHAR,
  CONSTRAINT pk_tasks PRIMARY KEY (task_id)
)
COMMENT = 'カンバン/サブタスク/ガント共通のタスクテーブル。1階層の親子構造。';

-- task_statuses: カンバンの列（ステータス）マスタ
CREATE TABLE IF NOT EXISTS task_statuses (
  status_id   VARCHAR NOT NULL,
  label       VARCHAR NOT NULL,
  color       VARCHAR NOT NULL,
  is_done     BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order  NUMBER(38,0) NOT NULL,
  deleted_at  TIMESTAMP_NTZ,
  wip_limit   NUMBER(38,0),
  PRIMARY KEY (status_id)
)
COMMENT = 'カンバンのカスタムステータス（列）定義。tasks.statusはこのテーブルのstatus_idを参照する（FK制約は強制されないためアプリ層で担保）。';

-- task_progress: サブタスクの進捗ロールアップビュー（実テーブルではない）
CREATE OR REPLACE VIEW task_progress AS
SELECT parent.task_id, parent.title,
  COUNT(child.task_id) AS subtask_total,
  COUNT_IF(cs.is_done) AS subtask_done,
  DIV0(COUNT_IF(cs.is_done), COUNT(child.task_id)) AS progress_rate
FROM tasks parent
LEFT JOIN tasks child ON child.parent_task_id = parent.task_id AND child.deleted_at IS NULL
LEFT JOIN task_statuses cs ON cs.status_id = child.status
WHERE parent.parent_task_id IS NULL AND parent.deleted_at IS NULL
GROUP BY parent.task_id, parent.title;

-- task_users: 担当者候補のロースター。
-- user_id が不変の主キー相当、email は自由に編集できる連絡先、login_name はSnowflakeの
-- CURRENT_USER()との相関専用の内部キー（作成時の値を絶対に更新しない）。詳細はREADME.md参照。
CREATE TABLE IF NOT EXISTS task_users (
  email         VARCHAR NOT NULL,
  display_name  VARCHAR,
  last_seen_at  TIMESTAMP_NTZ,
  deleted_at    TIMESTAMP_NTZ,
  user_id       VARCHAR NOT NULL,
  login_name    VARCHAR NOT NULL,
  PRIMARY KEY (email)
)
COMMENT = 'このアプリを開いたことのあるSnowflakeユーザーの一覧。担当者ドロップダウンの選択肢に使う。/api/meアクセス時にMERGEで更新。';

-- epics: タスクの分類（単一選択）
CREATE TABLE IF NOT EXISTS epics (
  epic_id     VARCHAR NOT NULL,
  label       VARCHAR NOT NULL,
  color       VARCHAR NOT NULL,
  deleted_at  TIMESTAMP_NTZ,
  PRIMARY KEY (epic_id)
);

-- tags / task_tags: タグとタスクの多対多関連
CREATE TABLE IF NOT EXISTS tags (
  tag_id      VARCHAR NOT NULL,
  label       VARCHAR NOT NULL,
  color       VARCHAR NOT NULL,
  deleted_at  TIMESTAMP_NTZ,
  PRIMARY KEY (tag_id)
);

CREATE TABLE IF NOT EXISTS task_tags (
  task_id  NUMBER(38,0) NOT NULL,
  tag_id   VARCHAR NOT NULL,
  PRIMARY KEY (task_id, tag_id)
);

-- task_comments: タスクへのコメント（Markdown本文）。
-- author_user_id が空の行は author_email で表示名を解決する（旧仕様の後方互換フォールバック）。
CREATE TABLE IF NOT EXISTS task_comments (
  comment_id       VARCHAR NOT NULL,
  task_id          NUMBER(38,0) NOT NULL,
  author_email     VARCHAR NOT NULL,
  body             VARCHAR NOT NULL,
  created_at       TIMESTAMP_NTZ NOT NULL DEFAULT CURRENT_TIMESTAMP(),
  author_user_id   VARCHAR,
  PRIMARY KEY (comment_id)
);

-- task_checklist_items: サブタスクとは別の、テキスト＋チェックのみの軽量ToDo
CREATE TABLE IF NOT EXISTS task_checklist_items (
  item_id     VARCHAR(50) NOT NULL,
  task_id     NUMBER(38,0) NOT NULL,
  text        VARCHAR(500) NOT NULL,
  is_checked  BOOLEAN DEFAULT FALSE,
  sort_order  NUMBER(38,0) NOT NULL,
  PRIMARY KEY (item_id)
);

-- time_entries: タスクの工数記録（日付＋時間＋メモの手入力、タイマーUIは無し）
CREATE TABLE IF NOT EXISTS time_entries (
  entry_id     VARCHAR(50) NOT NULL,
  task_id      NUMBER(38,0) NOT NULL,
  user_email   VARCHAR(200) NOT NULL,
  entry_date   DATE NOT NULL,
  hours        FLOAT NOT NULL,
  note         VARCHAR(500),
  created_at   TIMESTAMP_NTZ DEFAULT CURRENT_TIMESTAMP(),
  user_id      VARCHAR,
  PRIMARY KEY (entry_id)
);

-- 以下は過去に実装したが、現在アプリからは参照されていない（機能自体を削除済み）:
--   saved_views（保存済みフィルタビュー） — テーブル自体はDBに残置されているが、
--   アプリコードからのCREATE/参照は無いため、このスキーマには含めない。

-- ============================================================================
-- App Runtimeデプロイ後の権限設定（caller's rights）
-- ============================================================================
-- Snowflake App Runtimeへのデプロイ後、caller's rights（querySnowflakeの{ callersRights: true }）で
-- 実行される全APIが "does not exist or not authorized" エラーで失敗する場合に必要なGRANT。
--
-- 背景: snow app deploy でアプリ自体のデプロイは完了しても、アプリの実行ロール（このプロジェクトでは
-- SYSADMIN、snowflake.ymlのowner）は、caller's rightsで他人のスキーマ/テーブル/ビューにアクセスする
-- ための特別な「CALLER」系権限を、通常のOWNERSHIP/USAGE/SELECTとは別に明示的に付与される必要がある。
-- これはSPCSのcaller's rights特有の権限モデルで、以下の順でエラーメッセージが見つかった箇所を
-- 都度対処して判明した正しい構文（Snowflakeのエラーメッセージ自体が正しい構文を教えてくれる）:
--   1. スキーマ単位: GRANT CALLER USAGE ON SCHEMA ...
--   2. テーブル単位（複数形・ALL PRIVILEGES）: GRANT ALL INHERITED CALLER PRIVILEGES ON ALL TABLES ...
--      （"GRANT INHERITED CALLER ALL PRIVILEGES ..." のような他の語順は構文エラーになる）
--   3. ビュー単位（単一の権限名）: GRANT INHERITED CALLER SELECT ON ALL VIEWS ...
--      （"GRANT SELECT INHERITED CALLER ..." は構文エラーになる。ALL PRIVILEGESの場合と語順が違う）
--
-- 既知の制約: `ON FUTURE TABLES` / `ON FUTURE VIEWS` はこの権限タイプでは構文エラーになり使えない
-- （Snowflakeが返す "unexpected 'FUTURE'" エラーで判明）。そのため、今後新しいテーブル/ビューを
-- 追加した場合は、以下の GRANT ... ON ALL TABLES/VIEWS を再実行して権限を付け直す必要がある。

GRANT CALLER USAGE ON DATABASE YOUR_DB TO ROLE SYSADMIN;
GRANT CALLER USAGE ON SCHEMA YOUR_DB.YOUR_SCHEMA TO ROLE SYSADMIN;
GRANT ALL INHERITED CALLER PRIVILEGES ON ALL TABLES IN SCHEMA YOUR_DB.YOUR_SCHEMA TO ROLE SYSADMIN;
GRANT INHERITED CALLER SELECT ON ALL VIEWS IN SCHEMA YOUR_DB.YOUR_SCHEMA TO ROLE SYSADMIN;
