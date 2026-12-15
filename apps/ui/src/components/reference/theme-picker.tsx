import { MoonIcon, SunIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

const storageKey = 'porterman-theme';
type Theme = 'system' | 'light' | 'dark';

export function ThemePicker() {
  const [theme, setTheme] = useState<Theme>(() => {
    const initial = document.documentElement.dataset.theme;
    return initial === 'light' || initial === 'dark' ? initial : 'system';
  });

  useEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const root = document.documentElement;

    function applyTheme() {
      root.dataset.theme = theme;
      root.classList.toggle('dark', theme === 'dark' || (theme === 'system' && system.matches));
    }

    applyTheme();
    if (theme === 'system') {
      system.addEventListener('change', applyTheme);
      return () => system.removeEventListener('change', applyTheme);
    }
  }, [theme]);

  function toggleTheme() {
    const value = document.documentElement.classList.toggle('dark') ? 'dark' : 'light';
    setTheme(value);
    try {
      window.localStorage.setItem(storageKey, value);
    } catch {
      // The choice still applies to the current page.
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title="Toggle color theme"
      className="grid size-8 shrink-0 cursor-pointer place-items-center border bg-card/50 text-muted-foreground hover:bg-muted/40 hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary"
    >
      <SunIcon aria-hidden="true" className="pointer-events-none size-4 dark:hidden" />
      <MoonIcon aria-hidden="true" className="pointer-events-none hidden size-4 dark:block" />
      <span className="sr-only dark:hidden">Switch to dark mode</span>
      <span className="sr-only hidden dark:block">Switch to light mode</span>
    </button>
  );
}
