/** TMDB's two media namespaces. Anime lives under `tv` (or `movie`) on TMDB. */
export type MediaType = 'movie' | 'tv';

/** What the user sees: we split TMDB `tv` into series vs anime. */
export type Kind = 'movie' | 'series' | 'anime';

/** Normalized title used everywhere in the app (API results and DB rows). */
export type Title = {
  id: number;
  mediaType: MediaType;
  kind: Kind;
  title: string;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  year: number | null;
  voteAverage: number;
};

export type TitleDetails = Title & {
  tagline: string | null;
  genres: string[];
  /** Minutes for movies, typical episode length for series. */
  runtime: number | null;
  seasons: number | null;
};

export type SwipeAction = 'watched' | 'watchlist' | 'skip';

export const titleKey = (t: Pick<Title, 'id' | 'mediaType'>) => `${t.mediaType}:${t.id}`;
