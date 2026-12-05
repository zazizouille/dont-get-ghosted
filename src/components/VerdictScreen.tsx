import { useEffect, useState } from 'react';
import {
  BookOpen,
  Download,
  Lock,
  RotateCcw,
  Share2,
  Sparkles,
  Users,
  Volume2,
} from 'lucide-react';
import { lockedPackTeasers } from '../data/frenchPack';
import {
  pickByPronoun,
  type CharacterScenario,
  type PlayerPronoun,
} from '../types/game';
import { trackEvent } from '../utils/analytics';
import { generateVerdictStoryCard } from '../utils/shareCard';
import type { LearnedTakeaway } from './GameStage';

interface VerdictScreenProps {
  character: CharacterScenario;
  otherCharacter: CharacterScenario;
  pronoun: PlayerPronoun;
  chemistry: number;
  outcomeId: 'invited' | 'borderline' | 'ghosted';
  takeaways: LearnedTakeaway[];
  onRetry: () => void;
  onSwitchCharacter: (char: CharacterScenario) => void;
  onOpenPaywall: (reason: string) => void;
}

export function VerdictScreen({
  character,
  otherCharacter,
  pronoun,
  chemistry,
  outcomeId,
  takeaways,
  onRetry,
  onSwitchCharacter,
  onOpenPaywall,
}: VerdictScreenProps) {
  const ending = character.endings[outcomeId];
  const verdictLine = pickByPronoun(pronoun, ending.verdictLine, ending.verdictLineF);
  const verdictAudio = pickByPronoun(pronoun, ending.verdictAudio, ending.verdictAudioF);
  const [downloading, setDownloading] = useState(false);
  const [shareFeedback, setShareFeedback] = useState('');

  useEffect(() => {
    const audio = new Audio(verdictAudio);
    void audio.play().catch(() => {});
    return () => {
      audio.pause();
    };
  }, [verdictAudio]);

  const badgeTone =
    outcomeId === 'invited'
      ? 'bg-emerald-400 text-stone-950'
      : outcomeId === 'ghosted'
        ? 'bg-rose-500 text-white'
        : 'bg-amber-400 text-stone-950';

  const handleDownloadStoryCard = async () => {
    setDownloading(true);
    trackEvent('story_card_downloaded', { character: character.id, outcome: outcomeId });
    try {
      const blob = await generateVerdictStoryCard(character, ending, chemistry, pronoun);
      if (blob) {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dont-get-ghosted-${character.id}-${outcomeId}.png`;
        a.click();
        URL.revokeObjectURL(url);
        setShareFeedback('9:16 Story Card saved!');
      }
    } finally {
      setDownloading(false);
      setTimeout(() => setShareFeedback(''), 3000);
    }
  };

  const handleChallengeFriend = async () => {
    trackEvent('share_clicked', { character: character.id, outcome: outcomeId });
    const shareText =
      outcomeId === 'ghosted'
        ? `I just got GHOSTED by ${character.name} in Paris (${chemistry}% chemistry) 💀 Can you survive 5 turns without sounding like a textbook?`
        : `I survived ${character.name} in Paris with ${chemistry}% chemistry 🔥 Try beating my score:`;
    const shareUrl = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Don't Get Ghosted — Midnight in Paris",
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or unsupported
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      setShareFeedback('Challenge copied to clipboard!');
      setTimeout(() => setShareFeedback(''), 3000);
    } catch {
      setShareFeedback('Screenshot & share your score!');
    }
  };

  return (
    <div className="flex flex-col min-h-full bg-[#09080d] pb-10 animate-float-up">
      {/* Verdict Hero Card */}
      <div className="relative h-[340px] w-full overflow-hidden bg-stone-950">
        <img
          src={character.portraits[ending.mood]}
          alt={character.name}
          className="w-full h-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/25 to-[#09080d]" />

        <div className="absolute top-4 inset-x-4 flex items-center justify-between">
          <span className={`px-3 py-1 rounded-full text-[11px] font-extrabold tracking-wider ${badgeTone}`}>
            {ending.badge}
          </span>
          <span className="px-3 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-xs font-bold text-white tabular-nums">
            {chemistry}% Chemistry
          </span>
        </div>

        <div className="absolute bottom-3 inset-x-4 space-y-2">
          <h2 className="font-serif-display text-3xl text-white leading-tight drop-shadow">
            {ending.title}
          </h2>
          <div className="flex items-start gap-2 rounded-xl bg-black/70 backdrop-blur-md border border-white/15 px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => {
                const a = new Audio(verdictAudio);
                void a.play().catch(() => {});
              }}
              className="mt-0.5 shrink-0 text-rose-400 hover:text-rose-300 cursor-pointer"
              aria-label="Replay verdict line"
            >
              <Volume2 className="w-4 h-4" />
            </button>
            <p className="text-xs text-stone-200 italic leading-snug">
              “{verdictLine}”
            </p>
          </div>
        </div>
      </div>

      <div className="px-4 space-y-5 mt-3">
        {/* Roast / Flex Box */}
        <div className="rounded-2xl bg-white/5 border border-white/12 p-4">
          <p className="text-[10px] uppercase tracking-wider font-bold text-stone-400 mb-1">
            {outcomeId === 'ghosted' ? 'Cause of Death' : 'Date Report'}
          </p>
          <p className="text-sm text-stone-100 font-medium leading-snug">
            {ending.crimeOrFlex}
          </p>
        </div>

        {/* Share / Story Card Actions */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleDownloadStoryCard}
            disabled={downloading}
            className="py-3 px-3 rounded-xl bg-white text-stone-950 hover:bg-stone-200 font-bold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Rendering...' : '9:16 Story Card'}
          </button>
          <button
            type="button"
            onClick={handleChallengeFriend}
            className="py-3 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-rose-400" />
            Dare a Friend
          </button>
        </div>
        {shareFeedback && (
          <p className="text-center text-xs text-emerald-400 font-medium -mt-2">{shareFeedback}</p>
        )}

        {/* Retry / Switch Date */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onRetry}
            className="py-2.5 px-3 rounded-xl bg-stone-900 hover:bg-stone-800 border border-white/10 text-stone-200 text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retry {character.name}
          </button>
          <button
            type="button"
            onClick={() => onSwitchCharacter(otherCharacter)}
            className="py-2.5 px-3 rounded-xl bg-stone-900 hover:bg-stone-800 border border-white/10 text-stone-200 text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-amber-400" />
            Try {otherCharacter.name} →
          </button>
        </div>

        {/* Real Learning Recap */}
        {takeaways.length > 0 && (
          <div className="rounded-2xl bg-stone-900/75 border border-white/10 p-4 space-y-2.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
              <BookOpen className="w-3.5 h-3.5" />
              French You Unlocked Tonight
            </div>
            <div className="divide-y divide-white/8">
              {takeaways.map((item, idx) => (
                <div key={`${item.phrase}-${idx}`} className="py-2 first:pt-0 last:pb-0 flex items-baseline justify-between gap-3 text-xs">
                  <span className="font-semibold text-white">{item.phrase}</span>
                  <span className="text-stone-400 text-right">{item.meaning}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Fake-Door Monetization Section */}
        <div className="rounded-3xl bg-gradient-to-b from-rose-950/40 to-stone-950 border border-rose-500/30 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-300">
              <Sparkles className="w-3.5 h-3.5" />
              Unfiltered Paris Pass
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[11px] font-bold">
              $9 Early Access
            </span>
          </div>

          <div className="space-y-2">
            {lockedPackTeasers.map((pack) => (
              <button
                key={pack.id}
                type="button"
                onClick={() => {
                  trackEvent('unlock_9_clicked', { source: pack.id });
                  onOpenPaywall(`${pack.flag} ${pack.title}`);
                }}
                className={`w-full text-left rounded-xl p-3 bg-gradient-to-r ${pack.accentGradient} border border-white/10 hover:border-white/25 transition flex items-start justify-between gap-3 cursor-pointer`}
              >
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-white">
                    <span>{pack.flag}</span>
                    <span>{pack.title}</span>
                  </div>
                  <p className="text-[11px] text-stone-300 mt-0.5 leading-snug">{pack.hook}</p>
                </div>
                <Lock className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              trackEvent('unlock_9_clicked', { source: 'verdict_primary_cta' });
              onOpenPaywall('15 Unfiltered Parisian Dates');
            }}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-stone-950 font-extrabold text-sm shadow-lg shadow-rose-500/20 transition cursor-pointer"
          >
            Unlock All 15 Parisian Dates — $9
          </button>
        </div>
      </div>
    </div>
  );
}
