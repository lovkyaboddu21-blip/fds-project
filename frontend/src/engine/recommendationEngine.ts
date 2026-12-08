import type { Movie, MovieLanguage, RecommendationMatch } from '../types';
import { MOVIES } from '../catalog_store/catalog';

/**
 * Returns a new Fisher-Yates shuffled copy of the given list.
 */
export function shuffleItems<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Per-visit catalog order that shuffles only Telugu movies at the front on each
 * visit while preserving the remaining languages afterwards in original order.
 */
export const VISIT_SHUFFLED_MOVIES: Movie[] = [
  ...shuffleItems(MOVIES.filter((movie) => movie.language === 'Telugu')),
  ...MOVIES.filter((movie) => movie.language !== 'Telugu'),
];

/**
 * Finds similar films based on shared narrative themes, genres, and mood.
 * Supports dynamic neural hybrid weighting between content similarity (themes/genres)
 * and collaborative rating balance (alpha).
 * 
 * Generates human-readable "Why this match?" explanations strictly based on shared tags.
 * 
 * @param sourceMovie - The reference film selected by the user
 * @param targetLanguage - Optional language filter (e.g. 'Malayalam', 'All')
 * @param limit - Maximum number of recommendations to return (default 5)
 * @param alpha - Neural hybrid balance factor (0.0 = collaborative/rating bias, 1.0 = pure metadata overlap)
 */
export function findSimilarMovies(
  sourceMovie: Movie, 
  targetLanguage: MovieLanguage | 'All' = 'All', 
  limit: number = 5,
  alpha: number = 0.5
): RecommendationMatch[] {
  if (!sourceMovie) return [];

  // Filter pool by language if specified
  const pool = MOVIES.filter(m => {
    if (m.id === sourceMovie.id) return false;
    if (targetLanguage !== 'All' && m.language !== targetLanguage) return false;
    return true;
  });

  const scoredMovies = pool.map(candidate => {
    // 1. Content Similarity: shared themes + genres + mood
    const sharedThemes = candidate.themes.filter(t => sourceMovie.themes.includes(t));
    const sharedGenres = candidate.genres.filter(g => sourceMovie.genres.includes(g));
    const sharedMoods = candidate.mood.filter(m => sourceMovie.mood.includes(m));

    const totalSharedTags = sharedThemes.length * 2.0 + sharedGenres.length * 1.5 + sharedMoods.length * 1.0;
    const maxPossibleTags = (sourceMovie.themes.length * 2.0) + (sourceMovie.genres.length * 1.5) + (sourceMovie.mood.length * 1.0);
    const contentScore = maxPossibleTags > 0 ? (totalSharedTags / maxPossibleTags) : 0;

    // 2. Collaborative / Quality Score: Normalized rating
    const ratingScore = candidate.rating ? (candidate.rating / 10) : 0.8;
    const collaborativeScore = ratingScore;

    // 3. Dynamic Neural Hybrid Score (clamped alpha between 0 and 1)
    const effectiveAlpha = Math.max(0, Math.min(1, alpha));
    const similarityScore = (contentScore * effectiveAlpha) + (collaborativeScore * (1 - effectiveAlpha));
    const matchScore = Math.round(similarityScore * 100);

    // 4. Generate Explainable AI metadata ("Why this match?")
    let matchExplanation = '';
    const reasons: string[] = [];

    if (sharedThemes.length > 0) {
      reasons.push(`narrative themes (${sharedThemes.slice(0, 2).join(', ')})`);
    }
    if (sharedGenres.length > 0) {
      reasons.push(`genre style (${sharedGenres.slice(0, 2).join(', ')})`);
    }
    if (sharedMoods.length > 0) {
      reasons.push(`pacing tone (${sharedMoods.slice(0, 2).join(', ')})`);
    }

    if (candidate.director && candidate.director === sourceMovie.director) {
      reasons.unshift(`visionary direction by ${candidate.director}`);
    }

    if (reasons.length > 0) {
      matchExplanation = `Recommended for shared ${reasons.join(' and ')}.`;
    } else {
      matchExplanation = `High global cinematic acclaim in ${candidate.language} cinema.`;
    }

    return {
      ...candidate,
      matchScore,
      matchPercentage: matchScore,
      matchExplanation,
      sharedThemes,
      sharedGenres,
      sharedMoods
    } as RecommendationMatch;
  });

  // Sort descending by calculated hybrid similarity score
  scoredMovies.sort((a, b) => b.matchScore - a.matchScore);

  return scoredMovies.slice(0, limit);
}

