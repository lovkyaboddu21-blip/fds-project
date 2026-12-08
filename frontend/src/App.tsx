import React, { useState, useEffect, useCallback } from 'react';
import TasteDiveNavbar from './components/TasteDiveNavbar';
import TasteDiveExperience from './components/TasteDiveExperience';
import TasteDiveMovieDetailPage from './components/TasteDiveMovieDetailPage';
import MovieRecommenderStudio from './components/MovieRecommenderStudio';
import WatchlistView from './components/WatchlistView';
import MovieDetailModal from './components/MovieDetailModal';
import QuickSearchModal from './components/QuickSearchModal';
import CineVibeMatcher from './components/CineVibeMatcher';
import IntroSplashPortal from './components/IntroSplashPortal';
import CineMindLogo from './components/CineMindLogo';
import Toast, { ToastState } from './components/Toast';
import { Movie } from './types';
import { MOVIES } from './catalog_store/catalog';
import { VISIT_SHUFFLED_MOVIES } from './engine/recommendationEngine';
import { audioSynthesizer } from './utils/audioSynthesizer';

const STORAGE_KEY = 'cinemind_watchlist_v6';
const DARK_MODE_KEY = 'cinemind_dark_mode_v1';

export type AppTab = 'movies' | 'recommender' | 'vibes' | 'detail' | 'watchlist';

