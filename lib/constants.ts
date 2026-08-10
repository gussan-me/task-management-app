/** App title — displayed in the nav header and browser tab */
export const APP_TITLE = "タスク管理"

/** Path to the logo in /public (used in the header and as favicon) */
export const LOGO_SRC = "/icon.svg"

/**
 * Fully-qualified Snowflake database.schema for all app queries.
 * Override with SNOWFLAKE_DB_SCHEMA in .env.local (gitignored) to point at a real database.
 */
export const DB_SCHEMA = process.env.SNOWFLAKE_DB_SCHEMA ?? "YOUR_DB.YOUR_SCHEMA"
