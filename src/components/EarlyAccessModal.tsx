import { useState } from 'react';
import { CheckCircle2, Lock, Sparkles, X } from 'lucide-react';
import { submitWaitlistEmail } from '../utils/analytics';

interface EarlyAccessModalProps {
  isOpen: boolean;
  triggerReason: string;
  characterId?: string;
  outcome?: string;
  onClose: () => void;
}

export function EarlyAccessModal({
  isOpen,
  triggerReason,
  characterId,
  outcome,
  onClose,
}: EarlyAccessModalProps) {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@') || !email.includes('.')) {
      setErrorMsg('Drop a valid email so we can send your 50% early-access code.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    await submitWaitlistEmail(email, { characterId, outcome });
    setSubmitting(false);
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-float-up">
      <div className="relative w-full max-w-[400px] rounded-3xl bg-[#121018] border border-white/15 p-6 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-stone-300 transition cursor-pointer"
          aria-label="Close modal"
        >
          <X className="w-4 h-4" />
        </button>

        {submitted ? (
          <div className="text-center py-4 space-y-3">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            </div>
            <h3 className="font-serif-display text-3xl text-white">You’re on the list.</h3>
            <p className="text-sm text-stone-300 leading-relaxed">
              Early access drops this week—you locked in{' '}
              <span className="text-amber-300 font-semibold">50% off ($4.50)</span> for all 15 Parisian dates
              and Live Freestyle Mic Mode.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 w-full py-3 rounded-xl bg-white text-stone-950 font-bold text-sm cursor-pointer"
            >
              Back to Paris
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[11px] font-semibold uppercase tracking-wider">
              <Lock className="w-3 h-3" />
              {triggerReason}
            </div>

            <div>
              <h3 className="font-serif-display text-3xl text-white leading-tight">
                Unlock All 15 Unfiltered Parisian Dates
              </h3>
              <p className="text-xs text-stone-300 mt-2 leading-relaxed">
                Includes <span className="text-white font-medium">After Hours in Montmartre</span>,{' '}
                <span className="text-white font-medium">The Ruthless Club Bouncer</span>,{' '}
                <span className="text-white font-medium">Running Into Your Ex</span>, and{' '}
                <span className="text-white font-medium">Live Freestyle Mic Mode</span>.
              </p>
            </div>

            <div className="rounded-xl bg-white/5 border border-white/10 p-3 flex items-center justify-between">
              <div>
                <p className="text-xs text-stone-400">Early Access Launch Pass</p>
                <p className="text-sm font-bold text-white">
                  $9 one-time <span className="text-amber-300 text-xs font-medium">(50% off for waitlist)</span>
                </p>
              </div>
              <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-2.5">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/15 focus:border-rose-400 outline-none text-sm text-white placeholder:text-stone-500"
                required
              />
              {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 hover:from-rose-400 hover:to-amber-400 text-stone-950 font-bold text-sm transition cursor-pointer disabled:opacity-60"
              >
                {submitting ? 'Saving spot...' : 'Get Early Access + 50% Off →'}
              </button>
            </form>

            <p className="text-[11px] text-center text-stone-500">
              No spam. Spanish & Danish packs coming next.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
