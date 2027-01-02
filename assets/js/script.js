const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');

if (navToggle && navLinks) {
  const closeNavigation = () => {
    navLinks.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  };
  navToggle.addEventListener('click', () => {
    const isOpen = navLinks.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });
  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', closeNavigation);
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && navLinks.classList.contains('open')) {
      closeNavigation();
      navToggle.focus();
    }
  });
  const closeOutside = (event) => {
    if (navLinks.classList.contains('open') &&
        !navLinks.contains(event.target) && !navToggle.contains(event.target)) {
      closeNavigation();
    }
  };
  document.addEventListener('click', closeOutside);
  document.addEventListener('focusin', closeOutside);
}

const searchOverlay = document.querySelector('[data-search-overlay]');
const searchDialog = searchOverlay?.querySelector('[role="dialog"]');
const searchInput = document.querySelector('#site-search-input');
const searchResults = document.querySelector('#site-search-results');
const searchOpenButtons = document.querySelectorAll('[data-search-open]');
const searchCloseButtons = document.querySelectorAll('[data-search-close]');

let searchIndex = null;
let searchIndexPromise = null;
let lastFocus = null;

const normalize = (value) => (value || '').toLowerCase().replace(/\s+/g, ' ').trim();

const getSearchIndexUrl = () => {
  const url = document.body?.dataset?.searchIndexUrl;
  return url && url.trim().length ? url : '/search.json';
};

