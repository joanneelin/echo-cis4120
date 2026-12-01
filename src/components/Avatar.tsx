import React from 'react';
import { Dog, Cat } from './Icon';
import { avatarFor } from '../supabase/auth';

/** Somebody's avatar, chosen by who they are rather than by where on screen
 *  they happen to appear. Screens kept drawing the dog for "you", which meant
 *  the wrong face whenever the other account was signed in. */
export function Avatar({ name, width }: { name: string; width: number }) {
  return avatarFor(name) === 'cat' ? <Cat width={width} /> : <Dog width={width} />;
}
