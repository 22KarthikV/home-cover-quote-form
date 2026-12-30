import { useEffect, useRef } from 'react';

/**
 * Moves focus to the new heading when the screen changes, so keyboard and screen reader users
 * know about it. The first screen is left alone. Put the returned ref around the screens.
 */
export function useHeadingFocus(screenName: string) {
  const container = useRef<HTMLDivElement>(null);
  const focusedScreen = useRef(screenName);
  useEffect(() => {
    if (focusedScreen.current === screenName) return;
    focusedScreen.current = screenName;
    container.current?.querySelector('h1')?.focus();
  }, [screenName]);
  return container;
}