const loadSearchIndex = async () => {
  if (searchIndex) {
    return searchIndex;
  }

  if (!searchIndexPromise) {
    searchIndexPromise = fetch(getSearchIndexUrl(), { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Search index request failed (${res.status})`);
        }
        return res.json();
      })
      .then((items) =>
        (Array.isArray(items) ? items : [])
          .map((item) => {
            const title = typeof item.title === 'string' ? item.title : '';
            const url = typeof item.url === 'string' ? item.url : '';
            const rawText = typeof item.content === 'string' ? item.content : '';
            return {
              href: url,
              edition: item.edition,
              direct: item.direct === true,
              title,
              rawText,
              text: normalize(rawText),
            };
          })
          .filter((item) => item.href && item.title)
      )
      .catch((err) => {
        console.warn('Search index failed to load', err);
        return [];
      })
      .finally(() => {
        searchIndexPromise = null;
      });
  }

  searchIndex = await searchIndexPromise;
  return searchIndex;
};

const makeSnippet = (rawText, queryTokens) => {
  const text = rawText.replace(/\s+/g, ' ').trim();
  const lower = text.toLowerCase();
  const firstToken = queryTokens.find((t) => t && lower.includes(t));
  if (!firstToken) {
    return text.slice(0, 140) + (text.length > 140 ? '...' : '');
  }
  const idx = lower.indexOf(firstToken);
  const start = Math.max(0, idx - 48);
  const end = Math.min(text.length, idx + 92);
  const prefix = start > 0 ? '...' : '';
  const suffix = end < text.length ? '...' : '';
  return `${prefix}${text.slice(start, end).trim()}${suffix}`;
};

const closeSearch = () => {
  if (!searchOverlay) {
    return;
  }
  searchOverlay.hidden = true;
  document.body.classList.remove('no-scroll');
  if (lastFocus && typeof lastFocus.focus === 'function') {
    lastFocus.focus();
  }
  lastFocus = null;
};

const renderSearchResults = (query) => {
  if (!searchResults) {
    return;
  }
  const q = normalize(query);
  if (!q) {
    searchResults.innerHTML =
      '<div class="search-empty">Type to search (or press / anywhere).</div>';
    return;
  }

  if (!searchIndex) {
    searchResults.innerHTML = '<div class="search-empty">Loading search index...</div>';
    loadSearchIndex().then(() => renderSearchResults(searchInput.value));
    return;
  }

  const currentEdition = document.body.dataset.edition === '2027';
  const tokens = q.split(' ').filter(Boolean);
  const scored = [];

  (searchIndex || []).forEach((item) => {
    if (item.direct && !currentEdition) return;
    const haystack = `${normalize(item.title)} ${item.text}`;
    const matchesAll = tokens.every((t) => haystack.includes(t));
    if (!matchesAll) {
      return;
    }

    let score = 0;
    tokens.forEach((t) => {
      if (normalize(item.title).includes(t)) {
        score += 8;
      }
      if (item.text.includes(t)) {
        score += 2;
      }
    });

    scored.push({
      ...item,
      score,
      snippet: item.direct ? item.rawText : makeSnippet(item.rawText, tokens),
    });
  });

  scored.sort((a, b) => b.score - a.score);
  const current = scored.filter((item) => item.edition !== 2026);
  const archived = scored.filter((item) => item.edition === 2026);
  const top = currentEdition ? current.slice(0, 10).concat(archived.slice(0, 10)) : scored.slice(0, 10);
  searchResults.innerHTML = '';

  if (!top.length) {
    searchResults.innerHTML =
      '<div class="search-empty">No results. Try different keywords.</div>';
    return;
  }

  let archiveGroup = null;
  top.forEach((item) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'search-result';

    const link = document.createElement('a');
    link.href = item.href;
    link.textContent = item.title;
    link.addEventListener('click', closeSearch);

    const snippet = document.createElement('p');
    snippet.textContent = item.snippet;

    wrapper.appendChild(link);
    wrapper.appendChild(snippet);
    if (currentEdition && item.edition === 2026) {
      if (!archiveGroup) {
        archiveGroup = document.createElement('details');
        archiveGroup.className = 'search-archive';
        const summary = document.createElement('summary');
        summary.textContent = '2026 archive';
        archiveGroup.appendChild(summary);
        searchResults.appendChild(archiveGroup);
      }
      archiveGroup.appendChild(wrapper);
    } else {
      searchResults.appendChild(wrapper);
    }
  });
};

const openSearch = () => {
  if (!searchDialog || !searchInput || !searchResults) {
    return;
  }
  lastFocus = document.activeElement;
  searchOverlay.hidden = false;
  document.body.classList.add('no-scroll');
  searchInput.value = '';
  searchResults.innerHTML = '<div class="search-empty">Loading search index...</div>';
  loadSearchIndex().then(() => renderSearchResults(searchInput.value));
  setTimeout(() => searchInput.focus(), 0);
};

if (searchDialog && searchInput && searchResults) {
  searchOpenButtons.forEach((btn) => btn.addEventListener('click', openSearch));
  searchCloseButtons.forEach((btn) => btn.addEventListener('click', closeSearch));
  searchInput.addEventListener('input', (e) => renderSearchResults(e.target.value));

  document.addEventListener('keydown', (e) => {
    const tagName = (e.target && e.target.tagName) || '';
    const isTypingTarget = ['INPUT', 'TEXTAREA'].includes(tagName);

    if (e.key === 'Tab' && !searchOverlay.hidden) {
      const controls = Array.from(searchDialog.querySelectorAll('button, input, summary, a[href]'))
        .filter((control) => control.getClientRects().length);
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (e.shiftKey && e.target === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && e.target === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    if (e.key === 'Escape' && !searchOverlay.hidden) {
      e.preventDefault();
      closeSearch();
      return;
    }

    if (isTypingTarget) {
      return;
    }

    if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      openSearch();
      return;
    }

    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      openSearch();
    }
  });
}

/* ===== Scroll Animations ===== */

const animatedElements = document.querySelectorAll('[data-animate]');
if (animatedElements.length) {
  const revealAnimatedElement = (el) => {
    el.classList.add('in-view');
  };

  const revealVisibleAnimatedElements = () => {
    animatedElements.forEach((el) => {
      if (el.classList.contains('in-view')) {
        return;
      }
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      if (rect.top < viewportHeight * 0.98 && rect.bottom > 0) {
        revealAnimatedElement(el);
      }
    });
  };

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            revealAnimatedElement(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01 }
    );

    animatedElements.forEach((el) => observer.observe(el));
  } else {
    animatedElements.forEach((el) => revealAnimatedElement(el));
  }

  revealVisibleAnimatedElements();
  window.addEventListener('load', revealVisibleAnimatedElements, { once: true });
  window.addEventListener('scroll', revealVisibleAnimatedElements, { passive: true });
  window.addEventListener('resize', revealVisibleAnimatedElements);
}

/* ===== Stagger Animation ===== */

const staggerContainers = document.querySelectorAll('[data-stagger]');
if (staggerContainers.length) {
  // Apply incremental transition-delay to each direct child
  staggerContainers.forEach((container) => {
    const children = container.querySelectorAll(':scope > *');
    children.forEach((child, i) => {
      child.style.transitionDelay = `${i * 80}ms`;
    });
  });

  // Observe stagger containers for viewport entry
  const staggerObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          staggerObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );

  staggerContainers.forEach((el) => staggerObserver.observe(el));
}

/* ===== Flip Cards ===== */

document.querySelectorAll('.flip-card').forEach((card) => {
  card.addEventListener('click', () => {
    card.classList.toggle('is-flipped');
  });
});

/* ===== Profile Cards ===== */

document.querySelectorAll('.profile-card[data-profile]').forEach((card) => {
  card.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      return;
    }
    const href = card.getAttribute('data-profile');
    if (href) {
      window.open(href, '_blank', 'noopener');
    }
  });
});

/* ===== Paper Filters ===== */

const paperFilters = document.querySelectorAll('[data-paper-filter]');
const paperItems = document.querySelectorAll('[data-paper-type]');

if (paperFilters.length && paperItems.length) {
  const applyPaperFilter = (filterValue) => {
    paperFilters.forEach((button) => {
      const isActive = button.dataset.paperFilter === filterValue;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });

    paperItems.forEach((item) => {
      const matches = filterValue === 'all' || item.dataset.paperType === filterValue;
      item.hidden = !matches;
    });
  };

  paperFilters.forEach((button) => {
    button.addEventListener('click', () => {
      applyPaperFilter(button.dataset.paperFilter || 'all');
    });
  });
}

/* ===== Countdown Timers ===== */

const countdownTargets = {
  submission: '2026-03-08T23:59:59-12:00',
  workshop: '2026-06-03T07:30:00-06:00',
};

const formatCountdown = (targetDate) => {
  const now = new Date();
  const target = new Date(targetDate);
  const diff = target - now;

  if (Number.isNaN(diff)) {
    return null;
  }
  if (diff < 0) {
    return 'Completed';
  }

  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m`;
};

const updateCountdowns = () => {
  Object.entries(countdownTargets).forEach(([key, date]) => {
    const el = document.querySelector(`[data-countdown="${key}"]`);
    const liveEl = document.querySelector(`[data-countdown-live="${key}"]`);
    if (!el) {
      return;
    }
    const formatted = formatCountdown(date);
    if (formatted && liveEl) {
      liveEl.textContent = formatted === 'Completed' ? 'Completed' : `| ${formatted}`;
    }
  });
};

// Initial update
updateCountdowns();
// Refresh every 60 seconds
setInterval(updateCountdowns, 60000);

/* ===== 2027 deadline: days left ===== */

document.querySelectorAll('[data-deadline]').forEach((el) => {
  const days = Math.ceil((new Date(el.dataset.deadline) - new Date()) / 86400000);
  if (Number.isNaN(days)) {
    return;
  }
  el.textContent = days > 0 ? `${days} ${days === 1 ? 'day' : 'days'} left` : 'Closed';
});

/* ===== Year menu: close on outside click or Escape ===== */

const yearMenu = document.querySelector('.years');

if (yearMenu) {
  document.addEventListener('click', (event) => {
    if (!yearMenu.contains(event.target)) {
      yearMenu.open = false;
    }
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && yearMenu.open) {
      yearMenu.open = false;
      yearMenu.querySelector('summary').focus();
    }
  });
}
