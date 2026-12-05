import { useEffect, useState } from 'react';
import { BarChart3, X } from 'lucide-react';
import { CharacterSelect } from './components/CharacterSelect';
import { EarlyAccessModal } from './components/EarlyAccessModal';
import { GameStage, type LearnedTakeaway } from './components/GameStage';
import { VerdictScreen } from './components/VerdictScreen';
import { frenchLanguagePack } from './data/frenchPack';
import type { CharacterScenario, PlayerPronoun } from './types/game';
import { getLocalFunnelStats, trackEvent } from './utils/analytics';

type ScreenState =
  | { view: 'select' }
  | { view: 'play'; character: CharacterScenario }
  | {
      view: 'verdict';
      character: CharacterScenario;
      chemistry: number;
      outcomeId: 'invited' | 'borderline' | 'ghosted';
      takeaways: LearnedTakeaway[];
    };

export function App() {
  const [screen, setScreen] = useState<ScreenState>({ view: 'select' });
  const [pronoun, setPronoun] = useState<PlayerPronoun>(() => {
    try {
      const saved = localStorage.getItem('dgg_pronoun');
      return saved === 'elle' ? 'elle' : 'il';
    } catch {
      return 'il';
    }
  });
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallReason, setPaywallReason] = useState('Early Access');
  const [statsOpen, setStatsOpen] = useState(false);

  useEffect(() => {
    trackEvent('game_started');
    const params = new URLSearchParams(window.location.search);
    if (params.get('stats') === '1') {
      setStatsOpen(true);
    }
  }, []);

  const handlePronounChange = (next: PlayerPronoun) => {
    setPronoun(next);
    try {
      localStorage.setItem('dgg_pronoun', next);
    } catch {
      // Ignore storage errors
    }
  };

  const handleSelectCharacter = (character: CharacterScenario) => {
    trackEvent('character_selected', { character: character.id });
    setScreen({ view: 'play', character });
  };

  const handleOpenPaywall = (reason: string) => {
    setPaywallReason(reason);
    setPaywallOpen(true);
  };

  const activeCharacter =
    screen.view === 'select' ? undefined : screen.character;
  const activeOutcome =
    screen.view === 'verdict' ? screen.outcomeId : undefined;

  const otherCharacter = (current: CharacterScenario) =>
    frenchLanguagePack.characters.find((c) => c.id !== current.id) ??
    frenchLanguagePack.characters[0];

  const stats = statsOpen ? getLocalFunnelStats() : null;

  return (
    <div className="min-h-screen w-full bg-[#050408] flex flex-col items-center justify-center sm:py-6">
      {/* Ambient midnight glow on desktop */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[520px] h-[520px] rounded-full bg-rose-500/10 blur-[120px]" />
        <div className="absolute bottom-[-10%] left-1/3 w-[420px] h-[420px] rounded-full bg-amber-500/8 blur-[120px]" />
      </div>

      {/* 9:16 Mobile-first container (looks native on phones & clean 9:16 recordings on desktop) */}
      <main className="relative z-10 w-full sm:max-w-[430px] min-h-screen sm:min-h-[780px] sm:max-h-[900px] sm:rounded-[32px] bg-[#09080d] sm:border sm:border-white/12 sm:shadow-2xl sm:shadow-black/80 overflow-y-auto flex flex-col">
        {screen.view === 'select' && (
          <CharacterSelect
            characters={frenchLanguagePack.characters}
            pronoun={pronoun}
            onPronounChange={handlePronounChange}
            onSelect={handleSelectCharacter}
          />
        )}

        {screen.view === 'play' && (
          <GameStage
            key={screen.character.id}
            character={screen.character}
            pronoun={pronoun}
            onBack={() => setScreen({ view: 'select' })}
            onMicTeaserClick={() => handleOpenPaywall('Freestyle Mic Mode (Pro)')}
            onComplete={(result) => {
              trackEvent('round_completed', {
                character: screen.character.id,
                outcome: result.outcomeId,
                chemistry: result.chemistry,
                turns: result.historyCount,
              });
              setScreen({
                view: 'verdict',
                character: screen.character,
                chemistry: result.chemistry,
                outcomeId: result.outcomeId,
                takeaways: result.takeaways,
              });
            }}
          />
        )}

        {screen.view === 'verdict' && (
          <VerdictScreen
            character={screen.character}
            otherCharacter={otherCharacter(screen.character)}
            pronoun={pronoun}
            chemistry={screen.chemistry}
            outcomeId={screen.outcomeId}
            takeaways={screen.takeaways}
            onRetry={() => setScreen({ view: 'play', character: screen.character })}
            onSwitchCharacter={(char) => {
              trackEvent('character_selected', { character: char.id });
              setScreen({ view: 'play', character: char });
            }}
            onOpenPaywall={handleOpenPaywall}
          />
        )}
      </main>

      {/* Subtle local analytics inspector toggle for founder testing */}
      <button
        type="button"
        onClick={() => setStatsOpen(true)}
        className="relative z-10 mt-3 mb-2 inline-flex items-center gap-1.5 text-[11px] text-stone-600 hover:text-stone-400 transition cursor-pointer"
      >
        <BarChart3 className="w-3 h-3" />
        Local Funnel Stats
      </button>

      <EarlyAccessModal
        isOpen={paywallOpen}
        triggerReason={paywallReason}
        characterId={activeCharacter?.id}
        outcome={activeOutcome}
        onClose={() => setPaywallOpen(false)}
      />

      {statsOpen && stats && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-[380px] rounded-2xl bg-[#121018] border border-white/15 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-amber-400" />
                Local Funnel Telemetry
              </h3>
              <button
                type="button"
                onClick={() => setStatsOpen(false)}
                className="text-stone-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5 text-xs">
              {Object.keys(stats.events).length === 0 ? (
                <p className="text-stone-400">No events recorded yet.</p>
              ) : (
                Object.entries(stats.events).map(([key, count]) => (
                  <div key={key} className="flex justify-between py-1 border-b border-white/8">
                    <span className="text-stone-300 font-mono">{key}</span>
                    <span className="text-white font-bold tabular-nums">{count}</span>
                  </div>
                ))
              )}
            </div>
            {stats.waitlistEmails.length > 0 && (
              <div className="pt-2">
                <p className="text-[11px] font-semibold text-amber-300 mb-1">
                  Captured Waitlist Emails ({stats.waitlistEmails.length})
                </p>
                <ul className="text-xs text-stone-300 space-y-1">
                  {stats.waitlistEmails.map((em) => (
                    <li key={em} className="font-mono">{em}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
