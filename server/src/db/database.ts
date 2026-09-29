import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Database file path
const DB_PATH = path.resolve(__dirname, '../../hostel_parcels.db');
const SCHEMA_PATH = path.resolve(__dirname, 'schema.sql');

export const db = new DatabaseSync(DB_PATH);

// Enable WAL mode and foreign keys for high performance and integrity
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

// Initialize tables
export function initializeDatabase() {
  if (fs.existsSync(SCHEMA_PATH)) {
    const schemaSql = fs.readFileSync(SCHEMA_PATH, 'utf-8');
    db.exec(schemaSql);
  }
}

// Database helper utilities
export const dbHelper = {
  all<T = any>(query: string, params: (string | number | boolean | null)[] = []): T[] {
    const stmt = db.prepare(query);
    return stmt.all(...params) as T[];
  },

  get<T = any>(query: string, params: (string | number | boolean | null)[] = []): T | undefined {
    const stmt = db.prepare(query);
    return stmt.get(...params) as T | undefined;
  },

  run(query: string, params: (string | number | boolean | null)[] = []) {
    const stmt = db.prepare(query);
    return stmt.run(...params);
  },

  transaction<T>(fn: () => T): T {
    db.exec('BEGIN TRANSACTION;');
    try {
      const result = fn();
      db.exec('COMMIT;');
      return result;
    } catch (error) {
      db.exec('ROLLBACK;');
      throw error;
    }
  }
};

// Run initialization on import
initializeDatabase();
