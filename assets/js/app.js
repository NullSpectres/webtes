/**
 * Cyclops Cyber Library - Main Application Script
 * ==============================================
 * A cybersecurity-themed educational resource library.
 * All data is loaded from data/resources.json (key: "resources").
 */

(function () {
  'use strict';

  /* ============================================================
   * 0. CATEGORY CONFIGURATION
   * ============================================================ */
  const CATEGORIES = [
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

  const CATEGORY_COLORS = {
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
  let resources = [];
  let currentPage = window.location.pathname.split('/').pop() || 'index.html';

  /* ============================================================
   * 2. DOM CACHE
   * ============================================================ */
  const DOM = {};

  function cacheDom() {
    DOM.body = document.body;
    DOM.loadingOverlay = document.getElementById('loading-overlay');
    DOM.backToTop = document.getElementById('back-to-top');
    DOM.navToggle = document.getElementById('nav-toggle');
    DOM.navMenu = document.getElementById('nav-menu');
    DOM.themeToggle = document.getElementById('theme-toggle');
    DOM.themeIcon = document.getElementById('theme-icon');

    DOM.featuredContainer = document.getElementById('featured-resources');
    DOM.latestContainer = document.getElementById('latest-resources');
    DOM.popularContainer = document.getElementById('popular-resources');
    DOM.categoriesStats = document.getElementById('categories-stats');
    DOM.relatedContainer = document.getElementById('related-resources');
    DOM.resourceDetailContainer = document.getElementById('resource-detail');

    DOM.yearFilter = document.getElementById('filter-year');
    DOM.categoryFilter = document.getElementById('filter-category');
    DOM.searchInput = document.getElementById('search-input');
    DOM.searchBtn = document.getElementById('search-btn');
    DOM.resultsContainer = document.getElementById('search-results');
    DOM.resultsCount = document.getElementById('results-count');
    DOM.clearFiltersBtn = document.getElementById('clear-filters');

    DOM.browseGrid = document.getElementById('browse-grid');
  }

  /* ============================================================
   * 3. UTILITY FUNCTIONS
   * ============================================================ */

  /**
   * 15. Truncate Text: Helper function to truncate descriptions.
   * @param {string} text - The text to truncate.
   * @param {number} maxLength - Maximum length before truncation.
   * @returns {string} Truncated text with ellipsis if needed.
   */
  function truncateText(text, maxLength) {
    if (!text || typeof text !== 'string') return '';
    if (text.length <= maxLength) return text;
    const truncated = text.substring(0, maxLength);
    const lastSpace = truncated.lastIndexOf(' ');
    if (lastSpace > 0) {
      return truncated.substring(0, lastSpace) + '...';
    }
    return truncated + '...';
  }

  /**
   * 14. Category Badge HTML: Generate colored category badge.
   * @param {string} category - The resource category.
   * @returns {string} HTML string for the badge.
   */
  function getCategoryBadgeHTML(category) {
    const color = CATEGORY_COLORS[category] || '#888';
    return `<span class="category-badge" style="--badge-color: ${color}">${category}</span>`;
  }

  /**
   * 12. Star Rating HTML Generation: Generate star rating HTML from numeric rating.
   * @param {number} rating - Rating value (e.g. 4.5).
   * @returns {string} HTML string with star icons.
   */
  function getStarRatingHTML(rating) {
    const full = Math.floor(rating);
    const half = rating % 1 >= 0.5 ? 1 : 0;
    const empty = 5 - full - half;
    let html = '<div class="star-rating" aria-label="Rating: ' + rating + ' out of 5">';
    for (let i = 0; i < full; i++) {
      html += '<i class="fas fa-star" aria-hidden="true"></i>';
    }
    if (half) {
      html += '<i class="fas fa-star-half-alt" aria-hidden="true"></i>';
    }
    for (let i = 0; i < empty; i++) {
      html += '<i class="far fa-star" aria-hidden="true"></i>';
    }
    html += '<span class="rating-value">' + rating.toFixed(1) + '</span>';
    html += '</div>';
    return html;
  }

  /**
   * 13. Resource Card HTML: Generate complete card HTML for a resource object.
   * @param {Object} resource - The resource data object.
   * @returns {string} HTML string for the resource card.
   */
  function getResourceCardHTML(resource) {
    const truncatedDesc = truncateText(resource.description, 120);
    const badge = getCategoryBadgeHTML(resource.category);
    const stars = getStarRatingHTML(resource.rating);
    const coverImg = resource.cover || 'assets/img/default-cover.jpg';

    return `
      <article class="resource-card" data-id="${resource.id}" data-category="${resource.category}" data-year="${resource.year}">
        <div class="card-cover">
          <img src="${coverImg}" alt="${escapeHTML(resource.title)}" loading="lazy" onerror="this.src='assets/img/default-cover.jpg'">
          <div class="card-overlay">
            <a href="${resource.readUrl || '#'}" class="btn btn-sm btn-primary" aria-label="Read ${escapeHTML(resource.title)}">
              <i class="fas fa-book-open"></i> Read
            </a>
            <a href="${resource.downloadUrl || '#'}" class="btn btn-sm btn-secondary" aria-label="Download ${escapeHTML(resource.title)}">
              <i class="fas fa-download"></i> Download
            </a>
          </div>
        </div>
        <div class="card-body">
          <div class="card-category">${badge}</div>
          <h3 class="card-title">
            <a href="resource.html?id=${resource.id}">${escapeHTML(resource.title)}</a>
          </h3>
          <p class="card-author"><i class="fas fa-user" aria-hidden="true"></i> ${escapeHTML(resource.author)}</p>
          <p class="card-description">${escapeHTML(truncatedDesc)}</p>
          <div class="card-meta">
            <span class="meta-year"><i class="fas fa-calendar-alt" aria-hidden="true"></i> ${resource.year}</span>
            <span class="meta-pages"><i class="fas fa-file-alt" aria-hidden="true"></i> ${resource.pages || 'N/A'} pages</span>
            <span class="meta-downloads"><i class="fas fa-download" aria-hidden="true"></i> ${formatNumber(resource.downloads)}</span>
          </div>
          <div class="card-rating">${stars}</div>
        </div>
      </article>
    `;
  }

  /**
   * Escape HTML special characters to prevent XSS.
   * @param {string} str - The string to escape.
   * @returns {string} Escaped string.
   */
  function escapeHTML(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  /**
   * Format large numbers with commas.
   * @param {number} num - The number to format.
   * @returns {string} Formatted number string.
   */
  function formatNumber(num) {
    if (num === undefined || num === null) return '0';
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /**
   * Get a resource by its ID.
   * @param {number} id - The resource ID.
   * @returns {Object|undefined} The resource object.
   */
  function getResourceById(id) {
    return resources.find(function (r) {
      return r.id === id;
    });
  }

  /**
   * Debounce utility to limit function call frequency.
   * @param {Function} fn - Function to debounce.
   * @param {number} delay - Delay in milliseconds.
   * @returns {Function} Debounced function.
   */
  function debounce(fn, delay) {
    let timer = null;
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

  /* ============================================================
   * 4. DATA LOADING
   * ============================================================ */

  /**
   * 5. Resources Data Load: Fetch from data/resources.json, parse the "resources" array.
   * @returns {Promise<Array>} Promise resolving to the resources array.
   */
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
        console.error('Cyclops Library: Error loading resources:', err);
        DOM.loadingOverlay.classList.add('error');
        var errorMsg = DOM.loadingOverlay.querySelector('.loading-message');
        if (errorMsg) {
          errorMsg.textContent = 'Failed to load resources. Please refresh or try again later.';
        }
        var spinner = DOM.loadingOverlay.querySelector('.spinner');
        if (spinner) spinner.style.display = 'none';
        throw err;
      });
  }

  /* ============================================================
   * 5. LOADING SCREEN
   * ============================================================ */

  /**
   * 4. Loading Screen: Show loading overlay, hide when resources loaded.
   */
  function showLoading() {
    if (DOM.loadingOverlay) {
      DOM.loadingOverlay.classList.remove('hidden', 'error');
      DOM.loadingOverlay.style.display = 'flex';
    }
  }

  function hideLoading() {
    if (DOM.loadingOverlay) {
      DOM.loadingOverlay.classList.add('hidden');
      setTimeout(function () {
        DOM.loadingOverlay.style.display = 'none';
        DOM.loadingOverlay.classList.remove('hidden');
      }, 400);
    }
  }

  /* ============================================================
   * 6. THEME TOGGLE
   * ============================================================ */

  /**
   * 2. Dark/Light Mode Toggle: Toggle .light-mode class on body, save to localStorage.
   */
  function initTheme() {
    var savedTheme = localStorage.getItem('cyclops-theme');
    if (savedTheme === 'light') {
      DOM.body.classList.add('light-mode');
      updateThemeIcon(true);
    } else {
      DOM.body.classList.remove('light-mode');
      updateThemeIcon(false);
    }
  }

  function toggleTheme() {
    var isLight = DOM.body.classList.toggle('light-mode');
    localStorage.setItem('cyclops-theme', isLight ? 'light' : 'dark');
    updateThemeIcon(isLight);
    animateThemeToggle();
  }

  function updateThemeIcon(isLight) {
    if (DOM.themeIcon) {
      DOM.themeIcon.className = isLight ? 'fas fa-sun' : 'fas fa-moon';
    }
  }

  function animateThemeToggle() {
    if (DOM.themeToggle) {
      DOM.themeToggle.classList.add('theme-toggle-animate');
      setTimeout(function () {
        DOM.themeToggle.classList.remove('theme-toggle-animate');
      }, 400);
    }
  }

  /* ============================================================
   * 7. NAVIGATION TOGGLE
   * ============================================================ */

  /**
   * 1. Navigation Toggle: Hamburger menu for mobile.
   * 18. Keyboard Navigation: Support for Escape to close mobile nav.
   */
  function initNavToggle() {
    if (!DOM.navToggle || !DOM.navMenu) return;

    DOM.navToggle.addEventListener('click', function () {
      var isOpen = DOM.navMenu.classList.toggle('nav-open');
      DOM.navToggle.classList.toggle('active', isOpen);
      DOM.navToggle.setAttribute('aria-expanded', isOpen);
      DOM.body.classList.toggle('nav-is-open', isOpen);
      if (isOpen) {
        DOM.navToggle.querySelector('.hamburger-text').textContent = 'Close menu';
        var firstLink = DOM.navMenu.querySelector('a');
        if (firstLink) firstLink.focus();
      } else {
        DOM.navToggle.querySelector('.hamburger-text').textContent = 'Open menu';
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && DOM.navMenu.classList.contains('nav-open')) {
        DOM.navMenu.classList.remove('nav-open');
        DOM.navToggle.classList.remove('active');
        DOM.navToggle.setAttribute('aria-expanded', 'false');
        DOM.body.classList.remove('nav-is-open');
        DOM.navToggle.querySelector('.hamburger-text').textContent = 'Open menu';
        DOM.navToggle.focus();
      }
    });

    document.addEventListener('click', function (e) {
      if (DOM.navMenu.classList.contains('nav-open')) {
        if (!DOM.navToggle.contains(e.target) && !DOM.navMenu.contains(e.target)) {
          DOM.navMenu.classList.remove('nav-open');
          DOM.navToggle.classList.remove('active');
          DOM.navToggle.setAttribute('aria-expanded', 'false');
          DOM.body.classList.remove('nav-is-open');
          DOM.navToggle.querySelector('.hamburger-text').textContent = 'Open menu';
        }
      }
    });
  }

  /* ============================================================
   * 8. BACK TO TOP
   * ============================================================ */

  /**
   * 3. Back to Top Button: Show when scrolled > 300px, smooth scroll to top.
   */
  function initBackToTop() {
    if (!DOM.backToTop) return;

    var ticking = false;
    window.addEventListener('scroll', function () {
      if (!ticking) {
        window.requestAnimationFrame(function () {
          if (window.pageYOffset > 300) {
            DOM.backToTop.classList.add('visible');
          } else {
            DOM.backToTop.classList.remove('visible');
          }
          ticking = false;
        });
        ticking = true;
      }
    });

    DOM.backToTop.addEventListener('click', function (e) {
      e.preventDefault();
      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  }

  /* ============================================================
   * 9. SCROLL ANIMATIONS
   * ============================================================ */

  /**
   * 16. Scroll Animations: Add .visible class to elements when they scroll into view
   * using IntersectionObserver.
   */
  function initScrollAnimations() {
    var animatedElements = document.querySelectorAll('.animate-on-scroll');
    if (animatedElements.length === 0) return;

    if ('IntersectionObserver' in window) {
      var observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add('visible');
              observer.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.15,
          rootMargin: '0px 0px -50px 0px'
        }
      );

      animatedElements.forEach(function (el) {
        observer.observe(el);
      });

      window.__scrollObserver = observer;
    } else {
      animatedElements.forEach(function (el) {
        el.classList.add('visible');
      });
    }
  }

  /**
   * Observe new elements added to the DOM after dynamic rendering.
   */
  function observeNewElements(container) {
    if (!container) return;
    var newElements = container.querySelectorAll('.animate-on-scroll:not(.observed)');
    if (newElements.length === 0) return;

    if ('IntersectionObserver' in window) {
      var observer =
        window.__scrollObserver ||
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

      if (!window.__scrollObserver) {
        window.__scrollObserver = observer;
      }
    } else {
      newElements.forEach(function (el) {
        el.classList.add('visible');
      });
    }
  }

  /* ============================================================
   * 10. SMOOTH SCROLL
   * ============================================================ */

  /**
   * 17. Smooth Scroll: For anchor links.
   */
  function initSmoothScroll() {
    document.addEventListener('click', function (e) {
      var target = e.target.closest('a[href^="#"]');
      if (!target) return;

      var href = target.getAttribute('href');
      if (href === '#' || href === '') return;

      var section = document.querySelector(href);
      if (section) {
        e.preventDefault();
        var headerOffset = 80;
        var elementPosition = section.getBoundingClientRect().top;
        var offsetPosition = elementPosition + window.pageYOffset - headerOffset;

        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });

        section.setAttribute('tabindex', '-1');
        section.focus({ preventScroll: true });
      }
    });
  }

  /* ============================================================
   * 11. HOMEPAGE RENDERING
   * ============================================================ */

  /**
   * 6. Featured Resources: Display resources where isFeatured === true on homepage.
   */
  function getFeaturedResources() {
    return resources.filter(function (r) {
      return r.isFeatured === true;
    });
  }

  /**
   * 7. Latest Resources: Display resources where isLatest === true, sorted by year descending.
   */
  function getLatestResources() {
    return resources
      .filter(function (r) {
        return r.isLatest === true;
      })
      .sort(function (a, b) {
        return b.year - a.year;
      });
  }

  /**
   * 8. Popular Resources: Display resources where isPopular === true, sorted by downloads descending.
   */
  function getPopularResources() {
    return resources
      .filter(function (r) {
        return r.isPopular === true;
      })
      .sort(function (a, b) {
        return b.downloads - a.downloads;
      });
  }

  /**
   * 9. Homepage Rendering: Render featured, latest, popular sections dynamically.
   */
  function renderHomepage() {
    if (currentPage !== 'index.html' && currentPage !== '' && currentPage !== '/') {
      return;
    }

    if (DOM.featuredContainer) {
      var featured = getFeaturedResources();
      renderFeaturedSection(featured);
    }

    if (DOM.latestContainer) {
      var latest = getLatestResources();
      renderLatestSection(latest);
    }

    if (DOM.popularContainer) {
      var popular = getPopularResources();
      renderPopularSection(popular);
    }

    if (DOM.categoriesStats) {
      renderCategoriesStats();
    }
  }

  function renderFeaturedSection(featured) {
    DOM.featuredContainer.innerHTML = '';
    if (featured.length === 0) {
      DOM.featuredContainer.innerHTML =
        '<p class="no-resources">No featured resources available.</p>';
      return;
    }

    featured.forEach(function (resource, index) {
      var card = getResourceCardHTML(resource);
      var wrapper = document.createElement('div');
      wrapper.className = 'swiper-slide animate-on-scroll';
      wrapper.style.setProperty('--anim-delay', index * 0.1 + 's');
      wrapper.innerHTML = card;
      DOM.featuredContainer.appendChild(wrapper);
    });

    observeNewElements(DOM.featuredContainer);

    if (window.Swiper && featured.length > 1) {
      try {
        new Swiper('.featured-swiper', {
          slidesPerView: 1,
          spaceBetween: 24,
          loop: featured.length > 2,
          pagination: {
            el: '.swiper-pagination',
            clickable: true
          },
          navigation: {
            nextEl: '.swiper-button-next',
            prevEl: '.swiper-button-prev'
          },
          breakpoints: {
            576: { slidesPerView: 2 },
            992: { slidesPerView: 3 },
            1200: { slidesPerView: 4 }
          },
          a11y: {
            prevSlideMessage: 'Previous slide',
            nextSlideMessage: 'Next slide',
            firstSlideMessage: 'This is the first slide',
            lastSlideMessage: 'This is the last slide'
          }
        });
      } catch (swiperError) {
        console.warn('Cyclops Library: Swiper init failed, using fallback grid.', swiperError);
        DOM.featuredContainer.classList.add('fallback-grid');
      }
    } else if (featured.length > 0) {
      DOM.featuredContainer.classList.add('fallback-grid');
    }
  }

  function renderLatestSection(latest) {
    DOM.latestContainer.innerHTML = '';
    if (latest.length === 0) {
      DOM.latestContainer.innerHTML =
        '<p class="no-resources">No latest resources available.</p>';
      return;
    }

    latest.slice(0, 8).forEach(function (resource, index) {
      var card = getResourceCardHTML(resource);
      var wrapper = document.createElement('div');
      wrapper.className = 'animate-on-scroll';
      wrapper.style.setProperty('--anim-delay', index * 0.05 + 's');
      wrapper.innerHTML = card;
      DOM.latestContainer.appendChild(wrapper);
    });

    observeNewElements(DOM.latestContainer);
  }

  function renderPopularSection(popular) {
    DOM.popularContainer.innerHTML = '';
    if (popular.length === 0) {
      DOM.popularContainer.innerHTML =
        '<p class="no-resources">No popular resources available.</p>';
      return;
    }

    popular.slice(0, 8).forEach(function (resource, index) {
      var card = getResourceCardHTML(resource);
      var wrapper = document.createElement('div');
      wrapper.className = 'animate-on-scroll';
      wrapper.style.setProperty('--anim-delay', index * 0.05 + 's');
      wrapper.innerHTML = card;
      DOM.popularContainer.appendChild(wrapper);
    });

    observeNewElements(DOM.popularContainer);
  }

  /* ============================================================
   * 12. CATEGORIES STATS
   * ============================================================ */

  /**
   * 10. Categories Stats: Count resources per category, display with percentages.
   */
  function renderCategoriesStats() {
    if (!DOM.categoriesStats) return;
    DOM.categoriesStats.innerHTML = '';

    var total = resources.length;
    if (total === 0) {
      DOM.categoriesStats.innerHTML =
        '<p class="no-resources">No resources to calculate stats.</p>';
      return;
    }

    var counts = {};
    CATEGORIES.forEach(function (cat) {
      counts[cat] = 0;
    });

    resources.forEach(function (r) {
      if (counts.hasOwnProperty(r.category)) {
        counts[r.category]++;
      }
    });

    var sortedCategories = CATEGORIES.slice().sort(function (a, b) {
      return counts[b] - counts[a];
    });

    sortedCategories.forEach(function (category) {
      var count = counts[category] || 0;
      var percentage = ((count / total) * 100).toFixed(1);
      var color = CATEGORY_COLORS[category] || '#888';

      var statItem = document.createElement('div');
      statItem.className = 'category-stat animate-on-scroll';
      statItem.setAttribute('role', 'listitem');

      statItem.innerHTML =
        '<div class="category-stat-header">' +
        '<span class="category-stat-name" style="color: ' +
        color +
        '">' +
        '<i class="fas fa-tag" aria-hidden="true" style="color: ' +
        color +
        '"></i> ' +
        category +
        '</span>' +
        '<span class="category-stat-count">' +
        count +
        ' <small>(' +
        percentage +
        '%)</small>' +
        '</span>' +
        '</div>' +
        '<div class="category-stat-bar" role="progressbar" aria-valuenow="' +
        percentage +
        '" aria-valuemin="0" aria-valuemax="100">' +
        '<div class="category-stat-fill" style="width: ' +
        percentage +
        '%; background-color: ' +
        color +
        '; --stat-width: ' +
        percentage +
        '%"></div>' +
        '</div>';

      DOM.categoriesStats.appendChild(statItem);
    });

    observeNewElements(DOM.categoriesStats);
  }

  /* ============================================================
   * 13. RELATED RESOURCES
   * ============================================================ */

  /**
   * 11. Related Resources: Given a resource, find 4 related by same category.
   * Excludes the current resource from results.
   * @param {Object} resource - The current resource object.
   * @returns {Array} Array of up to 4 related resources.
   */
  function getRelatedResources(resource) {
    if (!resource || !resource.category) return [];

    var sameCategory = resources.filter(function (r) {
      return r.category === resource.category && r.id !== resource.id;
    });

    if (sameCategory.length >= 4) {
      return shuffleArray(sameCategory).slice(0, 4);
    }

    var related = sameCategory.slice();

    var otherCategory = resources.filter(function (r) {
      return r.category !== resource.category && r.id !== resource.id;
    });

    var shuffledOthers = shuffleArray(otherCategory);
    var needed = 4 - related.length;

    for (var i = 0; i < needed && i < shuffledOthers.length; i++) {
      related.push(shuffledOthers[i]);
    }

    return related;
  }

  /**
   * Render related resources section.
   * @param {Object} resource - The current resource object.
   */
  function renderRelatedResources(resource) {
    if (!DOM.relatedContainer) return;

    var related = getRelatedResources(resource);
    DOM.relatedContainer.innerHTML = '';

    if (related.length === 0) {
      DOM.relatedContainer.innerHTML =
        '<p class="no-resources">No related resources found.</p>';
      return;
    }

    related.forEach(function (rel, index) {
      var card = getResourceCardHTML(rel);
      var wrapper = document.createElement('div');
      wrapper.className = 'animate-on-scroll';
      wrapper.style.setProperty('--anim-delay', index * 0.1 + 's');
      wrapper.innerHTML = card;
      DOM.relatedContainer.appendChild(wrapper);
    });

    observeNewElements(DOM.relatedContainer);
  }

  /**
   * Fisher-Yates shuffle algorithm.
   * @param {Array} array - The array to shuffle.
   * @returns {Array} A new shuffled array.
   */
  function shuffleArray(array) {
    var shuffled = array.slice();
    for (var i = shuffled.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var temp = shuffled[i];
      shuffled[i] = shuffled[j];
      shuffled[j] = temp;
    }
    return shuffled;
  }

  /* ============================================================
   * 14. RESOURCE DETAIL PAGE
   * ============================================================ */

  function initResourceDetailPage() {
    if (!DOM.resourceDetailContainer) return;

    var params = getQueryParams();
    var resourceId = params.id ? parseInt(params.id, 10) : null;

    if (!resourceId) {
      DOM.resourceDetailContainer.innerHTML =
        '<div class="error-message"><i class="fas fa-exclamation-triangle"></i> No resource ID specified. <a href="index.html">Return to homepage</a>.</div>';
      return;
    }

    var resource = getResourceById(resourceId);
    if (!resource) {
      DOM.resourceDetailContainer.innerHTML =
        '<div class="error-message"><i class="fas fa-exclamation-triangle"></i> Resource not found. <a href="index.html">Return to homepage</a>.</div>';
      return;
    }

    renderResourceDetail(resource);
    renderRelatedResources(resource);
  }

  function renderResourceDetail(resource) {
    if (!DOM.resourceDetailContainer) return;

    var badge = getCategoryBadgeHTML(resource.category);
    var stars = getStarRatingHTML(resource.rating);
    var coverImg = resource.cover || 'assets/img/default-cover.jpg';

    DOM.resourceDetailContainer.innerHTML =
      '<div class="resource-detail-wrapper animate-on-scroll">' +
      '<div class="detail-cover">' +
      '<img src="' +
      coverImg +
      '" alt="' +
      escapeHTML(resource.title) +
      '" onerror="this.src=\'assets/img/default-cover.jpg\'">' +
      '</div>' +
      '<div class="detail-info">' +
      '<div class="detail-category">' +
      badge +
      '</div>' +
      '<h1 class="detail-title">' +
      escapeHTML(resource.title) +
      '</h1>' +
      '<p class="detail-author"><i class="fas fa-user"></i> by ' +
      escapeHTML(resource.author) +
      '</p>' +
      '<div class="detail-rating">' +
      stars +
      '</div>' +
      '<p class="detail-description">' +
      escapeHTML(resource.description) +
      '</p>' +
      '<div class="detail-meta-grid">' +
      '<div class="meta-item"><span class="meta-label"><i class="fas fa-calendar-alt"></i> Year</span><span class="meta-value">' +
      resource.year +
      '</span></div>' +
      '<div class="meta-item"><span class="meta-label"><i class="fas fa-file-alt"></i> Pages</span><span class="meta-value">' +
      (resource.pages || 'N/A') +
      '</span></div>' +
      '<div class="meta-item"><span class="meta-label"><i class="fas fa-download"></i> Downloads</span><span class="meta-value">' +
      formatNumber(resource.downloads) +
      '</span></div>' +
      '<div class="meta-item"><span class="meta-label"><i class="fas fa-globe"></i> Language</span><span class="meta-value">' +
      escapeHTML(resource.language || 'English') +
      '</span></div>' +
      '</div>' +
      '<div class="detail-actions">' +
      '<a href="' +
      (resource.readUrl || '#') +
      '" class="btn btn-primary" target="_blank" rel="noopener noreferrer"><i class="fas fa-book-open"></i> Read Online</a>' +
      '<a href="' +
      (resource.downloadUrl || '#') +
      '" class="btn btn-secondary" target="_blank" rel="noopener noreferrer"><i class="fas fa-download"></i> Download</a>' +
      '</div>' +
      '</div>' +
      '</div>';

    observeNewElements(DOM.resourceDetailContainer);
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
   * 15. BROWSE / SEARCH PAGE
   * ============================================================ */

  function initBrowsePage() {
    if (!DOM.browseGrid) return;
    renderBrowseGrid(resources);
    initFilters();
  }

  function renderBrowseGrid(data) {
    if (!DOM.browseGrid) return;
    DOM.browseGrid.innerHTML = '';

    if (data.length === 0) {
      DOM.browseGrid.innerHTML =
        '<div class="no-results"><i class="fas fa-search"></i><p>No resources match your criteria.</p><button id="reset-browse" class="btn btn-outline">Reset Filters</button></div>';
      var resetBtn = document.getElementById('reset-browse');
      if (resetBtn) {
        resetBtn.addEventListener('click', resetFilters);
      }
      return;
    }

    data.forEach(function (resource, index) {
      var card = getResourceCardHTML(resource);
      var wrapper = document.createElement('div');
      wrapper.className = 'animate-on-scroll';
      wrapper.style.setProperty('--anim-delay', (index % 4) * 0.1 + 's');
      wrapper.innerHTML = card;
      DOM.browseGrid.appendChild(wrapper);
    });

    observeNewElements(DOM.browseGrid);
  }

  /* ============================================================
   * 16. FILTERS & SEARCH
   * ============================================================ */

  function initFilters() {
    populateYearFilter();
    populateCategoryFilter();

    var filterInputs = [
      DOM.yearFilter,
      DOM.categoryFilter,
      DOM.searchInput
    ];

    filterInputs.forEach(function (input) {
      if (input) {
        input.addEventListener('input', debounce(applyFilters, 300));
        input.addEventListener('change', debounce(applyFilters, 300));
      }
    });

    if (DOM.searchBtn) {
      DOM.searchBtn.addEventListener('click', function (e) {
        e.preventDefault();
        applyFilters();
      });
    }

    if (DOM.searchInput) {
      DOM.searchInput.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          e.preventDefault();
          applyFilters();
        }
      });
    }

    if (DOM.clearFiltersBtn) {
      DOM.clearFiltersBtn.addEventListener('click', resetFilters);
    }
  }

  function populateYearFilter() {
    if (!DOM.yearFilter) return;
    var years = [];
    resources.forEach(function (r) {
      if (r.year && years.indexOf(r.year) === -1) {
        years.push(r.year);
      }
    });
    years.sort(function (a, b) {
      return b - a;
    });

    years.forEach(function (year) {
      var option = document.createElement('option');
      option.value = year;
      option.textContent = year;
      DOM.yearFilter.appendChild(option);
    });
  }

  function populateCategoryFilter() {
    if (!DOM.categoryFilter) return;
    CATEGORIES.forEach(function (cat) {
      var option = document.createElement('option');
      option.value = cat;
      option.textContent = cat;
      DOM.categoryFilter.appendChild(option);
    });
  }

  function applyFilters() {
    var filtered = resources.slice();

    var yearVal = DOM.yearFilter ? DOM.yearFilter.value : '';
    var categoryVal = DOM.categoryFilter ? DOM.categoryFilter.value : '';
    var searchVal = DOM.searchInput
      ? DOM.searchInput.value.trim().toLowerCase()
      : '';

    if (yearVal) {
      filtered = filtered.filter(function (r) {
        return r.year === parseInt(yearVal, 10);
      });
    }

    if (categoryVal) {
      filtered = filtered.filter(function (r) {
        return r.category === categoryVal;
      });
    }

    if (searchVal) {
      filtered = filtered.filter(function (r) {
        return (
          (r.title && r.title.toLowerCase().indexOf(searchVal) !== -1) ||
          (r.author && r.author.toLowerCase().indexOf(searchVal) !== -1) ||
          (r.description &&
            r.description.toLowerCase().indexOf(searchVal) !== -1) ||
          (r.category && r.category.toLowerCase().indexOf(searchVal) !== -1)
        );
      });
    }

    if (DOM.resultsCount) {
      DOM.resultsCount.textContent =
        'Showing ' + filtered.length + ' of ' + resources.length + ' resources';
    }

    renderBrowseGrid(filtered);
  }

  function resetFilters() {
    if (DOM.yearFilter) DOM.yearFilter.value = '';
    if (DOM.categoryFilter) DOM.categoryFilter.value = '';
    if (DOM.searchInput) DOM.searchInput.value = '';

    if (DOM.resultsCount) {
      DOM.resultsCount.textContent =
        'Showing ' + resources.length + ' of ' + resources.length + ' resources';
    }

    renderBrowseGrid(resources);
  }

  /* ============================================================
   * 17. ACTIVE NAV LINK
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
   * 18. PERFORMANCE MONITORING
   * ============================================================ */

  function logPerformanceMetrics() {
    if (window.performance && performance.timing) {
      var loadTime = performance.timing.domContentLoadedEventEnd - performance.timing.navigationStart;
      console.log('Cyclops Library: Page loaded in ' + loadTime + 'ms');
    }
  }

  /* ============================================================
   * 19. INITIALIZATION
   * ============================================================ */

  /**
   * Main initialization function.
   */
  function init() {
    cacheDom();
    showLoading();
    initTheme();
    initNavToggle();
    initBackToTop();
    initSmoothScroll();

    loadResources()
      .then(function () {
        hideLoading();
        setActiveNavLink();
        renderHomepage();
        initBrowsePage();
        initResourceDetailPage();
        initScrollAnimations();
        logPerformanceMetrics();
      })
      .catch(function () {
        setTimeout(function () {
          hideLoading();
        }, 3000);
      });
  }

  /* ============================================================
   * 20. LAUNCH
   * ============================================================ */

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  /* ============================================================
   * 21. EXPOSE PUBLIC API (for debugging / inline usage)
   * ============================================================ */

  window.CyclopsLibrary = {
    resources: resources,
    getResourceById: getResourceById,
    getFeaturedResources: getFeaturedResources,
    getLatestResources: getLatestResources,
    getPopularResources: getPopularResources,
    getRelatedResources: getRelatedResources,
    getCategoryBadgeHTML: getCategoryBadgeHTML,
    getStarRatingHTML: getStarRatingHTML,
    getResourceCardHTML: getResourceCardHTML,
    truncateText: truncateText,
    formatNumber: formatNumber,
    CATEGORIES: CATEGORIES,
    CATEGORY_COLORS: CATEGORY_COLORS
  };

})();
