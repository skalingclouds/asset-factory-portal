import "dotenv/config";
import Database from "better-sqlite3";
import postgres from "postgres";

const sqlitePath = process.env.SQLITE_PATH || "data.db";
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required.");
}

const tables = [
  { name: "niches", conflict: "id" },
  { name: "ideas", conflict: "id" },
  { name: "runs", conflict: "id" },
  { name: "artifacts", conflict: "id" },
  { name: "reviews", conflict: "id" },
  { name: "agent_memories", conflict: "id" },
  { name: "skill_documents", conflict: "id" },
  { name: "deployments", conflict: "id" },
  { name: "leads", conflict: "id" },
  { name: "events", conflict: "id" },
  { name: "feedback", conflict: "id" },
] as const;

function quoteIdent(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

async function upsertRows(sql: postgres.Sql, table: string, conflict: string, rows: Record<string, unknown>[]) {
  if (rows.length === 0) return 0;
  for (const row of rows) {
    const columns = Object.keys(row);
    const placeholders = columns.map((_, index) => `$${index + 1}`).join(", ");
    const quotedColumns = columns.map(quoteIdent);
    const updates = columns
      .filter((column) => column !== conflict)
      .map((column) => `${quoteIdent(column)} = EXCLUDED.${quoteIdent(column)}`)
      .join(", ");
    const statement = `
      INSERT INTO ${quoteIdent(table)} (${quotedColumns.join(", ")})
      VALUES (${placeholders})
      ON CONFLICT (${quoteIdent(conflict)})
      DO UPDATE SET ${updates || `${quoteIdent(conflict)} = EXCLUDED.${quoteIdent(conflict)}`}
    `;
    await sql.unsafe(statement, columns.map((column) => row[column]) as any[]);
  }
  return rows.length;
}

async function resetSequence(sql: postgres.Sql, table: string) {
  const tableLiteral = table.replace(/'/g, "''");
  await sql.unsafe(`
    SELECT setval(
      pg_get_serial_sequence('${tableLiteral}', 'id'),
      GREATEST(COALESCE((SELECT MAX(id) FROM ${quoteIdent(table)}), 0), 1),
      true
    )
  `);
}

async function main() {
  const sqlite = new Database(sqlitePath, { readonly: true });
  const sql = postgres(databaseUrl, { max: 1, prepare: false });

  try {
    for (const table of tables) {
      const exists = sqlite
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
        .get(table.name);
      if (!exists) {
        console.log(`${table.name}: skipped, not present in SQLite`);
        continue;
      }

      const rows = sqlite.prepare(`SELECT * FROM ${quoteIdent(table.name)}`).all() as Record<string, unknown>[];
      const migrated = await upsertRows(sql, table.name, table.conflict, rows);
      await resetSequence(sql, table.name);
      console.log(`${table.name}: migrated ${migrated}`);
    }
  } finally {
    sqlite.close();
    await sql.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
