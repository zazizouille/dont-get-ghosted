import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Flame,
  Mic,
  Music,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  pickByPronoun,
  type CharacterScenario,
  type MoodKey,
  type PlayerPronoun,
  type ReplyOption,
} from '../types/game';
import { trackEvent } from '../utils/analytics';

export interface LearnedTakeaway {
  phrase: string;
  meaning: string;
  vibeTag: ReplyOption['vibeTag'];
}

interface GameStageProps {
  character: CharacterScenario;
  pronoun: PlayerPronoun;
  onBack: () => void;
  onComplete: (result: {
    chemistry: number;
    outcomeId: 'invited' | 'borderline' | 'ghosted';
    takeaways: LearnedTakeaway[];
    historyCount: number;
  }) => void;
  onMicTeaserClick: () => void;
}

const INITIAL_CHEMISTRY = 50;

export function GameStage({
  character,
  pronoun,
  onBack,
  onComplete,
  onMicTeaserClick,
}: GameStageProps) {
  const [turnIndex, setTurnIndex] = useState(0);
  const [chemistry, setChemistry] = useState(INITIAL_CHEMISTRY);
  const [selectedOption, setSelectedOption] = useState<ReplyOption | null>(null);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [ambienceOn, setAmbienceOn] = useState(true);
  const [deltaBanner, setDeltaBanner] = useState<number | null>(null);
  const [takeaways, setTakeaways] = useState<LearnedTakeaway[]>([]);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const ambienceRef = useRef<HTMLAudioElement | null>(null);
  const hasPlayedIntroRef = useRef(false);

  const currentTurn = character.turns[turnIndex];
  const activeMood: MoodKey = selectedOption ? selectedOption.reactionMood : currentTurn.mood;
  const activePortrait = character.portraits[activeMood];

  const activeLine = selectedOption
    ? pickByPronoun(pronoun, selectedOption.reactionLine, selectedOption.reactionLineF)
    : pickByPronoun(pronoun, currentTurn.line, currentTurn.lineF);
  const activeAudio = selectedOption
    ? pickByPronoun(pronoun, selectedOption.reactionAudio, selectedOption.reactionAudioF)
    : pickByPronoun(pronoun, currentTurn.audio, currentTurn.audioF);

  const ensureAmbiencePlaying = () => {
    const bg = ambienceRef.current;
    if (bg && ambienceOn && bg.paused) {
      void bg.play().catch(() => {});
    }
  };

  const playAudioFile = (src: string) => {
    try {
      ensureAmbiencePlaying();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      }
      const audio = new Audio(src);
      audioRef.current = audio;
      setIsPlayingAudio(true);
      audio.onended = () => setIsPlayingAudio(false);
      audio.onerror = () => setIsPlayingAudio(false);
      void audio.play().catch(() => {
        setIsPlayingAudio(false);
      });
    } catch {
      setIsPlayingAudio(false);
    }
  };

  // Background Parisian midnight terrace ambience loop
  useEffect(() => {
    const bg = new Audio('./audio/ambience_paris_night.mp3');
    bg.loop = true;
    bg.volume = 0.3;
    ambienceRef.current = bg;
    if (ambienceOn) {
      void bg.play().catch(() => {});
    }
    return () => {
      bg.pause();
      ambienceRef.current = null;
    };
  }, []);

  useEffect(() => {
    const bg = ambienceRef.current;
    if (!bg) return;
    if (ambienceOn) {
      bg.volume = isPlayingAudio ? 0.14 : 0.3;
      if (bg.paused) {
        void bg.play().catch(() => {});
      }
    } else {
      bg.pause();
    }
  }, [ambienceOn, isPlayingAudio]);

  // Preload portraits & play current audio clip on turn/reaction change
  useEffect(() => {
    Object.values(character.portraits).forEach((src) => {
      const img = new Image();
      img.src = src;
    });
  }, [character]);

  useEffect(() => {
    const delayMs = hasPlayedIntroRef.current ? 0 : 700;
    hasPlayedIntroRef.current = true;

    const timer = window.setTimeout(() => {
      playAudioFile(activeAudio);
    }, delayMs);

    return () => {
      window.clearTimeout(timer);
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [activeAudio]);

  const handlePeekHint = () => {
    ensureAmbiencePlaying();
    if (hintRevealed || selectedOption) return;
    setHintRevealed(true);
    setChemistry((prev) => Math.max(0, prev - 5));
    trackEvent('hint_peeked', { character: character.id, turn: currentTurn.turnNumber });
  };

  const handleSelectOption = (option: ReplyOption) => {
    ensureAmbiencePlaying();
    if (selectedOption) return;
    const nextChem = Math.max(0, Math.min(100, chemistry + option.chemistryDelta));
    setChemistry(nextChem);
    setSelectedOption(option);
    setDeltaBanner(option.chemistryDelta);

    setTakeaways((prev) => [
      ...prev,
      {
        phrase: pickByPronoun(pronoun, option.takeawayPhrase, option.takeawayPhraseF),
        meaning: option.takeawayMeaning,
        vibeTag: option.vibeTag,
      },
    ]);

    trackEvent('reply_selected', {
      character: character.id,
      turn: currentTurn.turnNumber,
      vibe: option.vibeTag,
      delta: option.chemistryDelta,
    });
  };

  const handleNext = () => {
    if (!selectedOption) return;

    const triggeredEarlyGhost =
      Boolean(selectedOption.fatalIck) || chemistry <= 12;
    const isLastTurn = turnIndex >= character.turns.length - 1;

    if (triggeredEarlyGhost || isLastTurn) {
      let outcomeId: 'invited' | 'borderline' | 'ghosted' = 'borderline';
      if (triggeredEarlyGhost || chemistry < 45) {
        outcomeId = 'ghosted';
      } else if (chemistry >= 75) {
        outcomeId = 'invited';
      }

      onComplete({
        chemistry,
        outcomeId,
        takeaways,
        historyCount: turnIndex + 1,
      });
      return;
    }

    setSelectedOption(null);
    setHintRevealed(false);
    setDeltaBanner(null);
    setTurnIndex((prev) => prev + 1);
  };

  const chemistryColor =
    chemistry >= 70
      ? 'from-emerald-400 to-teal-300'
      : chemistry >= 40
        ? 'from-rose-500 to-amber-400'
        : 'from-rose-600 to-slate-500';

  return (
    <div className="flex flex-col min-h-full relative bg-[#09080d]">
      {/* Portrait Hero Stage */}
      <div className="relative h-[430px] sm:h-[460px] w-full overflow-hidden bg-stone-950 shrink-0">
        <img
          key={activePortrait}
          src={activePortrait}
          alt={character.name}
          className="w-full h-full object-cover object-top transition-opacity duration-300"
        />

        {/* Top & Bottom Gradients */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-[#09080d]" />

        {/* Top HUD */}
        <div className="absolute top-0 inset-x-0 p-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="w-9 h-9 rounded-full bg-black/55 backdrop-blur-md border border-white/15 flex items-center justify-center text-stone-200 hover:bg-black/80 transition cursor-pointer"
            aria-label="Back to character select"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          {/* Chemistry Meter */}
          <div className="flex-1 max-w-[210px] bg-black/55 backdrop-blur-md border border-white/15 rounded-full px-3 py-1.5">
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider mb-1">
              <span className="flex items-center gap-1 text-stone-300">
                <Flame className="w-3 h-3 text-rose-400" />
                Chemistry
              </span>
              <span className="text-white tabular-nums">
                {chemistry}%
                {deltaBanner !== null && (
                  <span
                    className={`ml-1.5 font-bold ${
                      deltaBanner >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {deltaBanner >= 0 ? `+${deltaBanner}` : deltaBanner}
                  </span>
                )}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
              <div
                className={`h-full rounded-full bg-gradient-to-r ${chemistryColor} transition-all duration-500`}
                style={{ width: `${chemistry}%` }}
              />
            </div>
          </div>

          {/* Turn Badge + Ambience Toggle */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAmbienceOn((prev) => !prev)}
              className={`w-8 h-8 rounded-full backdrop-blur-md border flex items-center justify-center transition cursor-pointer ${
                ambienceOn
                  ? 'bg-black/55 border-amber-400/35 text-amber-300 hover:bg-black/80'
                  : 'bg-black/55 border-white/15 text-stone-500 hover:text-stone-300'
              }`}
              aria-label={ambienceOn ? 'Mute terrace ambience' : 'Enable terrace ambience'}
              title={ambienceOn ? 'Terrace ambience on' : 'Terrace ambience muted'}
            >
              {ambienceOn ? <Music className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>
            <div className="px-3 py-1.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 text-xs font-semibold text-stone-200 tabular-nums">
              {currentTurn.turnNumber}/{character.turns.length}
            </div>
          </div>
        </div>

        {/* Character Name & Voice Note Bar */}
        <div className="absolute bottom-3 inset-x-4">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="font-serif-display text-2xl text-white drop-shadow">
                {character.name}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-[10px] uppercase tracking-wider text-stone-300">
                {activeMood === 'charmed'
                  ? 'Intrigued'
                  : activeMood === 'amused'
                    ? 'Amused'
                    : activeMood === 'unimpressed'
                      ? 'Icked'
                      : activeMood === 'ghosting'
                        ? 'Checking Out'
                        : 'Testing You'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => playAudioFile(activeAudio)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/65 hover:bg-black/85 backdrop-blur-md border border-white/20 text-xs font-medium text-white transition cursor-pointer"
            >
              {isPlayingAudio ? (
                <span className="flex items-end gap-0.5 h-3">
                  <span className="w-0.5 h-3 bg-rose-400 rounded-full animate-wave-bar" />
                  <span
                    className="w-0.5 h-3 bg-rose-400 rounded-full animate-wave-bar"
                    style={{ animationDelay: '0.15s' }}
                  />
                  <span
                    className="w-0.5 h-3 bg-rose-400 rounded-full animate-wave-bar"
                    style={{ animationDelay: '0.3s' }}
                  />
                </span>
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-rose-400" />
              )}
              <span>{isPlayingAudio ? 'Speaking' : 'Replay'}</span>
            </button>
          </div>

          {/* Speech Bubble */}
          <div className="rounded-2xl bg-stone-950/88 backdrop-blur-md border border-white/15 p-3.5 shadow-2xl">
            <p className="text-[16px] font-medium text-white leading-snug">
              “{activeLine}”
            </p>

            {/* Hidden English / Hint area */}
            {!selectedOption ? (
              <div className="mt-2.5 flex items-center justify-between gap-2">
                {hintRevealed ? (
                  <p className="text-xs text-amber-200/90 leading-snug">
                    <span className="font-semibold text-amber-300">Hint:</span>{' '}
                    {currentTurn.englishTranslation}
                  </p>
                ) : (
                  <p className="text-[11px] text-stone-400 italic leading-snug">
                    {currentTurn.contextHint}
                  </p>
                )}

                {!hintRevealed && (
                  <button
                    type="button"
                    onClick={handlePeekHint}
                    className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/8 hover:bg-white/15 border border-white/12 text-[11px] font-medium text-amber-300 transition cursor-pointer"
                  >
                    <Eye className="w-3 h-3" />
                    Peek (-5%)
                  </button>
                )}
              </div>
            ) : (
              <p className="text-xs text-stone-300 mt-1.5 italic">
                {selectedOption.reactionTranslation}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Interactive Deck */}
      <div className="flex-1 px-4 pt-3 pb-6 flex flex-col justify-between">
        {!selectedOption ? (
          <div className="space-y-2.5 animate-float-up">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] uppercase tracking-wider font-semibold text-stone-400">
                Choose your reply in French
              </span>
              <button
                type="button"
                onClick={() => {
                  trackEvent('mic_teaser_clicked', {
                    character: character.id,
                    turn: currentTurn.turnNumber,
                  });
                  onMicTeaserClick();
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-300/90 hover:text-rose-200 transition cursor-pointer"
              >
                <Mic className="w-3 h-3" />
                Freestyle Mic (Pro)
              </button>
            </div>

            {currentTurn.options.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => handleSelectOption(option)}
                className="w-full text-left px-4 py-3.5 rounded-xl bg-stone-900/90 hover:bg-stone-800/95 border border-white/12 hover:border-rose-400/50 text-sm font-medium text-stone-100 leading-snug transition-all active:scale-[0.985] cursor-pointer shadow-md"
              >
                {pickByPronoun(pronoun, option.text, option.textF)}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3 animate-float-up">
            {/* Street Subtext Micro-Lesson Card */}
            <div
              className={`rounded-2xl p-4 border ${
                selectedOption.chemistryDelta >= 0
                  ? 'bg-emerald-950/35 border-emerald-500/35'
                  : 'bg-rose-950/35 border-rose-500/35'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  Street Subtext
                </span>
                <span
                  className={`text-xs font-bold ${
                    selectedOption.chemistryDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {selectedOption.chemistryDelta >= 0
                    ? `+${selectedOption.chemistryDelta}% Chemistry`
                    : `${selectedOption.chemistryDelta}% Chemistry`}
                </span>
              </div>

              <p className="text-xs text-stone-200 leading-relaxed">
                {pickByPronoun(pronoun, selectedOption.subtextLesson, selectedOption.subtextLessonF)}
              </p>

              <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-white">
                  “{pickByPronoun(pronoun, selectedOption.takeawayPhrase, selectedOption.takeawayPhraseF)}”
                </span>
                <span className="text-stone-400 text-right">
                  {selectedOption.takeawayMeaning}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-stone-950 font-bold text-sm tracking-wide shadow-lg shadow-rose-500/20 transition cursor-pointer flex items-center justify-center gap-2"
            >
              {selectedOption.fatalIck || chemistry <= 12 ? (
                <>
                  <Zap className="w-4 h-4" />
                  See What Happened →
                </>
              ) : turnIndex >= character.turns.length - 1 ? (
                <>See Final Verdict →</>
              ) : (
                <>Next Move →</>
              )}
            </button>
          </div>
        )}

        {/* Footer tiny reset */}
        <div className="mt-3 flex items-center justify-between text-[11px] text-stone-500">
          <span>{character.accentVoiceLabel}</span>
          <button
            type="button"
            onClick={() => {
              setTurnIndex(0);
              setChemistry(INITIAL_CHEMISTRY);
              setSelectedOption(null);
              setHintRevealed(false);
              setDeltaBanner(null);
              setTakeaways([]);
            }}
            className="inline-flex items-center gap-1 hover:text-stone-300 transition cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            Restart
          </button>
        </div>
      </div>
    </div>
  );
}
