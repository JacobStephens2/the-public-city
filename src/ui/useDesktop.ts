import { useEffect, useState } from 'react';
import type {} from '../../desktop/src/bridge';

export interface Desktop {
  fullscreen: boolean;
  toggleFullscreen: () => void;
  quit: () => void;
  /** The demo stops here, so the title screen offers no later Era. */
  lastYear?: number;
}

/** The game's own window, when it runs as a desktop app. Null in a browser. */
export function useDesktop(): Desktop | null {
  const shell = window.publicCityDesktop;
  const [fullscreen, setFullscreen] = useState(false);
  useEffect(() => {
    if (!shell) return;
    // F11 and the window's own buttons change it too.
    const ask = () => void shell.isFullscreen().then(setFullscreen, () => {});
    ask();
    window.addEventListener('resize', ask);
    return () => window.removeEventListener('resize', ask);
  }, [shell]);
  if (!shell) return null;
  return {
    fullscreen,
    toggleFullscreen: () => void shell.setFullscreen(!fullscreen).then(setFullscreen, () => {}),
    quit: () => void shell.quit(),
    lastYear: shell.demo?.lastYear,
  };
}
