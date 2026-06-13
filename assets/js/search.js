(function () {
  'use strict';

  /* ============================================================
   * 0. CATEGORY CONFIGURATION
   * ============================================================ */
  var CATEGORIES = [
    'Ethical Hacking',
    'Cybersecurity',
    'Linux',
    'Networking',
    'Programming',
    'Web Security',
    'Mobile Security',
    'Cloud Security',
    'Digital Forensics',
    'Malware Analysis',
    'Reverse Engineering',
    'OSINT',
    'AI Security'
  ];

  var CATEGORY_COLORS = {
    'Ethical Hacking': '#ff4444',
    'Cybersecurity': '#00d4ff',
    'Linux': '#ff8800',
    'Networking': '#00ff88',
    'Programming': '#8b5cf6',
    'Web Security': '#ff6b35',
    'Mobile Security': '#e4405f',
    'Cloud Security': '#4285f4',
    'Digital Forensics': '#ffd700',
    'Malware Analysis': '#ff1744',
    'Reverse Engineering': '#7c4dff',
    'OSINT': '#00e676',
    'AI Security': '#ea80fc'
  };

  /* ============================================================
   * 1. STATE
   * ============================================================ */
  var resources = [];
  var currentPage = 1;
  var perPage = 12;
  var activeSort = 'relevance';
  var activeCategory = 'all';
  var currentQuery = '';
  var searchResults = [];
  var highlightedResults = [];
  var keyboardIndex = -1;
  var isDropdownOpen = false;

  /* ============================================================
   * 2. DOM CACHE
   * ============================================================ */
  var DOM = {};

  function cacheDom() {
    DOM.searchInput = document.getElementById('search-input');
    DOM.searchBtn = document.getElementById('search-btn');
    DOM.searchForm = document.getElementById('search-form');
    DOM.searchContainer = document.getElementById('search-container');
    DOM.searchStats = document.getElementById('search-stats');
    DOM.resultsGrid = document.getElementById('search-results-grid');
    DOM.pagination = document.getElementById('search-pagination');
    DOM.sortSelect = document.getElementById('sort-select');
    DOM.categoryFilter = document.getElementById('category-filter');
    DOM.noResults = document.getElementById('no-results');
    DOM.heroSearch = document.getElementById('hero-search');
    DOM.heroSearchInput = document.getElementById('hero-search-input');
    DOM.heroCategoryFilter = document.getElementById('hero-category-filter');
  }

  /* ============================================================
   * 3. UTILITY FUNCTIONS
   * ============================================================ */

  function escapeHTML(str) {
    if (!str) return '';
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  function formatNumber(num) {
    if (num === undefined || num === null) return '0';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function debounce(fn, delay) {
    var timer = null;
    return function () {
      var context = this;
      var args = arguments;
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        fn.apply(context, args);
        timer = null;
      }, delay);
    };
  }

  function truncateText(text, maxLength) {
    if (!text || typeof text !== 'string') return '';
    if (text.length <= maxLength) return text;
    var truncated = text.substring(0, maxLength);
    var lastSpace = truncated.lastIndexOf(' ');
    if (lastSpace > 0) {
      return truncated.substring(0, lastSpace) + '...';
    }
    return truncated + '...';
  }

  function getCategoryBadgeHTML(category) {
    var color = CATEGORY_COLORS[category] || '#888';
    return '<span class="category-badge" style="--badge-color: ' + color + '">' + escapeHTML(category) + '</span>';
  }

  function getStarRatingHTML(rating) {
    var full = Math.floor(rating);
    var half = rating % 1 >= 0.5 ? 1 : 0;
    var empty = 5 - full - half;
    var html = '<div class="star-rating" aria-label="Rating: ' + rating + ' out of 5">';
    for (var i = 0; i < full; i++) {
      html += '<i class="fas fa-star" aria-hidden="true"></i>';
    }
    if (half) {
      html += '<i class="fas fa-star-half-alt" aria-hidden="true"></i>';
    }
    for (var j = 0; j < empty; j++) {
      html += '<i class="far fa-star" aria-hidden="true"></i>';
    }
    html += '<span class="rating-value">' + rating.toFixed(1) + '</span>';
    html += '</div>';
    return html;
  }

  function getResourceCardHTML(resource) {
    var truncatedDesc = truncateText(resource.description, 120);
    var badge = getCategoryBadgeHTML(resource.category);
    var stars = getStarRatingHTML(resource.rating);
    var coverImg = resource.cover || 'assets/img/default-cover.jpg';

    return '<article class="resource-card" data-id="' + resource.id + '" data-category="' + escapeHTML(resource.category) + '" data-year="' + resource.year + '">' +
      '<div class="card-cover">' +
        '<img src="' + coverImg + '" alt="' + escapeHTML(resource.title) + '" loading="lazy" onerror="this.src=\'assets/img/default-cover.jpg\'">' +
        '<div class="card-overlay">' +
          '<a href="' + (resource.readUrl || '#') + '" class="btn btn-sm btn-primary" aria-label="Read ' + escapeHTML(resource.title) + '">' +
            '<i class="fas fa-book-open"></i> Read' +
          '</a>' +
          '<a href="' + (resource.downloadUrl || '#') + '" class="btn btn-sm btn-secondary" aria-label="Download ' + escapeHTML(resource.title) + '">' +
            '<i class="fas fa-download"></i> Download' +
          '</a>' +
        '</div>' +
      '</div>' +
      '<div class="card-body">' +
        '<div class="card-category">' + badge + '</div>' +
        '<h3 class="card-title">' +
          '<a href="resource.html?id=' + resource.id + '">' + escapeHTML(resource.title) + '</a>' +
        '</h3>' +
        '<p class="card-author"><i class="fas fa-user" aria-hidden="true"></i> ' + escapeHTML(resource.author) + '</p>' +
        '<p class="card-description">' + escapeHTML(truncatedDesc) + '</p>' +
        '<div class="card-meta">' +
          '<span class="meta-year"><i class="fas fa-calendar-alt" aria-hidden="true"></i> ' + resource.year + '</span>' +
          '<span class="meta-pages"><i class="fas fa-file-alt" aria-hidden="true"></i> ' + (resource.pages || 'N/A') + ' pages</span>' +
          '<span class="meta-downloads"><i class="fas fa-download" aria-hidden="true"></i> ' + formatNumber(resource.downloads) + '</span>' +
        '</div>' +
        '<div class="card-rating">' + stars + '</div>' +
      '</div>' +
    '</article>';
  }

  function getQueryParams() {
    var params = {};
    var queryString = window.location.search.substring(1);
    if (!queryString) return params;
    var pairs = queryString.split('&');
    for (var i = 0; i < pairs.length; i++) {
      var parts = pairs[i].split('=');
      var key = decodeURIComponent(parts[0] || '');
      var value = decodeURIComponent(parts[1] || '');
      if (key) params[key] = value;
    }
    return params;
  }

  function getPageName() {
    var path = window.location.pathname.split('/').pop() || 'index.html';
    if (path === '' || path === '/') path = 'index.html';
    return path;
  }

  function highlightMatches(text, query) {
    if (!text || !query) return escapeHTML(text);
    var escaped = escapeHTML(text);
    var words = query.trim().split(/\s+/).filter(function (w) { return w.length > 0; });
    if (words.length === 0) return escaped;

    var pattern = words.map(function (w) {
      return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('|');

    var regex = new RegExp('(' + pattern + ')', 'gi');
    return escaped.replace(regex, '<mark>$1</mark>');
  }

  function observeNewElements(container) {
    if (!container) return;
    var newElements = container.querySelectorAll('.animate-on-scroll:not(.observed)');
    if (newElements.length === 0) return;

    if ('IntersectionObserver' in window) {
      var observer =
        window.__searchObserver ||
        new IntersectionObserver(
          function (entries) {
            entries.forEach(function (entry) {
              if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
              }
            });
          },
          { threshold: 0.15, rootMargin: '0px 0px -50px 0px' }
        );

      newElements.forEach(function (el) {
        el.classList.add('observed');
        observer.observe(el);
      });

      if (!window.__searchObserver) {
        window.__searchObserver = observer;
      }
    } else {
      newElements.forEach(function (el) {
        el.classList.add('visible');
      });
    }
  }

  /* ============================================================
   * 4. DATA LOADING
   * ============================================================ */

  function loadResources() {
    return fetch('data/resources.json')
      .then(function (response) {
        if (!response.ok) {
          throw new Error('Failed to load resources: HTTP ' + response.status);
        }
        return response.json();
      })
      .then(function (data) {
        if (!data || !Array.isArray(data.resources)) {
          throw new Error('Invalid data format: "resources" array not found');
        }
        resources = data.resources;
        return resources;
      })
      .catch(function (err) {
        console.error('Cyclops Search: Error loading resources:', err);
        throw err;
      });
  }

  /* ============================================================
   * 5. SEARCH CORE
   * ============================================================ */

  function performSearch(query, category) {
    if (!query || !query.trim()) {
      return [];
    }

    var queryLower = query.trim().toLowerCase();
    var terms = queryLower.split(/\s+/).filter(function (t) { return t.length > 0; });

    var results = resources.slice();

    if (category && category !== 'all') {
      results = results.filter(function (r) {
        return r.category === category;
      });
    }

    results = results.filter(function (r) {
      return terms.some(function (term) {
        return (
          (r.title && r.title.toLowerCase().indexOf(term) !== -1) ||
          (r.author && r.author.toLowerCase().indexOf(term) !== -1) ||
          (r.description && r.description.toLowerCase().indexOf(term) !== -1)
        );
      });
    });

    results = results.map(function (r) {
      var score = 0;
      terms.forEach(function (term) {
        if (r.title && r.title.toLowerCase().indexOf(term) !== -1) {
          score += 10;
        }
        if (r.author && r.author.toLowerCase().indexOf(term) !== -1) {
          score += 5;
        }
        if (r.description && r.description.toLowerCase().indexOf(term) !== -1) {
          score += 1;
        }
      });
      r._searchScore = score;
      return r;
    });

    results.sort(function (a, b) {
      return b._searchScore - a._searchScore;
    });

    return results;
  }

  function sortResults(results, sortKey) {
    var sorted = results.slice();

    switch (sortKey) {
      case 'title-asc':
        sorted.sort(function (a, b) {
          return (a.title || '').localeCompare(b.title);
        });
        break;
      case 'title-desc':
        sorted.sort(function (a, b) {
          return (b.title || '').localeCompare(a.title);
        });
        break;
      case 'year-desc':
        sorted.sort(function (a, b) {
          return (b.year || 0) - (a.year || 0);
        });
        break;
      case 'year-asc':
        sorted.sort(function (a, b) {
          return (a.year || 0) - (b.year || 0);
        });
        break;
      case 'rating-desc':
        sorted.sort(function (a, b) {
          return (b.rating || 0) - (a.rating || 0);
        });
        break;
      case 'downloads-desc':
        sorted.sort(function (a, b) {
          return (b.downloads || 0) - (a.downloads || 0);
        });
        break;
      default:
        break;
    }

    return sorted;
  }

  /* ============================================================
   * 6. HOMEPAGE LIVE SEARCH DROPDOWN
   * ============================================================ */

  var dropdownEl = null;
  var activeIndex = -1;

  function createDropdown() {
    if (dropdownEl) return;

    dropdownEl = document.createElement('div');
    dropdownEl.className = 'search-dropdown';
    dropdownEl.id = 'search-dropdown';
    dropdownEl.setAttribute('role', 'listbox');
    dropdownEl.setAttribute('aria-label', 'Search suggestions');
    dropdownEl.style.display = 'none';

    var searchWrapper = DOM.heroSearchInput ? DOM.heroSearchInput.parentNode : null;
    if (searchWrapper) {
      searchWrapper.style.position = 'relative';
      searchWrapper.appendChild(dropdownEl);
    } else if (DOM.heroSearch) {
      DOM.heroSearch.appendChild(dropdownEl);
    }
  }

  function renderDropdownResults(results, query) {
    if (!dropdownEl) return;

    if (results.length === 0) {
      dropdownEl.innerHTML =
        '<div class="dropdown-empty">' +
          '<i class="fas fa-search" aria-hidden="true"></i>' +
          '<span>No results found for "' + escapeHTML(query) + '"</span>' +
        '</div>';
      dropdownEl.style.display = 'block';
      isDropdownOpen = true;
      return;
    }

    var topResults = results.slice(0, 5);
    var html = '<ul class="dropdown-results">';

    topResults.forEach(function (r, index) {
      var coverImg = r.cover || 'assets/img/default-cover.jpg';
      var badge = getCategoryBadgeHTML(r.category);
      var stars = getStarRatingHTML(r.rating);
      var highlightedTitle = highlightMatches(r.title, query);

      html += '<li class="dropdown-item" role="option" data-index="' + index + '" data-id="' + r.id + '" tabindex="-1">' +
        '<div class="dropdown-item-cover">' +
          '<img src="' + coverImg + '" alt="' + escapeHTML(r.title) + '" loading="lazy" onerror="this.src=\'assets/img/default-cover.jpg\'">' +
        '</div>' +
        '<div class="dropdown-item-info">' +
          '<div class="dropdown-item-title">' + highlightedTitle + '</div>' +
          '<div class="dropdown-item-author"><i class="fas fa-user" aria-hidden="true"></i> ' + escapeHTML(r.author) + '</div>' +
          '<div class="dropdown-item-meta">' +
            badge +
            '<span class="dropdown-item-rating">' + stars + '</span>' +
          '</div>' +
        '</div>' +
      '</li>';
    });

    html += '</ul>';

    html += '<div class="dropdown-footer">' +
      '<a href="search.html?q=' + encodeURIComponent(query) + '" class="dropdown-see-all">' +
        '<i class="fas fa-arrow-right" aria-hidden="true"></i> See all results (' + results.length + ')' +
      '</a>' +
    '</div>';

    dropdownEl.innerHTML = html;
    dropdownEl.style.display = 'block';
    isDropdownOpen = true;
    activeIndex = -1;

    var items = dropdownEl.querySelectorAll('.dropdown-item');
    for (var i = 0; i < items.length; i++) {
      items[i].addEventListener('click', function (e) {
        var id = parseInt(this.getAttribute('data-id'), 10);
        if (id) {
          window.location.href = 'resource.html?id=' + id;
        }
      });

      items[i].addEventListener('mouseenter', function () {
        var idx = parseInt(this.getAttribute('data-index'), 10);
        setActiveDropdownItem(idx);
      });
    }
  }

  function setActiveDropdownItem(index) {
    if (!dropdownEl) return;
    var items = dropdownEl.querySelectorAll('.dropdown-item');
    for (var i = 0; i < items.length; i++) {
      if (i === index) {
        items[i].classList.add('active');
        items[i].setAttribute('aria-selected', 'true');
      } else {
        items[i].classList.remove('active');
        items[i].removeAttribute('aria-selected');
      }
    }
    activeIndex = index;
  }

  function closeDropdown() {
    if (dropdownEl) {
      dropdownEl.style.display = 'none';
    }
    isDropdownOpen = false;
    activeIndex = -1;
    keyboardIndex = -1;
  }

  function handleKeyboardNavigation(e) {
    if (!isDropdownOpen || !dropdownEl) return;

    var items = dropdownEl.querySelectorAll('.dropdown-item');

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        var nextIndex = activeIndex < items.length - 1 ? activeIndex + 1 : 0;
        setActiveDropdownItem(nextIndex);
        ensureDropdownItemVisible(nextIndex);
        break;

      case 'ArrowUp':
        e.preventDefault();
        var prevIndex = activeIndex > 0 ? activeIndex - 1 : items.length - 1;
        setActiveDropdownItem(prevIndex);
        ensureDropdownItemVisible(prevIndex);
        break;

      case 'Enter':
        e.preventDefault();
        if (activeIndex >= 0 && items[activeIndex]) {
          var id = parseInt(items[activeIndex].getAttribute('data-id'), 10);
          if (id) {
            window.location.href = 'resource.html?id=' + id;
          }
        } else {
          var query = getActiveSearchQuery();
          if (query && query.trim()) {
            window.location.href = 'search.html?q=' + encodeURIComponent(query.trim());
          }
        }
        break;

      case 'Escape':
        e.preventDefault();
        closeDropdown();
        var input = DOM.heroSearchInput || DOM.searchInput;
        if (input) input.focus();
        break;

      default:
        break;
    }
  }

  function ensureDropdownItemVisible(index) {
    if (!dropdownEl) return;
    var items = dropdownEl.querySelectorAll('.dropdown-item');
    if (!items[index]) return;
    var container = dropdownEl;
    var item = items[index];
    var itemTop = item.offsetTop;
    var itemBottom = itemTop + item.offsetHeight;
    var scrollTop = container.scrollTop;
    var containerHeight = container.clientHeight;

    if (itemTop < scrollTop) {
      container.scrollTop = itemTop;
    } else if (itemBottom > scrollTop + containerHeight) {
      container.scrollTop = itemBottom - containerHeight;
    }
  }

  function getActiveSearchQuery() {
    var input = DOM.heroSearchInput || DOM.searchInput;
    return input ? input.value : '';
  }

  /* ============================================================
   * 7. HOMEPAGE LIVE SEARCH SETUP
   * ============================================================ */

  function initLiveSearch() {
    var searchInput = DOM.heroSearchInput;
    if (!searchInput) return;

    createDropdown();

    var debouncedSearch = debounce(function () {
      var query = searchInput.value.trim();
      if (query.length === 0) {
        closeDropdown();
        return;
      }

      var category = DOM.heroCategoryFilter ? DOM.heroCategoryFilter.value : 'all';
      var results = performSearch(query, category);
      renderDropdownResults(results, query);
    }, 300);

    searchInput.addEventListener('input', debouncedSearch);

    searchInput.addEventListener('focus', function () {
      var query = this.value.trim();
      if (query.length > 0) {
        var category = DOM.heroCategoryFilter ? DOM.heroCategoryFilter.value : 'all';
        var results = performSearch(query, category);
        renderDropdownResults(results, query);
      }
    });

    searchInput.addEventListener('keydown', handleKeyboardNavigation);

    if (DOM.heroCategoryFilter) {
      DOM.heroCategoryFilter.addEventListener('change', function () {
        var query = searchInput.value.trim();
        if (query.length > 0) {
          var results = performSearch(query, this.value);
          renderDropdownResults(results, query);
        }
      });
    }

    document.addEventListener('click', function (e) {
      if (isDropdownOpen && dropdownEl) {
        var searchArea = DOM.heroSearch || DOM.searchContainer || searchInput.parentNode;
        if (searchArea && !searchArea.contains(e.target)) {
          closeDropdown();
        }
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && isDropdownOpen) {
        closeDropdown();
        searchInput.focus();
      }
    });
  }

  /* ============================================================
   * 8. SEARCH RESULTS PAGE
   * ============================================================ */

  function renderResultsGrid(data, query) {
    if (!DOM.resultsGrid) return;

    DOM.resultsGrid.innerHTML = '';

    if (data.length === 0) {
      if (DOM.noResults) {
        DOM.noResults.style.display = 'block';
      }
      return;
    }

    if (DOM.noResults) {
      DOM.noResults.style.display = 'none';
    }

    data.forEach(function (resource, index) {
      var card = getHighlightedResourceCardHTML(resource, query);
      var wrapper = document.createElement('div');
      wrapper.className = 'animate-on-scroll';
      wrapper.style.setProperty('--anim-delay', (index % 4) * 0.1 + 's');
      wrapper.innerHTML = card;
      DOM.resultsGrid.appendChild(wrapper);
    });

    observeNewElements(DOM.resultsGrid);
  }

  function getHighlightedResourceCardHTML(resource, query) {
    var truncatedDesc = truncateText(resource.description, 120);
    var badge = getCategoryBadgeHTML(resource.category);
    var stars = getStarRatingHTML(resource.rating);
    var coverImg = resource.cover || 'assets/img/default-cover.jpg';
    var highlightedTitle = highlightMatches(resource.title, query);
    var highlightedAuthor = highlightMatches(resource.author, query);
    var highlightedDesc = highlightMatches(truncatedDesc, query);

    return '<article class="resource-card" data-id="' + resource.id + '" data-category="' + escapeHTML(resource.category) + '" data-year="' + resource.year + '">' +
      '<div class="card-cover">' +
        '<img src="' + coverImg + '" alt="' + escapeHTML(resource.title) + '" loading="lazy" onerror="this.src=\'assets/img/default-cover.jpg\'">' +
        '<div class="card-overlay">' +
          '<a href="' + (resource.readUrl || '#') + '" class="btn btn-sm btn-primary" aria-label="Read ' + escapeHTML(resource.title) + '">' +
            '<i class="fas fa-book-open"></i> Read' +
          '</a>' +
          '<a href="' + (resource.downloadUrl || '#') + '" class="btn btn-sm btn-secondary" aria-label="Download ' + escapeHTML(resource.title) + '">' +
            '<i class="fas fa-download"></i> Download' +
          '</a>' +
        '</div>' +
      '</div>' +
      '<div class="card-body">' +
        '<div class="card-category">' + badge + '</div>' +
        '<h3 class="card-title">' +
          '<a href="resource.html?id=' + resource.id + '">' + highlightedTitle + '</a>' +
        '</h3>' +
        '<p class="card-author"><i class="fas fa-user" aria-hidden="true"></i> ' + highlightedAuthor + '</p>' +
        '<p class="card-description">' + highlightedDesc + '</p>' +
        '<div class="card-meta">' +
          '<span class="meta-year"><i class="fas fa-calendar-alt" aria-hidden="true"></i> ' + resource.year + '</span>' +
          '<span class="meta-pages"><i class="fas fa-file-alt" aria-hidden="true"></i> ' + (resource.pages || 'N/A') + ' pages</span>' +
          '<span class="meta-downloads"><i class="fas fa-download" aria-hidden="true"></i> ' + formatNumber(resource.downloads) + '</span>' +
        '</div>' +
        '<div class="card-rating">' + stars + '</div>' +
      '</div>' +
    '</article>';
  }

  function renderSearchStats(count, query) {
    if (!DOM.searchStats) return;

    if (count === 0) {
      DOM.searchStats.textContent = 'No results found for "' + query + '"';
      return;
    }

    var start = (currentPage - 1) * perPage + 1;
    var end = Math.min(currentPage * perPage, count);
    var noun = count === 1 ? 'result' : 'results';

    DOM.searchStats.innerHTML = '' +
      '<span class="stats-count">' + count + ' ' + noun + '</span> found for ' +
      '<span class="stats-query">"' + escapeHTML(query) + '"</span>' +
      '<span class="stats-range"> (showing ' + start + '\u2013' + end + ')</span>';
  }

  function renderPagination(totalItems) {
    if (!DOM.pagination) return;

    var totalPages = Math.ceil(totalItems / perPage);
    if (totalPages <= 1) {
      DOM.pagination.innerHTML = '';
      return;
    }

    var html = '';

    html += '<button class="page-btn prev-btn" data-page="prev"' + (currentPage <= 1 ? ' disabled' : '') + ' aria-label="Previous page">' +
      '<i class="fas fa-chevron-left" aria-hidden="true"></i> Prev' +
    '</button>';

    var maxVisiblePages = 5;
    var startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
    var endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

    if (endPage - startPage + 1 < maxVisiblePages) {
      startPage = Math.max(1, endPage - maxVisiblePages + 1);
    }

    if (startPage > 1) {
      html += '<button class="page-btn" data-page="1" aria-label="Page 1">1</button>';
      if (startPage > 2) {
        html += '<span class="page-ellipsis" aria-hidden="true">...</span>';
      }
    }

    for (var p = startPage; p <= endPage; p++) {
      html += '<button class="page-btn' + (p === currentPage ? ' active' : '') + '" data-page="' + p + '" aria-label="Page ' + p + '"' + (p === currentPage ? ' aria-current="page"' : '') + '>' + p + '</button>';
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        html += '<span class="page-ellipsis" aria-hidden="true">...</span>';
      }
      html += '<button class="page-btn" data-page="' + totalPages + '" aria-label="Page ' + totalPages + '">' + totalPages + '</button>';
    }

    html += '<button class="page-btn next-btn" data-page="next"' + (currentPage >= totalPages ? ' disabled' : '') + ' aria-label="Next page">' +
      'Next <i class="fas fa-chevron-right" aria-hidden="true"></i>' +
    '</button>';

    DOM.pagination.innerHTML = html;

    DOM.pagination.querySelectorAll('.page-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var targetPage = this.getAttribute('data-page');
        if (targetPage === 'prev') {
          if (currentPage > 1) {
            currentPage--;
          }
        } else if (targetPage === 'next') {
          if (currentPage < totalPages) {
            currentPage++;
          }
        } else {
          currentPage = parseInt(targetPage, 10);
        }
        renderCurrentSearchPage();
        scrollToTop();
      });
    });
  }

  function renderNoResultsState(query) {
    if (!DOM.resultsGrid) return;

    DOM.resultsGrid.innerHTML = '';
    DOM.pagination.innerHTML = '';

    var suggestions = [];

    if (!query || !query.trim()) {
      suggestions = [
        'Try searching for a specific topic like "Linux", "Python", or "Networking"',
        'Browse resources by category using the filter above',
        'Check out our featured and popular resources on the homepage'
      ];
    } else {
      suggestions = [
        'Check your spelling and try again',
        'Use fewer or more general keywords',
        'Try searching by author name or category',
        'Browse resources by category using the filter above'
      ];
    }

    var html = '<div class="no-results">' +
      '<div class="no-results-icon"><i class="fas fa-search" aria-hidden="true"></i></div>' +
      '<h3>No results found</h3>';

    if (query && query.trim()) {
      html += '<p>No resources match your search for <strong>"' + escapeHTML(query.trim()) + '"</strong>.</p>';
    } else {
      html += '<p>No resources match your current filters.</p>';
    }

    html += '<div class="no-results-suggestions">' +
      '<h4>Suggestions:</h4>' +
      '<ul>';

    suggestions.forEach(function (s) {
      html += '<li>' + s + '</li>';
    });

    html += '</ul></div>';

    html += '<a href="index.html" class="btn btn-primary"><i class="fas fa-home" aria-hidden="true"></i> Back to Homepage</a>';

    html += '</div>';

    DOM.resultsGrid.innerHTML = html;
  }

  function scrollToTop() {
    var resultsSection = document.getElementById('search-section') ||
                         DOM.resultsGrid;

    if (resultsSection) {
      var headerOffset = 100;
      var elementPosition = resultsSection.getBoundingClientRect().top;
      var offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: 'smooth'
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function renderCurrentSearchPage() {
    var total = searchResults.length;
    var totalPages = Math.ceil(total / perPage);

    if (currentPage > totalPages && totalPages > 0) {
      currentPage = totalPages;
    }

    var start = (currentPage - 1) * perPage;
    var end = Math.min(start + perPage, total);
    var pageData = searchResults.slice(start, end);

    renderResultsGrid(pageData, currentQuery);
    renderPagination(total);
    renderSearchStats(total, currentQuery);

    if (total === 0) {
      renderNoResultsState(currentQuery);
    }

    if (DOM.sortSelect) {
      DOM.sortSelect.value = activeSort;
    }
  }

  /* ============================================================
   * 9. SEARCH RESULTS PAGE SETUP
   * ============================================================ */

  function initResultsPage() {
    var params = getQueryParams();
    var query = params.q || '';
    var category = params.category || 'all';

    currentQuery = query;

    if (DOM.searchInput) {
      DOM.searchInput.value = query;
    }

    if (DOM.searchBtn) {
      DOM.searchBtn.addEventListener('click', function (e) {
        e.preventDefault();
        executeSearch();
      });
    }

    if (DOM.searchForm) {
      DOM.searchForm.addEventListener('submit', function (e) {
        e.preventDefault();
        executeSearch();
      });
    }

    if (DOM.searchInput) {
      DOM.searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          executeSearch();
        }
      });
    }

    if (DOM.sortSelect) {
      DOM.sortSelect.addEventListener('change', function () {
        activeSort = this.value;
        currentPage = 1;
        applySortAndRender();
      });
    }

    if (DOM.categoryFilter) {
      DOM.categoryFilter.addEventListener('change', function () {
        activeCategory = this.value;
        currentPage = 1;
        executeSearch();
      });

      populateCategoryFilter();
      if (category !== 'all') {
        DOM.categoryFilter.value = category;
        activeCategory = category;
      }
    }

    if (query) {
      executeSearch();
    } else {
      renderSearchStats(0, '');
      if (DOM.noResults) {
        DOM.noResults.style.display = 'block';
      }
      if (DOM.resultsGrid) {
        DOM.resultsGrid.innerHTML = '';
      }
      if (DOM.pagination) {
        DOM.pagination.innerHTML = '';
      }
    }
  }

  function executeSearch() {
    var query = DOM.searchInput ? DOM.searchInput.value.trim() : currentQuery;
    currentQuery = query;

    var category = DOM.categoryFilter ? DOM.categoryFilter.value : activeCategory;
    activeCategory = category;

    var results = performSearch(query, category);
    searchResults = results;

    currentPage = 1;
    applySortAndRender();

    if (query && query.trim()) {
      var baseUrl = window.location.pathname.split('/').pop() || 'search.html';
      var newUrl = baseUrl + '?q=' + encodeURIComponent(query.trim());
      if (category !== 'all') {
        newUrl += '&category=' + encodeURIComponent(category);
      }
      var stateObj = { q: query, category: category };
      window.history.replaceState(stateObj, '', newUrl);
    }
  }

  function applySortAndRender() {
    searchResults = sortResults(searchResults, activeSort);
    renderCurrentSearchPage();
  }

  function populateCategoryFilter() {
    if (!DOM.categoryFilter) return;

    var html = '<option value="all">All Categories</option>';
    CATEGORIES.forEach(function (cat) {
      html += '<option value="' + escapeHTML(cat) + '">' + escapeHTML(cat) + '</option>';
    });
    DOM.categoryFilter.innerHTML = html;
  }

  /* ============================================================
   * 10. INITIALIZATION
   * ============================================================ */

  function init() {
    cacheDom();

    var page = getPageName();
    var isHomepage = (page === 'index.html' || page === '' || page === '/');
    var isSearchPage = (page === 'search.html');

    if (!isHomepage && !isSearchPage) return;

    loadResources()
      .then(function () {
        if (isHomepage) {
          initLiveSearch();
        }

        if (isSearchPage) {
          initResultsPage();
        }
      })
      .catch(function (err) {
        console.error('Cyclops Search: Initialization failed:', err);
        if (isSearchPage && DOM.resultsGrid) {
          DOM.resultsGrid.innerHTML =
            '<div class="error-message">' +
              '<i class="fas fa-exclamation-triangle" aria-hidden="true"></i>' +
              '<p>Failed to load resources. Please refresh or try again later.</p>' +
              '<button class="btn btn-primary" onclick="location.reload()">Retry</button>' +
            '</div>';
        }
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* ============================================================
   * 11. PUBLIC API
   * ============================================================ */

  window.CyclopsSearch = {
    performSearch: performSearch,
    sortResults: sortResults,
    highlightMatches: highlightMatches,
    resources: resources,
    searchResults: searchResults,
    currentQuery: currentQuery,
    executeSearch: executeSearch,
    closeDropdown: closeDropdown
  };

})();