export default function App() {
  // 3D WebGL Ballpit Intro Splash Screen state (true on landing)
  const [showIntro, setShowIntro] = useState<boolean>(true);

  // Navigation tabs: 'movies' | 'recommender' | 'vibes' | 'detail' | 'watchlist'
  const [currentTab, setCurrentTab] = useState<AppTab>('movies');

  // Currently focused film (null on home browse, set when a movie is clicked)
  const [selectedMovie, setSelectedMovie] = useState<Movie | null>(null);
  const [movieHistory, setMovieHistory] = useState<Movie[]>([]);
  const [originTab, setOriginTab] = useState<AppTab>('movies');

  // Detail Modal state
  const [detailMovie, setDetailMovie] = useState<Movie | null>(null);

  // Quick search modal state
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);

  // Dark Mode Theme state
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(DARK_MODE_KEY);
      return saved === 'true';
    } catch {
      return false;
    }
  });

  // Watchlist persisted in localStorage (hydrated against latest catalog data)
  const [watchlist, setWatchlist] = useState<Movie[]>(() => {
    try {
      localStorage.removeItem('cinemind_watchlist_v5');
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((item: Movie) => MOVIES.find(m => m.id === item.id) || item);
        }
      }
    } catch (e) {
      console.warn('Failed to parse watchlist from localStorage', e);
    }
    return [];
  });

  // Toast confirmation feedback state
  const [toast, setToast] = useState<ToastState>({ visible: false, message: '', movie: null });

  // Dynamic Cinema Typography state ('urbanist' | 'outfit' | 'jakarta' | 'inter')
  const [appFont, setAppFont] = useState<'urbanist' | 'outfit' | 'jakarta' | 'inter'>(() => {
    return (localStorage.getItem('cinemind_font') as 'urbanist' | 'outfit' | 'jakarta' | 'inter') || 'urbanist';
  });

  // Sync active typography to document body
  useEffect(() => {
    document.body.classList.remove('font-urbanist', 'font-outfit', 'font-jakarta', 'font-inter');
    document.body.classList.add(`font-${appFont}`);
    localStorage.setItem('cinemind_font', appFont);
  }, [appFont]);

  // Sync dark mode class to document element
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.body.classList.add('bg-slate-950', 'text-white');
    } else {
      document.documentElement.classList.remove('dark');
      document.body.classList.remove('bg-slate-950', 'text-white');
    }
    localStorage.setItem(DARK_MODE_KEY, String(isDarkMode));
  }, [isDarkMode]);

  // Sync watchlist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(watchlist));
    } catch (e) {
      console.warn('Failed to save watchlist to localStorage', e);
    }
  }, [watchlist]);

  // Global keyboard shortcuts: "/" or Cmd/Ctrl+K opens quick search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((document.activeElement as HTMLElement)?.tagName)) return;
      if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        setIsQuickSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Watchlist toggle handler
  const handleToggleWatchlist = useCallback((movie: Movie) => {
    setWatchlist(prev => {
      const exists = prev.some(item => item.id === movie.id);
      if (exists) {
        return prev.filter(item => item.id !== movie.id);
      } else {
        setToast({
          visible: true,
          message: `Saved "${movie.title}" to watchlist`,
          movie: movie
        });
        setTimeout(() => {
          setToast(curr => curr.movie?.id === movie.id ? { ...curr, visible: false } : curr);
        }, 4000);
        return [...prev, movie];
      }
    });
  }, []);

  // Undo save handler
  const handleUndoSave = useCallback((movie: Movie) => {
    setWatchlist(prev => prev.filter(item => item.id !== movie.id));
  }, []);

  // Primary action: Select movie -> Open separate page with movie card at top & down below similar movies!
  const handleSelectMovie = useCallback((movie: Movie) => {
    audioSynthesizer.playSelectSound();
    if (selectedMovie && selectedMovie.id !== movie.id && currentTab === 'detail') {
      setMovieHistory(prev => [...prev, selectedMovie]);
    } else if (currentTab !== 'detail') {
      setOriginTab(currentTab);
      setMovieHistory([]);
    }
    setSelectedMovie(movie);
    setCurrentTab('detail');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [selectedMovie, currentTab]);

  // Step back to previous movie or the tab the user came from
  const handleBack = useCallback(() => {
    audioSynthesizer.playHoverSound();
    if (movieHistory.length > 0) {
      const prevMovie = movieHistory[movieHistory.length - 1];
      setMovieHistory(prev => prev.slice(0, -1));
      setSelectedMovie(prevMovie);
      setCurrentTab('detail');
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    setSelectedMovie(null);
    setCurrentTab(originTab === 'detail' ? 'movies' : originTab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [movieHistory, originTab]);

  // Return to Home top
  const handleBackToBrowse = useCallback(() => {
    audioSynthesizer.playHoverSound();
    setMovieHistory([]);
    setSelectedMovie(null);
    setCurrentTab('movies');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);

  // Jump directly to Movies catalog grid
  const handleGoMoviesCatalog = useCallback(() => {
    audioSynthesizer.playHoverSound();
    setMovieHistory([]);
    setSelectedMovie(null);
    setCurrentTab('movies');
    setTimeout(() => {
      document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, []);

  return (
    <div className={`min-h-screen flex flex-col font-sans antialiased selection:bg-[#E75A3C]/20 selection:text-[#E75A3C] overflow-x-hidden w-full max-w-full transition-colors duration-200 ${isDarkMode ? 'bg-slate-950 text-white' : 'bg-white text-slate-900'
      }`}>

      {/* Clean TasteDive Top Navigation Bar with signature teal accent */}
      <TasteDiveNavbar
        currentTab={currentTab === 'detail' ? 'similar' : currentTab}
        onSelectTab={(tab) => {
          if (tab === 'movies') {
            handleBackToBrowse();
          } else if (tab === 'recommender') {
            setSelectedMovie(null);
            setCurrentTab('recommender');
          } else if (tab === 'vibes') {
            setSelectedMovie(null);
            setCurrentTab('vibes');
          } else if (tab === 'similar') {
            if (!selectedMovie) {
              const defaultMovie = VISIT_SHUFFLED_MOVIES[0] || MOVIES[0];
              setSelectedMovie(defaultMovie);
            }
            setCurrentTab('detail');
          } else if (tab === 'watchlist') {
            setSelectedMovie(null);
            setCurrentTab('watchlist');
          }
        }}
        watchlistCount={watchlist.length}
        onOpenQuickSearch={() => setIsQuickSearchOpen(true)}
        onOpenIntro={() => setShowIntro(true)}
        isDarkMode={isDarkMode}
        onToggleDarkMode={() => setIsDarkMode(prev => !prev)}
        hasSelectedMovie={!!selectedMovie}
        currentFont={appFont}
        onChangeFont={setAppFont}
      />

      {/* 3D WebGL Ballpit Interactive Landing Screen (Opens First on Landing) */}
      {showIntro && (
        <IntroSplashPortal
          onEnter={() => setShowIntro(false)}
        />
      )}

      {/* Main Experience View */}
      <main className="flex-1 relative z-10">

        {/* ================================================================= */}
        {/* VIEW 1: HOME BROWSE (Popular Movies + Catalog + Curated Lists)    */}
        {/* ================================================================= */}
        {currentTab === 'movies' && !selectedMovie && (
          <TasteDiveExperience
            onSelectMovie={handleSelectMovie}
            watchlist={watchlist}
            onToggleWatchlist={handleToggleWatchlist}
            onNavigateTab={(tab) => {
              setSelectedMovie(null);
              setCurrentTab(tab);
            }}
          />
        )}

        {/* ================================================================= */}
        {/* VIEW 2: DEDICATED MOVIE RECOMMENDATION STUDIO (Sectors Breakdown)  */}
        {/* ================================================================= */}
        {currentTab === 'recommender' && !selectedMovie && (
          <MovieRecommenderStudio
            onSelectMovie={handleSelectMovie}
            onBack={handleBackToBrowse}
            watchlist={watchlist}
            onToggleWatchlist={handleToggleWatchlist}
          />
        )}

        {/* ================================================================= */}
        {/* VIEW 3: AI CINEVIBE MOOD MATCHER                                 */}
        {/* ================================================================= */}
        {currentTab === 'vibes' && !selectedMovie && (
          <CineVibeMatcher
            onSelectMovie={handleSelectMovie}
            onOpenDetails={setDetailMovie}
            onBack={handleBackToBrowse}
            watchlist={watchlist}
            onToggleWatchlist={handleToggleWatchlist}
          />
        )}

        {/* ================================================================= */}
        {/* VIEW 4: SEPARATE MOVIE PAGE (Movie Card at top, Similar down below) */}
        {/* ================================================================= */}
        {(currentTab === 'detail' || selectedMovie !== null) &&
          currentTab !== 'watchlist' &&
          currentTab !== 'recommender' &&
          currentTab !== 'vibes' &&
          selectedMovie && (
            <TasteDiveMovieDetailPage
              movie={selectedMovie}
              onBack={handleBack}
              onGoHome={handleBackToBrowse}
              onGoMovies={handleGoMoviesCatalog}
              previousMovieTitle={movieHistory.length > 0 ? movieHistory[movieHistory.length - 1].title : undefined}
              onSelectMovie={handleSelectMovie}
              onOpenDetails={setDetailMovie}
              watchlist={watchlist}
              onToggleWatchlist={handleToggleWatchlist}
            />
          )}

        {/* ================================================================= */}
        {/* VIEW 5: WATCHLIST VAULT                                           */}
        {/* ================================================================= */}
        {currentTab === 'watchlist' && (
          <WatchlistView
            watchlist={watchlist}
            onToggleWatchlist={handleToggleWatchlist}
            onSelectMovie={setDetailMovie}
            onFindSimilar={handleSelectMovie}
            onGoToDiscover={handleBackToBrowse}
          />
        )}

      </main>

      {/* Clean Modern TasteDive Footer */}
      <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-[#F8F9FA] dark:bg-slate-950 py-8 px-4 sm:px-6 lg:px-8 relative z-10 transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-center gap-6 text-xs text-slate-600 dark:text-slate-400 font-sans">

          <div className="flex items-center gap-2.5">
            <CineMindLogo size={28} className="rounded-lg shadow-xs" />
            <div className="text-lg font-extrabold uppercase tracking-[0.12em] text-slate-900 dark:text-white flex items-center font-brand">
              <span>CINE</span>
              <span className="relative ml-1.5">
                MIND
                <span className="absolute -bottom-0.5 left-0 right-0 h-[2.5px] bg-[#00D1B2] rounded-full" />
              </span>
            </div>
            <span className="text-slate-400 dark:text-slate-600">•</span>
            <span className="text-slate-600 dark:text-slate-400 font-medium">Smart Movie Discovery & Recommendation</span>
          </div>

        </div>
      </footer>

      {/* Movie Details Modal */}
      <MovieDetailModal
        movie={detailMovie}
        onClose={() => setDetailMovie(null)}
        isSaved={detailMovie ? watchlist.some(m => m.id === detailMovie.id) : false}
        onToggleWatchlist={handleToggleWatchlist}
        onFindSimilar={handleSelectMovie}
      />

      {/* Quick Search Modal (Cmd+K / "/") */}
      <QuickSearchModal
        isOpen={isQuickSearchOpen}
        onClose={() => setIsQuickSearchOpen(false)}
        onSelectMovie={handleSelectMovie}
        onFindSimilar={handleSelectMovie}
      />

      {/* Floating Neon Confirmation Toast with Undo */}
      <Toast
        toast={toast}
        onClose={() => setToast(prev => ({ ...prev, visible: false }))}
        onUndo={handleUndoSave}
      />

    </div>
  );
}
