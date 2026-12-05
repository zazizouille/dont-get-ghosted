export type AnalyticsEventName =
  | 'game_started'
  | 'character_selected'
  | 'hint_peeked'
  | 'reply_selected'
  | 'mic_teaser_clicked'
  | 'round_completed'
  | 'share_clicked'
  | 'story_card_downloaded'
  | 'unlock_9_clicked'
  | 'waitlist_submitted';

export interface FunnelStats {
  events: Record<string, number>;
  waitlistEmails: string[];
}

const STORAGE_KEY = 'dgg_funnel_stats_v1';

declare global {
  interface Window {
    umami?: {
      track: (event: string, data?: Record<string, string | number | boolean>) => void;
    };
    gtag?: (
      command: 'event' | 'config' | 'js',
      targetOrEvent: string,
      params?: Record<string, string | number | boolean>
    ) => void;
  }
}

function readLocalStats(): FunnelStats {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as FunnelStats;
  } catch {
    // Ignore storage errors in private mode
  }
  return { events: {}, waitlistEmails: [] };
}

function writeLocalStats(stats: FunnelStats): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors in private mode
  }
}

export function trackEvent(
  event: AnalyticsEventName,
  payload?: Record<string, string | number | boolean>
): void {
  const stats = readLocalStats();
  stats.events[event] = (stats.events[event] ?? 0) + 1;
  writeLocalStats(stats);

  if (typeof window !== 'undefined') {
    window.umami?.track(event, payload);
    window.gtag?.('event', event, payload);
  }
}

export function getLocalFunnelStats(): FunnelStats {
  return readLocalStats();
}

const DEFAULT_WAITLIST_ENDPOINT = 'https://formspree.io/f/mljnejrg';

export async function submitWaitlistEmail(
  email: string,
  meta: { characterId?: string; outcome?: string }
): Promise<{ ok: boolean; mode: 'remote' | 'local' }> {
  const cleanEmail = email.trim().toLowerCase();
  const stats = readLocalStats();
  if (!stats.waitlistEmails.includes(cleanEmail)) {
    stats.waitlistEmails.push(cleanEmail);
    writeLocalStats(stats);
  }
  trackEvent('waitlist_submitted', {
    character: meta.characterId ?? 'unknown',
    outcome: meta.outcome ?? 'unknown',
  });

  const endpoint =
    (import.meta.env.VITE_WAITLIST_ENDPOINT as string | undefined)?.trim() ||
    DEFAULT_WAITLIST_ENDPOINT;
  if (!endpoint) {
    return { ok: true, mode: 'local' };
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        email: cleanEmail,
        character: meta.characterId,
        outcome: meta.outcome,
        source: 'dont-get-ghosted-mvp',
      }),
    });
    return { ok: res.ok, mode: 'remote' };
  } catch {
    return { ok: true, mode: 'local' };
  }
}
