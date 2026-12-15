(() => {
  let preference;
  try {
    preference = localStorage.getItem('porterman-docs-theme');
  } catch {
    // The system preference is available when browser storage is disabled.
  }
  const theme = preference === 'light' || preference === 'dark' ? preference : 'system';
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.classList.toggle(
    'dark',
    theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches),
  );
})();
