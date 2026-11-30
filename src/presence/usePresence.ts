import { useEffect, useState } from 'react';

export function usePresence(atSpot: boolean) {
  const [themHere, setThemHere] = useState(false);
  const [told, setTold] = useState(false);

  useEffect(() => {
    if (!atSpot) {
      setThemHere(false);
      setTold(false);
    }
  }, [atSpot]);

  return {
    themHere,
    told,
    tellThem: () => setTold(true),
    arrive: () => setThemHere(true),
  };
}

export type Presence = ReturnType<typeof usePresence>;
