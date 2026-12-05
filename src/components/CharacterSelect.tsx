import { Flame, Sparkles, Volume2 } from 'lucide-react';
import type { CharacterScenario, PlayerPronoun } from '../types/game';

interface CharacterSelectProps {
  characters: CharacterScenario[];
  pronoun: PlayerPronoun;
  onPronounChange: (pronoun: PlayerPronoun) => void;
  onSelect: (character: CharacterScenario) => void;
}

export function CharacterSelect({
  characters,
  pronoun,
  onPronounChange,
  onSelect,
}: CharacterSelectProps) {
  return (
    <div className="flex flex-col min-h-full px-5 pt-6 pb-8 justify-between animate-float-up">
      <div>
        {/* Top bar */}
        <div className="flex items-center justify-between mb-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] font-semibold tracking-wider uppercase">
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            Midnight in Paris
          </div>

          <span className="px-3 py-1 rounded-full bg-white/8 border border-white/12 text-stone-200 text-xs font-semibold">
            🇫🇷 Street French
          </span>
        </div>

        {/* Hero Title */}
        <div className="space-y-2.5 mb-5">
          <h1 className="font-serif-display text-[42px] leading-[1.02] tracking-tight text-white">
            Don’t Get <span className="italic text-rose-400">Ghosted.</span>
          </h1>
          <p className="text-sm text-stone-300 leading-relaxed">
            5 turns. Real Parisian voice notes. Sound like a textbook and the date ends instantly.
          </p>
        </div>

        {/* Crystal-clear French Grammar Toggle */}
        <div className="mb-4 rounded-2xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold text-stone-200 leading-tight">
              Address me as
            </p>
            <p className="text-[10px] text-stone-400 mt-0.5">
              French grammar changes based on this
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-black/50 p-1 border border-white/10 shrink-0">
            <button
              type="button"
              onClick={() => onPronounChange('il')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                pronoun === 'il'
                  ? 'bg-stone-100 text-stone-950 shadow'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              He (il)
            </button>
            <button
              type="button"
              onClick={() => onPronounChange('elle')}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                pronoun === 'elle'
                  ? 'bg-stone-100 text-stone-950 shadow'
                  : 'text-stone-400 hover:text-stone-200'
              }`}
            >
              She (elle)
            </button>
          </div>
        </div>

        {/* Character Cards */}
        <div className="space-y-3.5">
          {characters.map((char) => (
            <button
              key={char.id}
              type="button"
              onClick={() => onSelect(char)}
              className="group relative w-full text-left rounded-2xl overflow-hidden border border-white/12 bg-stone-900/70 hover:border-rose-400/50 transition-all duration-300 shadow-xl shadow-black/40 cursor-pointer active:scale-[0.99]"
            >
              <div className="flex items-stretch">
                <div className="relative w-32 sm:w-36 shrink-0 overflow-hidden bg-stone-950">
                  <img
                    src={char.portraits.base}
                    alt={`${char.name}, ${char.age}`}
                    className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500 min-h-[168px]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-stone-950/80" />
                  <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/70 backdrop-blur-sm border border-white/15 text-[10px] font-medium text-stone-200 flex items-center gap-1">
                    <Volume2 className="w-2.5 h-2.5 text-rose-400" />
                    Voice
                  </div>
                </div>

                <div className="flex-1 p-4 flex flex-col justify-between bg-gradient-to-br from-stone-900/95 to-stone-950/95">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h2 className="font-serif-display text-2xl text-white tracking-wide">
                        {char.name}, <span className="text-stone-400 text-lg">{char.age}</span>
                      </h2>
                      <span className="text-[10px] uppercase tracking-wider text-amber-300/90 font-semibold">
                        Free
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-400 mt-0.5">{char.location}</p>
                    <p className="text-xs text-stone-200 mt-2.5 italic leading-snug">
                      {char.hookQuote}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-[11px] text-stone-400">{char.tagline.split('.')[0]}</span>
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-rose-500 group-hover:bg-rose-400 text-white font-semibold text-xs transition-colors shrink-0">
                      Start Date →
                    </span>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Micro-Proof */}
      <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-stone-400">
        <span className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          No signup • Instant sound on
        </span>
        <span>Le Marais • 5 turns</span>
      </div>
    </div>
  );
}
