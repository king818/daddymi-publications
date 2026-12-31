(function () {
  const paths = {
    'zh-hans': '/voice-agent/',
    'zh-hant': '/zh-hant/voice-agent/',
    en: '/en/voice-agent/',
    ja: '/ja/voice-agent/',
    ko: '/ko/voice-agent/'
  };
  const locales = Object.keys(paths);
  const key = 'daddymi-lang';

  function localeFor(path) {
    if (path === '/zh-hans/voice-agent/') return 'zh-hans';
    return locales.find(locale => paths[locale] === path);
  }

  function detect() {
    for (const language of navigator.languages || []) {
      const tag = language.toLowerCase();
      if (/^zh-(tw|hk|mo|hant)(-|$)/.test(tag)) return 'zh-hant';
      const primary = tag.split('-')[0];
      if (primary === 'zh') return 'zh-hans';
      if (locales.includes(primary)) return primary;
    }
    return 'zh-hans';
  }

  const current = localeFor(location.pathname) || 'zh-hans';
  let saved;
  try {
    saved = localStorage.getItem(key);
  } catch {}
  const target = locales.includes(saved) ? saved : detect();
  if (target !== current) {
    location.replace(paths[target]);
    return;
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.langswitch a[href]').forEach(link => {
      const locale = localeFor(link.getAttribute('href'));
      if (!locale) return;
      link.addEventListener('click', () => {
        try {
          localStorage.setItem(key, locale);
        } catch {}
      });
    });
  });
})();
