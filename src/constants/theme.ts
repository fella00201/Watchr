/**
 * Watchr is dark-only for now. All colors live here so screens never hard-code hex values.
 */
export const Colors = {
  background: '#0B0B10',
  surface: '#16161D',
  surfaceRaised: '#20202A',
  border: '#2A2A36',
  text: '#F4F4F6',
  textSecondary: '#A0A0AE',
  textMuted: '#6B6B78',
  accent: '#7C5CFF',
  watched: '#2FD27A',
  watchlist: '#3BA9FF',
  skip: '#FF5C6C',
} as const;

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 20,
} as const;