/**
 * Searches the catalog across title, director, themes, genres, and language.
 */
export function searchMovies(query: string, limit: number = 6): Movie[] {
  if (!query || !query.trim()) return [];
  const q = query.toLowerCase().trim();

  const scored: { movie: Movie; score: number }[] = [];
  for (const m of MOVIES) {
    const title = m.title.toLowerCase();
    const words = title.split(/\s+/);
    let score = 0;

    if (title === q) score = 100;
    else if (title.startsWith(q)) score = 80;
    else if (words.some(w => w.startsWith(q))) score = 60;
    else if (q.length >= 2 && title.includes(q)) score = 40;
    else if (q.length >= 2) {
      if (m.director.toLowerCase().includes(q)) score = 25;
      else if (m.language.toLowerCase() === q || m.language.toLowerCase().startsWith(q)) score = 22;
      else if (m.genres.some(g => g.toLowerCase().includes(q))) score = 18;
      else if (q.length >= 3 && m.themes.some(t => t.toLowerCase().includes(q))) score = 12;
    }

    if (score > 0) {
      scored.push({ movie: m, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || (b.movie.rating ?? 0) - (a.movie.rating ?? 0));
  return scored.slice(0, limit).map(s => s.movie);
}

/**
 * Returns distinct themes across the catalog for DNA filtering.
 */
export function getAllThemes(): string[] {
  const set = new Set<string>();
  MOVIES.forEach(m => m.themes.forEach(t => set.add(t)));
  return Array.from(set).sort();
}

/**
 * Returns distinct moods across the catalog.
 */
export function getAllMoods(): string[] {
  const set = new Set<string>();
  MOVIES.forEach(m => m.mood.forEach(mo => set.add(mo)));
  return Array.from(set).sort();
}

export interface UserTasteSummary {
  likedCount: number;
  vaultCount: number;
  recommendations: RecommendationMatch[];
}

/**
 * Builds personalized recommendations by combining the user's Liked films
 * (localStorage reactions) and My Taste Vault (watchlist), while penalizing
 * disliked films.
 */
export function getPersonalizedRecommendations(
  watchlist: Movie[],
  limit: number = 6
): UserTasteSummary {
  const likedIds = new Set<string>();
  const dislikedIds = new Set<string>();

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith('cinemind_reaction_')) continue;
      const id = k.slice('cinemind_reaction_'.length);
      const val = localStorage.getItem(k);
      if (val === 'like') likedIds.add(id);
      else if (val === 'dislike') dislikedIds.add(id);
    }
  } catch {
    // Ignore storage access errors
  }

  const vaultIds = new Set(watchlist.map(m => m.id));
  const seedMap = new Map<string, { movie: Movie; weight: number }>();

  watchlist.forEach(m => seedMap.set(m.id, { movie: m, weight: 1.0 }));
  likedIds.forEach(id => {
    const found = MOVIES.find(m => m.id === id);
    if (found) {
      const prev = seedMap.get(id)?.weight ?? 0;
      seedMap.set(id, { movie: found, weight: Math.max(prev, 1.25) });
    }
  });

  if (seedMap.size === 0) {
    return { likedCount: 0, vaultCount: watchlist.length, recommendations: [] };
  }

  const genreWeights = new Map<string, number>();
  const themeWeights = new Map<string, number>();
  const moodWeights = new Map<string, number>();
  const directorWeights = new Map<string, number>();
  const langWeights = new Map<string, number>();

  seedMap.forEach(({ movie, weight }) => {
    movie.genres.forEach(g => genreWeights.set(g, (genreWeights.get(g) ?? 0) + weight * 3));
    movie.themes.forEach(t => themeWeights.set(t, (themeWeights.get(t) ?? 0) + weight * 2));
    movie.mood.forEach(mo => moodWeights.set(mo, (moodWeights.get(mo) ?? 0) + weight * 2));
    if (movie.director && movie.director !== 'Featured Release') {
      directorWeights.set(movie.director, (directorWeights.get(movie.director) ?? 0) + weight * 4);
    }
    langWeights.set(movie.language, (langWeights.get(movie.language) ?? 0) + weight * 1.5);
  });

  // Penalize genres/themes of explicitly disliked movies
  dislikedIds.forEach(id => {
    const dm = MOVIES.find(m => m.id === id);
    if (!dm) return;
    dm.genres.forEach(g => genreWeights.set(g, (genreWeights.get(g) ?? 0) - 1.5));
    dm.themes.forEach(t => themeWeights.set(t, (themeWeights.get(t) ?? 0) - 1.0));
  });

  const maxPossible =
    Array.from(genreWeights.values()).filter(v => v > 0).slice(0, 3).reduce((a, b) => a + b, 0) +
    Array.from(themeWeights.values()).filter(v => v > 0).slice(0, 3).reduce((a, b) => a + b, 0) +
    Array.from(moodWeights.values()).filter(v => v > 0).slice(0, 2).reduce((a, b) => a + b, 0) || 10;

  const scored: RecommendationMatch[] = [];

  for (const candidate of MOVIES) {
    if (seedMap.has(candidate.id) || vaultIds.has(candidate.id) || dislikedIds.has(candidate.id)) {
      continue;
    }

    let raw = 0;
    const matchedGenres: string[] = [];
    const matchedThemes: string[] = [];
    const matchedMoods: string[] = [];

    candidate.genres.forEach(g => {
      const w = genreWeights.get(g) ?? 0;
      if (w > 0) {
        raw += w;
        matchedGenres.push(g);
      } else if (w < 0) {
        raw += w;
      }
    });

    candidate.themes.forEach(t => {
      const w = themeWeights.get(t) ?? 0;
      if (w > 0) {
        raw += w;
        matchedThemes.push(t);
      }
    });

    candidate.mood.forEach(mo => {
      const w = moodWeights.get(mo) ?? 0;
      if (w > 0) {
        raw += w;
        matchedMoods.push(mo);
      }
    });

    const dirBonus = directorWeights.get(candidate.director) ?? 0;
    if (dirBonus > 0) raw += dirBonus;

    const langBonus = langWeights.get(candidate.language) ?? 0;
    if (langBonus > 0) raw += langBonus;

    if (raw <= 0 || (matchedGenres.length === 0 && matchedThemes.length === 0 && dirBonus <= 0)) {
      continue;
    }

    const ratingBoost = ((candidate.rating ?? 7.5) - 6.0) * 0.4;
    const pct = Math.min(98, Math.max(72, Math.round(70 + (raw / maxPossible) * 26 + ratingBoost)));

    const reasonParts: string[] = [];
    if (dirBonus > 0) reasonParts.push(`Dir. ${candidate.director}`);
    if (matchedGenres.length > 0) reasonParts.push(matchedGenres.slice(0, 2).join(' & '));

    scored.push({
      ...candidate,
      matchScore: raw + ratingBoost,
      matchPercentage: pct,
      sharedGenres: matchedGenres,
      sharedThemes: matchedThemes,
      sharedMoods: matchedMoods,
      matchExplanation: `Matches your Likes & Vault${reasonParts.length ? ` • ${reasonParts.join(' • ')}` : ''}`,
    });
  }

  scored.sort((a, b) => b.matchScore - a.matchScore || (b.rating ?? 0) - (a.rating ?? 0));

  return {
    likedCount: likedIds.size,
    vaultCount: watchlist.length,
    recommendations: scored.slice(0, limit),
  };
}
