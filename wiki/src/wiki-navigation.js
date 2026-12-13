(() => {
  const routes = {
    explore: '',
    maps: 'map',
    skills: 'skills',
    items: 'item',
    mobs: 'monster',
    recipes: 'kreasi',
    guide: 'guide'
  };
  const files = {
    explore: 'index.html',
    maps: 'maps.html',
    skills: 'skills.html',
    items: 'index.html?view=items',
    mobs: 'monsters.html',
    recipes: 'database.html',
    guide: 'guide.html'
  };
  const legacy = {
    'index.html': 'explore',
    'maps.html': 'maps',
    'skills.html': 'skills',
    'monsters.html': 'mobs',
    'database.html': 'recipes',
    'guide.html': 'guide'
  };
  const web = location.protocol === 'https:' || location.protocol === 'http:';
  const hasPage = page => Object.prototype.hasOwnProperty.call(routes, page);
  const match = location.pathname.match(/^(.*\/wiki)(?:\/|$)/);
  const basePath = match ? match[1] + '/' : new URL('.', location.href).pathname;

  // Relative assets always belong to wiki/, including URLs with a trailing slash.
  if (web && match) {
    const base = document.createElement('base');
    base.href = basePath;
    document.head.prepend(base);
  }

  function read() {
    const requested = new URLSearchParams(location.search).get('view');
    let slug = location.pathname.startsWith(basePath)
      ? location.pathname.slice(basePath.length)
      : location.pathname === basePath.slice(0, -1) ? '' : null;
    if (slug === null) {
      return null;
    }
    slug = slug.replace(/\/+$/, '');
    if (slug === '' || slug === 'index.html') {
      return hasPage(requested) ? requested : 'explore';
    }
    const entry = Object.entries(routes).find(([, value]) => value === slug);
    return entry ? entry[0] : legacy[slug] || null;
  }

  function href(page) {
    return web ? basePath + routes[page] : files[page];
  }

  function write(page, options = {}) {
    if (!hasPage(page)) {
      return;
    }
    const url = new URL(location.href);
    if (web) {
      url.pathname = basePath + routes[page];
    }
    if (!options.preserveQuery) {
      url.search = '';
    }
    url.searchParams.delete('view');
    if (!web) {
      url.searchParams.set('view', page);
    }
    url.hash = '';
    const selection = options.selection && Object.keys(options.selection).length
      ? {...options.selection} : null;
    const state = {...(history.state || {}), cwPage: page, cwSelection: selection};
    if (options.replace || (url.href === location.href && !selection)) {
      history.replaceState(state, '', url.href);
    } else {
      history.pushState(state, '', url.href);
    }
  }

  window.NexiaWikiRoutes = {read, href, write, web, basePath};
})();
