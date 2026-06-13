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
  var filteredResources = [];
  var currentPage = 1;
  var perPage = 12;
  var activeCategory = 'all';
  var activeSort = 'default';
  var activeSearch = '';
  var isLoading = true;

  /* ============================================================
   * 2. DOM CACHE
   * ============================================================ */
  var DOM = {};

  function cacheDom() {
    DOM.loadingSpinner = document.getElementById('loading-spinner');
    DOM.categoryFilters = document.getElementById('category-filters');
    DOM.sortSelect = document.getElementById('sort-select');
    DOM.searchInput = document.getElementById('resources-search');
    DOM.resourcesGrid = document.getElementById('resources-grid');
    DOM.pagination = document.getElementById('pagination');
    DOM.resultsCount = document.getElementById('results-count');
    DOM.activeFilters = document.getElementById('active-filters');
  }

  /* ============================================================
   * 3. UTILITY FUNCTIONS
   * ============================================================ */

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

  function getQueryParams() {
    var params = {};
    var queryString = window.location.search.substring(1);
    if (!queryString) return params;
    var pairs = queryString.split('&');
    pairs.forEach(function (pair) {
      var parts = pair.split('=');
      var key = decodeURIComponent(parts[0] || '');
      var value = decodeURIComponent(parts[1] || '');
      if (key) params[key] = value;
    });
    return params;
  }

  /* ============================================================
   * 4. DATA LOADING
   * ============================================================ */

  function showLoading() {
    isLoading = true;
    if (DOM.loadingSpinner) {
      DOM.loadingSpinner.style.display = 'flex';
    }
    if (DOM.resourcesGrid) {
      DOM.resourcesGrid.innerHTML = '';
    }
    if (DOM.pagination) {
      DOM.pagination.innerHTML = '';
    }
    if (DOM.resultsCount) {
      DOM.resultsCount.textContent = '';
    }
  }

  function hideLoading() {
    isLoading = false;
    if (DOM.loadingSpinner) {
      DOM.loadingSpinner.style.display = 'none';
    }
  }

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
        console.error('Cyclops Resources: Error loading resources:', err);
        hideLoading();
        if (DOM.resourcesGrid) {
          DOM.resourcesGrid.innerHTML =
            '<div class="error-message"><i class="fas fa-exclamation-triangle"></i>' +
            '<p>Failed to load resources. Please refresh or try again later.</p>' +
            '<button class="btn btn-primary" onclick="location.reload()">Retry</button></div>';
        }
        throw err;
      });
  }

  /* ============================================================
   * 5. CATEGORY FILTER UI
   * ============================================================ */

  function renderCategoryFilters() {
    if (!DOM.categoryFilters) return;

    var html = '<button class="filter-btn' + (activeCategory === 'all' ? ' active' : '') + '" data-category="all">All</button>';

    CATEGORIES.forEach(function (cat) {
      html += '<button class="filter-btn' + (activeCategory === cat ? ' active' : '') + '" data-category="' + escapeHTML(cat) + '">' + escapeHTML(cat) + '</button>';
    });

    DOM.categoryFilters.innerHTML = html;

    DOM.categoryFilters.querySelectorAll('.filter-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var category = this.getAttribute('data-category');
        setCategoryFilter(category);
      });
    });
  }

  function setCategoryFilter(category) {
    activeCategory = category;
    currentPage = 1;
    updateCategoryButtons();
    applyFiltersAndRender();
    updateActiveFiltersUI();
    scrollToTop();
  }

  function updateCategoryButtons() {
    if (!DOM.categoryFilters) return;
    DOM.categoryFilters.querySelectorAll('.filter-btn').forEach(function (btn) {
      var cat = btn.getAttribute('data-category');
      if (cat === activeCategory) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  /* ============================================================
   * 6. SORT
   * ============================================================ */

  function initSort() {
    if (!DOM.sortSelect) return;
    DOM.sortSelect.addEventListener('change', function () {
      activeSort = this.value;
      currentPage = 1;
      applyFiltersAndRender();
      scrollToTop();
    });
  }

  function sortResources(data) {
    var sorted = data.slice();

    switch (activeSort) {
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
   * 7. SEARCH
   * ============================================================ */

  function initSearch() {
    if (!DOM.searchInput) return;

    var debouncedSearch = debounce(function () {
      activeSearch = DOM.searchInput.value.trim();
      currentPage = 1;
      applyFiltersAndRender();
      updateActiveFiltersUI();
      scrollToTop();
    }, 300);

    DOM.searchInput.addEventListener('input', debouncedSearch);

    DOM.searchInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        activeSearch = DOM.searchInput.value.trim();
        currentPage = 1;
        applyFiltersAndRender();
        updateActiveFiltersUI();
        scrollToTop();
      }
    });
  }

  /* ============================================================
   * 8. FILTERING PIPELINE
   * ============================================================ */

  function getFilteredAndSortedResources() {
    var result = resources.slice();

    if (activeCategory !== 'all') {
      result = result.filter(function (r) {
        return r.category === activeCategory;
      });
    }

    if (activeSearch) {
      var searchLower = activeSearch.toLowerCase();
      result = result.filter(function (r) {
        return (
          (r.title && r.title.toLowerCase().indexOf(searchLower) !== -1) ||
          (r.author && r.author.toLowerCase().indexOf(searchLower) !== -1) ||
          (r.description && r.description.toLowerCase().indexOf(searchLower) !== -1)
        );
      });
    }

    result = sortResources(result);

    return result;
  }

  /* ============================================================
   * 9. RENDER GRID
   * ============================================================ */

  function renderGrid(pageData) {
    if (!DOM.resourcesGrid) return;

    DOM.resourcesGrid.innerHTML = '';

    if (pageData.length === 0) {
      DOM.resourcesGrid.innerHTML =
        '<div class="no-results">' +
          '<i class="fas fa-search" style="font-size: 3rem; color: var(--text-muted, #666); margin-bottom: 1rem; display: block;"></i>' +
          '<h3>No resources found</h3>' +
          '<p>Try adjusting your filters or search terms.</p>' +
          '<button id="reset-resources-btn" class="btn btn-outline" style="margin-top: 0.5rem;">Clear All Filters</button>' +
        '</div>';

      var resetBtn = document.getElementById('reset-resources-btn');
      if (resetBtn) {
        resetBtn.addEventListener('click', resetAllFilters);
      }
      return;
    }

    pageData.forEach(function (resource, index) {
      var card = getResourceCardHTML(resource);
      var wrapper = document.createElement('div');
      wrapper.className = 'animate-on-scroll';
      wrapper.style.setProperty('--anim-delay', (index % 4) * 0.1 + 's');
      wrapper.innerHTML = card;
      DOM.resourcesGrid.appendChild(wrapper);
    });

    observeNewElements(DOM.resourcesGrid);
  }

  /* ============================================================
   * 10. PAGINATION
   * ============================================================ */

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
        renderCurrentPage();
        scrollToTop();
      });
    });
  }

  /* ============================================================
   * 11. RESULTS COUNT
   * ============================================================ */

  function renderResultsCount(total) {
    if (!DOM.resultsCount) return;

    if (total === 0) {
      DOM.resultsCount.textContent = 'No resources found';
      return;
    }

    var start = (currentPage - 1) * perPage + 1;
    var end = Math.min(currentPage * perPage, total);

    DOM.resultsCount.textContent = 'Showing ' + start + '\u2013' + end + ' of ' + total + ' resource' + (total !== 1 ? 's' : '');
  }

  /* ============================================================
   * 12. ACTIVE FILTERS UI
   * ============================================================ */

  function renderActiveFilters() {
    if (!DOM.activeFilters) return;

    var filters = [];

    if (activeCategory !== 'all') {
      filters.push({
        type: 'category',
        label: 'Category: ' + activeCategory
      });
    }

    if (activeSearch) {
      filters.push({
        type: 'search',
        label: 'Search: "' + activeSearch + '"'
      });
    }

    if (filters.length === 0) {
      DOM.activeFilters.innerHTML = '';
      DOM.activeFilters.style.display = 'none';
      return;
    }

    DOM.activeFilters.style.display = 'flex';

    var html = '<span class="active-filters-label">Active Filters:</span>';

    filters.forEach(function (filter) {
      html += '<span class="active-filter-tag">' +
        escapeHTML(filter.label) +
        '<button class="filter-remove-btn" data-filter-type="' + filter.type + '" aria-label="Remove ' + filter.label + '">' +
          '<i class="fas fa-times" aria-hidden="true"></i>' +
        '</button>' +
      '</span>';
    });

    html += '<button class="btn btn-sm btn-text clear-all-filters" id="clear-all-filters-btn">Clear All</button>';

    DOM.activeFilters.innerHTML = html;

    DOM.activeFilters.querySelectorAll('.filter-remove-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var type = this.getAttribute('data-filter-type');
        if (type === 'category') {
          activeCategory = 'all';
          updateCategoryButtons();
        } else if (type === 'search') {
          activeSearch = '';
          if (DOM.searchInput) DOM.searchInput.value = '';
        }
        currentPage = 1;
        applyFiltersAndRender();
        updateActiveFiltersUI();
      });
    });

    var clearAllBtn = document.getElementById('clear-all-filters-btn');
    if (clearAllBtn) {
      clearAllBtn.addEventListener('click', resetAllFilters);
    }
  }

  function updateActiveFiltersUI() {
    renderActiveFilters();
  }

  /* ============================================================
   * 13. APPLY FILTERS AND RENDER
   * ============================================================ */

  function applyFiltersAndRender() {
    filteredResources = getFilteredAndSortedResources();
    renderCurrentPage();
  }

  function renderCurrentPage() {
    var total = filteredResources.length;
    var totalPages = Math.ceil(total / perPage);

    if (currentPage > totalPages && totalPages > 0) {
      currentPage = totalPages;
    }

    var start = (currentPage - 1) * perPage;
    var end = Math.min(start + perPage, total);
    var pageData = filteredResources.slice(start, end);

    renderGrid(pageData);
    renderPagination(total);
    renderResultsCount(total);
  }

  /* ============================================================
   * 14. RESET FILTERS
   * ============================================================ */

  function resetAllFilters() {
    activeCategory = 'all';
    activeSort = 'default';
    activeSearch = '';
    currentPage = 1;

    if (DOM.searchInput) DOM.searchInput.value = '';
    if (DOM.sortSelect) DOM.sortSelect.value = 'default';

    updateCategoryButtons();
    applyFiltersAndRender();
    updateActiveFiltersUI();
  }

  /* ============================================================
   * 15. SCROLL TO TOP
   * ============================================================ */

  function scrollToTop() {
    var resourcesSection = document.getElementById('resources-section') ||
                           document.querySelector('.resources-section') ||
                           DOM.resourcesGrid;

    if (resourcesSection) {
      var headerOffset = 100;
      var elementPosition = resourcesSection.getBoundingClientRect().top;
      var offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({
        top: Math.max(0, offsetPosition),
        behavior: 'smooth'
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  /* ============================================================
   * 16. SCROLL ANIMATIONS
   * ============================================================ */

  function observeNewElements(container) {
    if (!container) return;
    var newElements = container.querySelectorAll('.animate-on-scroll:not(.observed)');
    if (newElements.length === 0) return;

    if ('IntersectionObserver' in window) {
      var observer =
        window.__resourcesObserver ||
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

      if (!window.__resourcesObserver) {
        window.__resourcesObserver = observer;
      }
    } else {
      newElements.forEach(function (el) {
        el.classList.add('visible');
      });
    }
  }

  /* ============================================================
   * 17. SET ACTIVE NAV LINK
   * ============================================================ */

  function setActiveNavLink() {
    var navLinks = document.querySelectorAll('.nav-link');
    var currentPath = window.location.pathname.split('/').pop() || 'index.html';

    navLinks.forEach(function (link) {
      var href = link.getAttribute('href');
      if (href === currentPath) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });
  }

  /* ============================================================
   * 18. INITIALIZATION
   * ============================================================ */

  function initResourcesPage() {
    cacheDom();

    if (!DOM.resourcesGrid) {
      return;
    }

    showLoading();

    var params = getQueryParams();
    if (params.category && CATEGORIES.indexOf(params.category) !== -1) {
      activeCategory = params.category;
    }

    renderCategoryFilters();
    initSort();
    initSearch();

    loadResources()
      .then(function () {
        hideLoading();
        setActiveNavLink();
        filteredResources = getFilteredAndSortedResources();
        renderCurrentPage();
        renderActiveFilters();
      })
      .catch(function () {
        hideLoading();
      });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initResourcesPage);
  } else {
    initResourcesPage();
  }

})();
