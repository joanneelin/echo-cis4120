import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, isConfigured } from './client';

/** The two seeded accounts, so each phone can sign in with one tap.
 *
 *  The password comes from .env, which is gitignored, so it is never written
 *  into a committed file. Note that EXPO_PUBLIC_ values are baked into the JS
 *  bundle: this keeps the password out of git, it does not make it secret.
 *  That is acceptable only because these are throwaway accounts holding no real
 *  data. Do not reuse the pattern for anything that matters. */
export const DEMO_ACCOUNTS = [
  { label: 'Joanne', email: 'joanne@echo.test', avatar: 'dog' },
  { label: 'Mia', email: 'mia@echo.test', avatar: 'cat' },
] as const;

/** Which drawn face belongs to a name. Kept here with the accounts so no
 *  screen has to decide, and so "you" is never drawn as a fixed person. */
export function avatarFor(name: string): 'dog' | 'cat' {
  return DEMO_ACCOUNTS.find((a) => a.label === name)?.avatar ?? 'dog';
}

const demoPassword = process.env.EXPO_PUBLIC_DEMO_PASSWORD;

export type AuthState = {
  session: Session | null;
  ready: boolean;
  error: string | null;
  signInAs: (email: string) => Promise<void>;
  signOut: () => Promise<void>;
};

export function useAuth(): AuthState {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(!isConfigured);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  return {
    session,
    ready,
    error,
    signInAs: async (email: string) => {
      setError(null);
      if (!supabase) return setError('No Supabase project configured. See SUPABASE_SETUP.md');
      if (!demoPassword) return setError('EXPO_PUBLIC_DEMO_PASSWORD is not set in .env');
      const { error: e } = await supabase.auth.signInWithPassword({ email, password: demoPassword });
      if (e) setError(e.message);
    },
    signOut: async () => { await supabase?.auth.signOut(); },
  };
}

/** Which of the two accounts is signed in, for the status bar label. */
export function whoAmI(session: Session | null): string {
  const email = session?.user?.email;
  return DEMO_ACCOUNTS.find((a) => a.email === email)?.label ?? 'nobody';
}

/** The other account. Used to label writing that is not yours: with two
 *  accounts the other one is simply whichever you are not signed in as. */
export function whoElse(session: Session | null): string {
  const email = session?.user?.email;
  return DEMO_ACCOUNTS.find((a) => a.email !== email)?.label ?? 'them';
}
