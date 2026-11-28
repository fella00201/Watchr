import type { SQLiteDatabase } from 'expo-sqlite';

import type { Kind, MediaType, SwipeAction, Title } from '@/types/media';

type TitleRow = {
  tmdb_id: number;
  media_type: MediaType;
  kind: Kind;
  title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  year: number | null;
  vote_average: number;
};

export type WatchedEntry = Title & { watchedAt: number; rating: number | null };
export type WatchlistEntry = Title & { addedAt: number };
export type TitleStatus = { watched: boolean; watchlist: boolean; skipped: boolean };

const fromRow = (r: TitleRow): Title => ({
  id: r.tmdb_id,
  mediaType: r.media_type,
  kind: r.kind,
  title: r.title,
  overview: r.overview,
  posterPath: r.poster_path,
  backdropPath: r.backdrop_path,
  year: r.year,
  voteAverage: r.vote_average,
});

export async function upsertTitle(db: SQLiteDatabase, t: Title) {
  await db.runAsync(
    `INSERT INTO titles (tmdb_id, media_type, kind, title, overview, poster_path, backdrop_path, year, vote_average, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT (tmdb_id, media_type) DO UPDATE SET
       kind = excluded.kind, title = excluded.title, overview = excluded.overview,
       poster_path = excluded.poster_path, backdrop_path = excluded.backdrop_path,
       year = excluded.year, vote_average = excluded.vote_average, updated_at = excluded.updated_at`,
    [t.id, t.mediaType, t.kind, t.title, t.overview, t.posterPath, t.backdropPath, t.year, t.voteAverage, Date.now()],
  );
}

/**
 * Records a swipe. Watched removes the title from the watchlist; skip only
 * stores the id (no need to cache metadata for things the user doesn't want).
 */
export async function applyAction(db: SQLiteDatabase, t: Title, action: SwipeAction) {
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    if (action === 'skip') {
      await db.runAsync(
        'INSERT OR REPLACE INTO skipped (tmdb_id, media_type, skipped_at) VALUES (?, ?, ?)',
        [t.id, t.mediaType, now],
      );
      return;
    }
    await upsertTitle(db, t);
    if (action === 'watched') {
      await db.runAsync(
        `INSERT INTO watched (tmdb_id, media_type, watched_at) VALUES (?, ?, ?)
         ON CONFLICT (tmdb_id, media_type) DO UPDATE SET watched_at = excluded.watched_at`,
        [t.id, t.mediaType, now],
      );
      await db.runAsync('DELETE FROM watchlist WHERE tmdb_id = ? AND media_type = ?', [t.id, t.mediaType]);
    } else {
      await db.runAsync(
        'INSERT OR IGNORE INTO watchlist (tmdb_id, media_type, added_at) VALUES (?, ?, ?)',
        [t.id, t.mediaType, now],
      );
    }
    await db.runAsync('DELETE FROM skipped WHERE tmdb_id = ? AND media_type = ?', [t.id, t.mediaType]);
  });
}

export async function removeFrom(
  db: SQLiteDatabase,
  list: 'watched' | 'watchlist',
  t: Pick<Title, 'id' | 'mediaType'>,
) {
  await db.runAsync(`DELETE FROM ${list} WHERE tmdb_id = ? AND media_type = ?`, [t.id, t.mediaType]);
}

export async function listWatched(db: SQLiteDatabase, limit = 500): Promise<WatchedEntry[]> {
  const rows = await db.getAllAsync<TitleRow & { watched_at: number; rating: number | null }>(
    `SELECT t.*, w.watched_at, w.rating FROM watched w
     JOIN titles t USING (tmdb_id, media_type)
     ORDER BY w.watched_at DESC LIMIT ?`,
    [limit],
  );
  return rows.map((r) => ({ ...fromRow(r), watchedAt: r.watched_at, rating: r.rating }));
}

export async function listWatchlist(db: SQLiteDatabase): Promise<WatchlistEntry[]> {
  const rows = await db.getAllAsync<TitleRow & { added_at: number }>(
    `SELECT t.*, l.added_at FROM watchlist l
     JOIN titles t USING (tmdb_id, media_type)
     ORDER BY l.added_at DESC`,
  );
  return rows.map((r) => ({ ...fromRow(r), addedAt: r.added_at }));
}

/** Every title the user has already acted on, as `mediaType:id` keys. */
export async function listSeenKeys(db: SQLiteDatabase): Promise<Set<string>> {
  const rows = await db.getAllAsync<{ k: string }>(
    `SELECT media_type || ':' || tmdb_id AS k FROM watched
     UNION SELECT media_type || ':' || tmdb_id FROM watchlist
     UNION SELECT media_type || ':' || tmdb_id FROM skipped`,
  );
  return new Set(rows.map((r) => r.k));
}

export async function getStatus(db: SQLiteDatabase, mediaType: MediaType, id: number): Promise<TitleStatus> {
  const row = await db.getFirstAsync<{ watched: number; watchlist: number; skipped: number }>(
    `SELECT
       EXISTS (SELECT 1 FROM watched   WHERE tmdb_id = $id AND media_type = $type) AS watched,
       EXISTS (SELECT 1 FROM watchlist WHERE tmdb_id = $id AND media_type = $type) AS watchlist,
       EXISTS (SELECT 1 FROM skipped   WHERE tmdb_id = $id AND media_type = $type) AS skipped`,
    { $id: id, $type: mediaType },
  );
  return { watched: !!row?.watched, watchlist: !!row?.watchlist, skipped: !!row?.skipped };
}
