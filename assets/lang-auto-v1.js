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

  // W2073: share-card hardening. Crawlers and share-preview renderers must
  // never be bounced to another locale: a preview that lands on /en/ would
  // capture the English share card for a link that was shared in Chinese.
  const isBot = /facebookexternalhit|facebot|twitterbot|linkedinbot|whatsapp|slackbot|telegrambot|discordbot|pinterest|google-structured-data|lighthouse|inspection|bot|crawler|spider|preview|headless/i
    .test(navigator.userAgent || '');

  const current = localeFor(location.pathname) || 'zh-hans';
  let saved;
  try {
    saved = localStorage.getItem(key);
  } catch {}
  const hasSaved = locales.includes(saved);
  const target = hasSaved ? saved : detect();

  if (!isBot && target !== current) {
    if (hasSaved) {
      // A saved manual choice wins instantly, exactly as before.
      location.replace(paths[target]);
      return;
    }
    // First-visit detection: redirect only once the page is genuinely
    // being viewed — visibilityState 'visible' sustained for ~700ms.
    // Hidden/background snapshot renders (share previews) never fire,
    // and hiding the page before the delay elapses cancels the redirect.
    let timer = null;
    const arm = () => {
      if (timer !== null || document.visibilityState !== 'visible') return;
      timer = setTimeout(() => {
        timer = null;
        if (document.visibilityState === 'visible') {
          location.replace(paths[target]);
        }
      }, 700);
    };
    const disarm = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    };
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') arm();
      else disarm();
    });
    arm();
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
