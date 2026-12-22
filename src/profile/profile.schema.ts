import { sqliteTable } from "drizzle-orm/sqlite-core";
import * as t from "drizzle-orm/sqlite-core";

import { snowflake } from "#common/database/schema.helpers.js";

export const profiles = sqliteTable("profile", {
  userId: snowflake().primaryKey(),
  gameUid: t.text().notNull(),
  name: t.text().notNull(),
});
