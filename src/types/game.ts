export type MoodKey = 'base' | 'charmed' | 'amused' | 'unimpressed' | 'ghosting';

export type LanguageCode = 'fr' | 'es' | 'da';

export type PlayerPronoun = 'il' | 'elle';

export interface ReplyOption {
  id: string;
  /** Target language text shown on the tap button (default: il) */
  text: string;
  /** Optional feminine agreement variant when player selects elle */
  textF?: string;
  vibeTag: 'smooth' | 'textbook' | 'chaotic';
  /** Chemistry delta (-40 to +25) */
  chemistryDelta: number;
  /** Character expression immediately triggered by this choice */
  reactionMood: MoodKey;
  /** Character's spoken reply in the target language (default: il) */
  reactionLine: string;
  reactionLineF?: string;
  /** English translation of the character's reaction */
  reactionTranslation: string;
  /** Audio file path relative to public/ */
  reactionAudio: string;
  /** Optional feminine-agreement audio file when audibly different */
  reactionAudioF?: string;
  /** Punchy 1-line "Street Subtext" lesson explaining why this landed or bombed */
  subtextLesson: string;
  subtextLessonF?: string;
  /** Key phrase highlighted to remember */
  takeawayPhrase: string;
  takeawayPhraseF?: string;
  takeawayMeaning: string;
  /** If true and chemistry drops below threshold, triggers instant early ghosting */
  fatalIck?: boolean;
}

export interface Turn {
  id: string;
  turnNumber: number;
  /** Character mood when asking/saying this turn's prompt */
  mood: MoodKey;
  /** Spoken line in the target language (default: il) */
  line: string;
  lineF?: string;
  /** Hidden by default; revealed via "Peek Hint (-5%)" */
  englishTranslation: string;
  /** Clue about tone/context if player needs help */
  contextHint: string;
  /** Audio file path relative to public/ */
  audio: string;
  audioF?: string;
  options: [ReplyOption, ReplyOption, ReplyOption];
}

export interface EndingOutcome {
  id: 'invited' | 'borderline' | 'ghosted';
  badge: string;
  title: string;
  verdictLine: string;
  verdictLineF?: string;
  verdictAudio: string;
  verdictAudioF?: string;
  /** Funny roast/summary printed on the shareable Verdict Card */
  crimeOrFlex: string;
  mood: MoodKey;
}

export interface CharacterScenario {
  id: string;
  language: LanguageCode;
  name: string;
  age: number;
  tagline: string;
  location: string;
  hookQuote: string;
  accentVoiceLabel: string;
  portraits: Record<MoodKey, string>;
  turns: Turn[];
  endings: {
    invited: EndingOutcome;
    borderline: EndingOutcome;
    ghosted: EndingOutcome;
  };
}

export interface LockedPackTeaser {
  id: string;
  title: string;
  languageLabel: string;
  flag: string;
  vibe: string;
  hook: string;
  accentGradient: string;
}

export interface LanguagePack {
  code: LanguageCode;
  label: string;
  nativeName: string;
  flag: string;
  characters: CharacterScenario[];
}

export function pickByPronoun<T>(pronoun: PlayerPronoun, maleVal: T, femaleVal?: T): T {
  return pronoun === 'elle' && femaleVal !== undefined ? femaleVal : maleVal;
}
