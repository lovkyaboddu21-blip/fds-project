export type MovieLanguage = 'Telugu' | 'Tamil' | 'Malayalam' | 'Hindi' | 'English';

export interface CastMember {
  name: string;
  character?: string;
  avatar?: string;
}

export interface Movie {
  id: string;
  title: string;
  year: number;
  language: MovieLanguage;
  runtime: string;
  director: string;
  cast?: CastMember[];
  genres: string[];
  themes: string[];
  mood: string[];
  overview: string;
  poster: string;
  backdrop: string;
  featured?: boolean;
  colorAccent?: string;
  marqueeGlow?: string;
  rating?: number;
  voteCount?: string;
  tmdbId?: number;
  likesCount?: number;
  mehCount?: number;
  dislikeCount?: number;
  tasteExplanation?: string;
  trailerUrl?: string;
  trailerYoutubeId?: string;
}

export interface RecommendationMatch extends Movie {
  matchScore: number;
  matchPercentage?: number;
  sharedGenres: string[];
  sharedThemes: string[];
  sharedMoods: string[];
  matchExplanation: string;
}

export interface ActiveFilter {
  type: 'genre' | 'language' | 'mood' | 'rating' | 'search';
  value: string;
  label: string;
}
