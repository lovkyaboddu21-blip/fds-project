import React, { useState, useMemo, useEffect } from 'react';
import { Movie } from '../types';
import { MOVIES, ALL_GENRES, ALL_LANGUAGES } from '../catalog_store/catalog';
import { getPersonalizedRecommendations } from '../engine/recommendationEngine';
import TasteDiveMovieCard from './TasteDiveMovieCard';
import MoviePoster from './MoviePoster';
import { audioSynthesizer } from '../utils/audioSynthesizer';
import { ArrowUpRight, Sparkles } from 'lucide-react';

interface TasteDiveExperienceProps {
  onSelectMovie: (movie: Movie) => void;
  watchlist: Movie[];
  onToggleWatchlist: (movie: Movie) => void;
  onNavigateTab?: (tab: 'movies' | 'recommender' | 'vibes' | 'watchlist') => void;
}

export default function TasteDiveExperience({
  onSelectMovie,
  watchlist,
  onToggleWatchlist,
}: TasteDiveExperienceProps) {
  const [catalogGenre, setCatalogGenre] = useState<string>('All');
  const [catalogLanguage, setCatalogLanguage] = useState<string>('All');
  const [visibleCount, setVisibleCount] = useState<number>(24);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [hoveredFanId, setHoveredFanId] = useState<string | null>(null);
  const [fanOffset, setFanOffset] = useState<number>(0);
  const [reactionRevision, setReactionRevision] = useState<number>(0);

  useEffect(() => {
    const onReaction = () => setReactionRevision((r) => r + 1);
    window.addEventListener('cinemind-reaction-updated', onReaction);
    return () => window.removeEventListener('cinemind-reaction-updated', onReaction);
  }, []);

  const personalized = useMemo(
    () => getPersonalizedRecommendations(watchlist, 6),
    [watchlist, reactionRevision]
  );

  useEffect(() => {
    setVisibleCount(24);
    setFanOffset(0);
  }, [catalogGenre, catalogLanguage]);

  const filteredCatalog = useMemo(() => {
    return MOVIES.filter((movie) => {
      if (catalogGenre !== 'All' && !movie.genres.includes(catalogGenre)) return false;
      if (catalogLanguage !== 'All' && movie.language !== catalogLanguage) return false;
      return true;
    });
  }, [catalogGenre, catalogLanguage]);

  // Rotate through diverse top-rated films from the active catalog (pauses on hover)
  const fanPool = useMemo(() => {
    const source = filteredCatalog.length >= 3 ? filteredCatalog : MOVIES;
    return source.slice(0, 30);
  }, [filteredCatalog]);

  useEffect(() => {
    if (hoveredFanId || fanPool.length <= 3) return;
    const id = setInterval(() => {
      setFanOffset((prev) => (prev + 3) % fanPool.length);
    }, 5000);
    return () => clearInterval(id);
  }, [hoveredFanId, fanPool.length]);

  const fanMovies = useMemo(() => {
    const out: Movie[] = [];
    for (let i = 0; i < Math.min(3, fanPool.length); i++) {
      out.push(fanPool[(fanOffset + i) % fanPool.length]);
    }
    return out;
  }, [fanPool, fanOffset]);

  const activeFanMovie =
    fanMovies.find((m) => m.id === hoveredFanId) || fanMovies[1] || fanMovies[0];
  const heroAccent = activeFanMovie?.colorAccent || '#E75A3C';

  return (
    <div className="w-full bg-white dark:bg-slate-950 text-slate-900 dark:text-white min-h-screen transition-colors duration-200">
      {/* 1. Light-Editorial Hero with Interactive 3D Floating Poster Trio */}
      <section
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          setMouseOffset({
            x: (e.clientX - rect.left) / rect.width - 0.5,
            y: (e.clientY - rect.top) / rect.height - 0.5,
          });
        }}
        onMouseLeave={() => setMouseOffset({ x: 0, y: 0 })}
        style={{
          background: `linear-gradient(135deg, ${heroAccent}14 0%, #ffffff 50%, ${heroAccent}12 100%)`,
        }}
        className="relative w-full overflow-hidden border-b border-slate-200/80 dark:border-slate-800 py-10 sm:py-14 px-4 sm:px-6 lg:px-8 transition-all duration-700"
      >
        <div className="hidden dark:block absolute inset-0 bg-slate-950/92 pointer-events-none" />
        <div
          aria-hidden="true"
          style={{ background: `radial-gradient(circle at 78% 45%, ${heroAccent}2e, transparent 58%)` }}
          className="absolute inset-0 pointer-events-none transition-all duration-700"
        />

        <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left: Clean Editorial Headline + Interactive Mood Chips */}
          <div className="lg:col-span-7 text-left space-y-4">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-[-0.03em] leading-[1.06] text-slate-900 dark:text-white font-brand">
              Find{' '}
              <span className="bg-gradient-to-r from-[#E75A3C] via-orange-500 to-amber-500 bg-clip-text text-transparent">
                movies
              </span>{' '}
              to watch
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 font-editorial font-medium leading-relaxed max-w-xl">
              Discover films tailored to your taste across Telugu, Hindi, Tamil, Malayalam, and English cinema.
            </p>
          </div>

          {/* Right: 3D Kinetic Floating Poster Trio (Pure Visual Art, Mouse Parallax) */}
          <div className="lg:col-span-5 flex items-center justify-center relative h-[250px] sm:h-[280px]">
            <div
              style={{ perspective: '1000px' }}
              className="relative w-full max-w-[360px] h-full flex items-center justify-center"
            >
              {fanMovies.map((movie, idx) => {
                const isHovered = hoveredFanId === movie.id;
                const isCenter = idx === 1;
                const accent = movie.colorAccent || '#E75A3C';
                const baseX = idx === 0 ? -92 : idx === 1 ? 0 : 92;
                const baseY = idx === 1 ? -8 : 12;
                const baseRot = idx === 0 ? -10 : idx === 1 ? 0 : 10;
                const depth = idx === 1 ? 22 : 12;

                return (
                  <div
                    key={movie.id}
                    onMouseEnter={() => {
                      audioSynthesizer.playHoverSound();
                      setHoveredFanId(movie.id);
                    }}
                    onMouseLeave={() => setHoveredFanId(null)}
                    onClick={() => {
                      audioSynthesizer.playSelectSound();
                      onSelectMovie(movie);
                    }}
                    style={{
                      zIndex: isHovered ? 40 : isCenter ? 30 : 20,
                      transform: isHovered
                        ? `translate3d(${baseX}px, -18px, 0) rotate(0deg) scale(1.1)`
                        : `translate3d(${(baseX + mouseOffset.x * depth).toFixed(1)}px, ${(baseY + mouseOffset.y * depth).toFixed(1)}px, 0) rotate(${baseRot}deg) scale(${isCenter ? 1.02 : 0.9})`,
                      boxShadow: isHovered
                        ? `0 28px 56px -14px ${accent}88, 0 0 0 2px ${accent}`
                        : `0 20px 40px -15px rgba(15,23,42,0.35)`,
                    }}
                    className="absolute w-34 sm:w-40 aspect-[2/3] rounded-2xl overflow-hidden cursor-pointer border-2 border-white dark:border-white/20 bg-slate-900 transition-all duration-300 ease-out group"
                  >
                    <MoviePoster movie={movie} priority className="w-full h-full object-cover" />
                    <div
                      className={`absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/90 via-black/45 to-transparent flex items-center justify-between gap-1 transition-opacity duration-200 ${
                        isHovered ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      <span className="text-[11px] font-bold text-white truncate">{movie.title}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-white shrink-0" />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Personalized Recommendations (Based on Your Likes & Taste Vault) */}
      {personalized.recommendations.length > 0 && (
        <section className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-4 text-left">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#E75A3C] to-amber-500 text-white flex items-center justify-center shadow-sm">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight font-display">
                  Recommended For You
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 font-editorial">
                  Live matches trained on {personalized.likedCount} Liked &amp; {personalized.vaultCount} Saved film{personalized.vaultCount === 1 ? '' : 's'} in your Taste Vault
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-5 sm:gap-6">
            {personalized.recommendations.map((movie) => (
              <div key={movie.id} className="flex flex-col gap-1.5">
                <TasteDiveMovieCard
                  movie={movie}
                  onSelectMovie={onSelectMovie}
                  onFindSimilar={onSelectMovie}
                  isSaved={watchlist.some((w) => w.id === movie.id)}
                  onToggleWatchlist={onToggleWatchlist}
                  matchScore={movie.matchPercentage}
                />
                <span className="px-2 text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                  {movie.matchExplanation}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 3. All Movies Catalog Grid */}
      <section
        id="catalog-section"
        className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-14 text-left scroll-mt-16"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-8">
          <div className="flex items-baseline gap-3">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight font-display">
              All Movies
            </h2>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {filteredCatalog.length} films
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-slate-900/90 backdrop-blur-md p-1 rounded-full border border-slate-200/80 dark:border-white/10 text-xs shadow-inner overflow-x-auto max-w-full">
              <button
                type="button"
                onClick={() => setCatalogLanguage('All')}
                className={`px-3.5 py-1.5 rounded-full font-semibold transition-all cursor-pointer ${
                  catalogLanguage === 'All'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                All
              </button>
              {ALL_LANGUAGES.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setCatalogLanguage(l)}
                  className={`px-3 py-1.5 rounded-full font-semibold transition-all cursor-pointer ${
                    catalogLanguage === l
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {l}
                </button>
              ))}
            </div>

            <select
              value={catalogGenre}
              onChange={(e) => setCatalogGenre(e.target.value)}
              className="px-4 py-2 rounded-full bg-slate-100/90 dark:bg-slate-900/90 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-white/10 text-xs font-bold focus:outline-none focus:border-[#00D1B2] cursor-pointer shadow-2xs transition-colors"
            >
              <option value="All">All Genres</option>
              {ALL_GENRES.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Colorful Movie Cards Grid */}
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-6 sm:gap-7">
          {filteredCatalog.slice(0, visibleCount).map((movie) => (
            <TasteDiveMovieCard
              key={movie.id}
              movie={movie}
              onSelectMovie={onSelectMovie}
              onFindSimilar={onSelectMovie}
              isSaved={watchlist.some((w) => w.id === movie.id)}
              onToggleWatchlist={onToggleWatchlist}
            />
          ))}
        </div>

        {visibleCount < filteredCatalog.length && (
          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 24)}
              className="px-7 py-3 rounded-full bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-100 text-white dark:text-slate-900 text-xs font-extrabold tracking-wide shadow-md transition-all hover:scale-105 cursor-pointer"
            >
              Load More Movies ({Math.min(visibleCount, filteredCatalog.length)} of{' '}
              {filteredCatalog.length})
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
