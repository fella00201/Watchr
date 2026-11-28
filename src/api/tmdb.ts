import type { Kind, MediaType, Title, TitleDetails } from '@/types/media';

const API = 'https://api.themoviedb.org/3';
const IMAGE = 'https://image.tmdb.org/t/p';
const ANIMATION_GENRE = 16;

// NOTE: EXPO_PUBLIC_* values are inlined into the JS bundle. Fine for local dev;
// put a small proxy in front of TMDB before shipping a public build.
const TOKEN = process.env.EXPO_PUBLIC_TMDB_TOKEN ?? '';

export const hasTmdbToken = TOKEN.length > 0;

export class TmdbError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

type Paged<T> = { page: number; total_pages: number; results: T[] };

type RawResult = {
  id: number;
  media_type?: string;
  title?: string;
  name?: string;
  overview?: string;
  poster_path?: string | null;
  backdrop_path?: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average?: number;
  genre_ids?: number[];
  genres?: { id: number; name: string }[];
  original_language?: string;
};

type RawDetails = RawResult & {
  tagline?: string;
  runtime?: number;
  episode_run_time?: number[];
  number_of_seasons?: number;
};

export type Page = { page: number; totalPages: number; results: Title[] };

async function get<T>(path: string, params: Record<string, string | number> = {}): Promise<T> {
  if (!hasTmdbToken) throw new TmdbError('Missing EXPO_PUBLIC_TMDB_TOKEN');
  const qs = new URLSearchParams({ language: 'en-US', ...params } as Record<string, string>);
  const res = await fetch(`${API}${path}?${qs}`, {
    headers: { Authorization: `Bearer ${TOKEN}`, accept: 'application/json' },
  });
  if (!res.ok) throw new TmdbError(`TMDB ${res.status} on ${path}`, res.status);
  return res.json() as Promise<T>;
}

function kindOf(mediaType: MediaType, r: RawResult): Kind {
  const genreIds = r.genre_ids ?? r.genres?.map((g) => g.id) ?? [];
  const isAnime = genreIds.includes(ANIMATION_GENRE) && r.original_language === 'ja';
  if (isAnime) return 'anime';
  return mediaType === 'movie' ? 'movie' : 'series';
}

function normalize(r: RawResult, mediaType: MediaType): Title {
  const date = r.release_date || r.first_air_date || '';
  return {
    id: r.id,
    mediaType,
    kind: kindOf(mediaType, r),
    title: r.title ?? r.name ?? 'Untitled',
    overview: r.overview ?? '',
    posterPath: r.poster_path ?? null,
    backdropPath: r.backdrop_path ?? null,
    year: date ? Number(date.slice(0, 4)) : null,
    voteAverage: r.vote_average ?? 0,
  };
}

function toPage(data: Paged<RawResult>, mediaType?: MediaType): Page {
  const results = data.results
    .filter((r) => (mediaType ? true : r.media_type === 'movie' || r.media_type === 'tv'))
    .map((r) => normalize(r, mediaType ?? (r.media_type as MediaType)));
  return { page: data.page, totalPages: Math.min(data.total_pages, 500), results };
}

export const imageUrl = (path: string | null, size: 'w342' | 'w500' | 'w780' | 'original' = 'w500') =>
  path ? `${IMAGE}/${size}${path}` : null;

export const tmdb = {
  trendingAll: async (page: number) =>
    toPage(await get<Paged<RawResult>>('/trending/all/week', { page })),

  trending: async (mediaType: MediaType, page: number) =>
    toPage(await get<Paged<RawResult>>(`/trending/${mediaType}/week`, { page }), mediaType),

  /** Japanese animated series, by popularity. */
  anime: async (page: number) =>
    toPage(
      await get<Paged<RawResult>>('/discover/tv', {
        page,
        with_genres: ANIMATION_GENRE,
        with_original_language: 'ja',
        sort_by: 'popularity.desc',
      }),
      'tv',
    ),

  recommendations: async (mediaType: MediaType, id: number, page = 1) =>
    toPage(await get<Paged<RawResult>>(`/${mediaType}/${id}/recommendations`, { page }), mediaType),

  search: async (query: string, page = 1) =>
    toPage(await get<Paged<RawResult>>('/search/multi', { query, page, include_adult: 'false' })),

  details: async (mediaType: MediaType, id: number): Promise<TitleDetails> => {
    const r = await get<RawDetails>(`/${mediaType}/${id}`);
    return {
      ...normalize(r, mediaType),
      tagline: r.tagline || null,
      genres: r.genres?.map((g) => g.name) ?? [],
      runtime: r.runtime ?? r.episode_run_time?.[0] ?? null,
      seasons: r.number_of_seasons ?? null,
    };
  },
};
