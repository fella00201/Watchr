import type { SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'watchr.db';

/**
 * Ordered migrations. Each entry moves the DB from version i to i + 1.
 * Append new migrations; never edit a shipped one.
 */
const MIGRATIONS: string[] = [
  `
  CREATE TABLE titles (
    tmdb_id       INTEGER NOT NULL,
    media_type    TEXT    NOT NULL CHECK (media_type IN ('movie', 'tv')),
    kind          TEXT    NOT NULL CHECK (kind IN ('movie', 'series', 'anime')),
    title         TEXT    NOT NULL,
    overview      TEXT    NOT NULL DEFAULT '',
    poster_path   TEXT,
    backdrop_path TEXT,
    year          INTEGER,
    vote_average  REAL    NOT NULL DEFAULT 0,
    updated_at    INTEGER NOT NULL,
    PRIMARY KEY (tmdb_id, media_type)
  );

  CREATE TABLE watched (
    tmdb_id    INTEGER NOT NULL,
    media_type TEXT    NOT NULL,
    watched_at INTEGER NOT NULL,
    rating     INTEGER CHECK (rating BETWEEN 1 AND 10),
    PRIMARY KEY (tmdb_id, media_type),
    FOREIGN KEY (tmdb_id, media_type) REFERENCES titles (tmdb_id, media_type)
  );

  CREATE TABLE watchlist (
    tmdb_id    INTEGER NOT NULL,
    media_type TEXT    NOT NULL,
    added_at   INTEGER NOT NULL,
    PRIMARY KEY (tmdb_id, media_type),
    FOREIGN KEY (tmdb_id, media_type) REFERENCES titles (tmdb_id, media_type)
  );

  -- Swiped left: hidden from the deck and recommendations.
  CREATE TABLE skipped (
    tmdb_id    INTEGER NOT NULL,
    media_type TEXT    NOT NULL,
    skipped_at INTEGER NOT NULL,
    PRIMARY KEY (tmdb_id, media_type)
  );

  CREATE INDEX watched_by_date ON watched (watched_at DESC);
  CREATE INDEX watchlist_by_date ON watchlist (added_at DESC);
  `,
];

export async function migrate(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;

  while (version < MIGRATIONS.length) {
    const sql = MIGRATIONS[version];
    await db.withTransactionAsync(async () => {
      await db.execAsync(sql);
    });
    version += 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
}
