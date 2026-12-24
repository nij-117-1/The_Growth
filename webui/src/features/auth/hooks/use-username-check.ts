/** Debounced username availability check: waits 400ms after typing stops. */

'use client';

import { useState, useEffect } from 'react';
import { checkUsernameAvailable } from '../actions/register';
import { usernameError } from '../lib/policy';

type UsernameStatus = 'idle' | 'checking' | 'available' | 'unavailable';

export function useUsernameCheck(username: string): UsernameStatus {
  // The answer is stored with the name it was for, so a late reply cannot label a newer name.
  const [answer, setAnswer] = useState<{ name: string; available: boolean | null } | null>(null);
  const valid = !usernameError(username);

  useEffect(() => {
    if (!valid) return;
    const timer = setTimeout(async () => {
      const { available } = await checkUsernameAvailable(username);
      setAnswer({ name: username, available });
    }, 400);
    return () => clearTimeout(timer);
  }, [username, valid]);

  if (!valid) return 'idle';
  if (answer?.name !== username) return 'checking';
  if (answer.available === null) return 'idle';
  return answer.available ? 'available' : 'unavailable';
}
