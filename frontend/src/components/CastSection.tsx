import React, { useState, useEffect } from 'react';
import { User } from 'lucide-react';
import { CastMember } from '../types';

interface CastPortraitCardProps {
  actor: CastMember;
  compact?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function CastPortraitCard({ actor, compact = false }: CastPortraitCardProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [actor.avatar]);

  const showImage = Boolean(actor.avatar && !imgFailed);

  return (
    <div
      className={`rounded-2xl overflow-hidden bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-white/10 shadow-xs transition-transform duration-200 hover:-translate-y-0.5 flex flex-col ${
        compact ? 'w-28 sm:w-32 shrink-0' : 'w-full'
      }`}
    >
      <div className="relative aspect-[3/4] w-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex items-center justify-center">
        {showImage ? (
          <img
            src={actor.avatar}
            alt={actor.name}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-top"
          />
        ) : (
          <div className="flex flex-col items-center justify-center gap-1.5 text-slate-400 dark:text-slate-500 p-3 text-center">
            <div className="w-12 h-12 rounded-full bg-slate-300/70 dark:bg-slate-700/70 flex items-center justify-center text-sm font-black text-slate-700 dark:text-slate-200">
              {getInitials(actor.name)}
            </div>
            <User className="w-3.5 h-3.5 opacity-60" />
          </div>
        )}
      </div>

      <div className="p-2.5 sm:p-3 text-left flex-1">
        <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug line-clamp-2">
          {actor.name}
        </div>
        {actor.character && (
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-tight">
            {actor.character}
          </div>
        )}
      </div>
    </div>
  );
}

interface CastSectionProps {
  cast: CastMember[];
  compact?: boolean;
}

/**
 * Displays billed cast members as large 3:4 portrait cards with actor name and character role.
 */
export default function CastSection({ cast, compact = false }: CastSectionProps) {
  if (!cast || cast.length === 0) return null;

  return (
    <div className="text-left">
      <h4
        className={
          compact
            ? 'text-xs font-mono font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3'
            : 'text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight font-display mb-4'
        }
      >
        Top Billed Cast
      </h4>

      {compact ? (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {cast.map((actor, idx) => (
            <CastPortraitCard key={`${actor.name}-${idx}`} actor={actor} compact />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-4">
          {cast.map((actor, idx) => (
            <CastPortraitCard key={`${actor.name}-${idx}`} actor={actor} />
          ))}
        </div>
      )}
    </div>
  );
}
