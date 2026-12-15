import { useState, useEffect, type Dispatch, type SetStateAction } from 'react';

const DEFAULT_BREAKPOINT = 768;

export function useMobile(breakpoint: number = DEFAULT_BREAKPOINT): {
  isMobile: boolean;
  setIsMobile: Dispatch<SetStateAction<boolean>>;
} {
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);

    const handleChange = () => {
      setIsMobile(window.innerWidth < breakpoint);
    };

    handleChange();

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [breakpoint]);

  return { isMobile, setIsMobile };
}
