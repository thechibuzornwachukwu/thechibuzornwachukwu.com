(function () {
  var nav = document.querySelector('.site-nav');
  var toggle = document.querySelector('.menu-toggle');
  var overlay = document.querySelector('.mobile-menu-overlay');
  var savedScrollY = 0;

  // ========================================
  // Utility Functions
  // ========================================

  /**
   * Sets aria-expanded attribute on an element
   * @param {HTMLElement} element - The element to update
   * @param {boolean} isExpanded - Whether the element is expanded
   */
  function setAriaExpanded(element, isExpanded) {
    if (element) {
      element.setAttribute('aria-expanded', String(isExpanded));
    }
  }

  /**
   * Closes all dropdown elements matching a selector within a container
   * @param {string} selector - CSS selector for dropdown elements
   * @param {HTMLElement} container - Container element to search within
   */
  function closeAllDropdowns(selector, container) {
    container.querySelectorAll(selector).forEach(function (dropdown) {
      dropdown.classList.remove('open');
      var trigger = dropdown.querySelector('.mobile-dropdown-trigger') || dropdown.querySelector('.dropdown-trigger');
      setAriaExpanded(trigger, false);
    });
  }

  /**
   * Locks body scroll and saves current scroll position
   */
  function lockBodyScroll() {
    savedScrollY = window.scrollY;
    document.body.style.top = '-' + savedScrollY + 'px';
    document.body.classList.add('menu-open');
  }

  /**
   * Unlocks body scroll and restores scroll position
   */
  function unlockBodyScroll() {
    document.body.classList.remove('menu-open');
    document.body.style.top = '';
    window.scrollTo(0, savedScrollY);
  }

  // --- Scroll: add .scrolled to navbar ---
  window.addEventListener('scroll', function () {
    nav.classList.toggle('scrolled', window.scrollY > 40);
  });

  // --- Mobile menu open/close ---
  function openMenu() {
    lockBodyScroll();
    toggle.classList.add('active');
    overlay.classList.add('open');
    setAriaExpanded(toggle, true);
  }

  function closeMenu() {
    toggle.classList.remove('active');
    overlay.classList.remove('open');
    unlockBodyScroll();
    setAriaExpanded(toggle, false);
    // Close all mobile submenus
    closeAllDropdowns('.mobile-dropdown.open', overlay);
  }

  toggle.addEventListener('click', function () {
    overlay.classList.contains('open') ? closeMenu() : openMenu();
  });

  // Close on overlay background tap
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) closeMenu();
  });

  // Close on Escape key
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (overlay.classList.contains('open')) {
        closeMenu();
        return;
      }
      closeAllDesktopDropdowns();
    }
  });

  // Close mobile menu when any link inside is clicked
  overlay.querySelectorAll('a').forEach(function (link) {
    link.addEventListener('click', function () {
      closeMenu();
    });
  });

  // --- Mobile accordion ---
  overlay.querySelectorAll('.mobile-dropdown-trigger').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var parent = btn.closest('.mobile-dropdown');
      var isOpen = parent.classList.contains('open');

      // Accordion: close others
      overlay.querySelectorAll('.mobile-dropdown.open').forEach(function (dropdown) {
        if (dropdown !== parent) {
          dropdown.classList.remove('open');
          var trigger = dropdown.querySelector('.mobile-dropdown-trigger');
          setAriaExpanded(trigger, false);
        }
      });

      parent.classList.toggle('open', !isOpen);
      setAriaExpanded(btn, !isOpen);
    });
  });

  // --- Desktop dropdowns ---
  var desktopDropdowns = nav.querySelectorAll('.nav-item--has-dropdown');

  function closeAllDesktopDropdowns() {
    desktopDropdowns.forEach(function (dropdown) {
      dropdown.classList.remove('open');
      var trigger = dropdown.querySelector('.dropdown-trigger');
      setAriaExpanded(trigger, false);
    });
  }

  desktopDropdowns.forEach(function (dropdown) {
    var trigger = dropdown.querySelector('.dropdown-trigger');
    var menu = dropdown.querySelector('.dropdown-menu');

    dropdown.addEventListener('mouseenter', function () {
      closeAllDesktopDropdowns();
      dropdown.classList.add('open');
      setAriaExpanded(trigger, true);
    });

    dropdown.addEventListener('mouseleave', function () {
      dropdown.classList.remove('open');
      setAriaExpanded(trigger, false);
    });

    // Keyboard navigation
    if (trigger) {
      trigger.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowDown' || (e.key === 'Enter' && !dropdown.classList.contains('open'))) {
          e.preventDefault();
          dropdown.classList.add('open');
          setAriaExpanded(trigger, true);
          var firstItem = menu.querySelector('a');
          if (firstItem) firstItem.focus();
        }
      });
    }

    if (menu) {
      var items = menu.querySelectorAll('a');
      items.forEach(function (item, i) {
        item.addEventListener('keydown', function (e) {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (i + 1 < items.length) items[i + 1].focus();
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (i - 1 >= 0) items[i - 1].focus();
            else trigger.focus();
          } else if (e.key === 'Escape') {
            dropdown.classList.remove('open');
            setAriaExpanded(trigger, false);
            trigger.focus();
          }
        });
      });
    }
  });

  // Close desktop dropdowns when clicking outside
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.nav-item--has-dropdown')) {
      closeAllDesktopDropdowns();
    }
  });

  // ========================================
  // Newsletter Form Submission
  // ========================================

  /* Previous footer newsletter handler (button text only):
  var newsletterForm = document.querySelector('.footer-newsletter-form');
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', function (e) {
      e.preventDefault();

      var form = e.target;
      var button = form.querySelector('button[type="submit"]');
      var originalText = button.textContent;

      button.disabled = true;
      button.textContent = 'Sending...';

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' }
      })
        .then(function (response) {
          if (response.ok) {
            form.reset();
            button.textContent = 'Subscribed!';
            button.classList.add('newsletter-success');
            setTimeout(function () {
              button.textContent = originalText;
              button.disabled = false;
              button.classList.remove('newsletter-success');
            }, 3000);
          } else {
            throw new Error('Submission failed');
          }
        })
        .catch(function () {
          button.textContent = 'Error – retry';
          button.classList.add('newsletter-error');
          setTimeout(function () {
            button.textContent = originalText;
            button.disabled = false;
            button.classList.remove('newsletter-error');
          }, 3000);
        });
    });
  }

  */

  /* Previous footer handler (Formspree, posted in the background):
  // Footer signup: same flow as the essay signups. The label and form fade out together,
  // then a confirmation fades in at the same height.
  var newsletterForm = document.querySelector('.footer-newsletter-form');
  var newsletterBox = newsletterForm && newsletterForm.closest('.footer-right');
  if (newsletterForm && newsletterBox) {
    newsletterForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var form = e.target;
      var button = form.querySelector('button[type="submit"]');
      var originalText = button.textContent;
      var email = form.querySelector('input[type="email"]').value.trim();

      button.disabled = true;
      button.textContent = 'Sending...';

      fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { 'Accept': 'application/json' }
      })
        .then(function (response) {
          if (!response.ok) throw new Error('Submission failed');
          newsletterBox.style.minHeight = newsletterBox.offsetHeight + 'px';
          newsletterBox.classList.add('is-leaving');
          setTimeout(function () {
            Array.prototype.forEach.call(newsletterBox.children, function (el) { el.hidden = true; });
            var success = document.createElement('div');
            success.className = 'footer-newsletter-success';
            success.setAttribute('role', 'status');
            var heading = document.createElement('span');
            heading.className = 'footer-newsletter-label';
            heading.textContent = 'You are subscribed';
            var line = document.createElement('p');
            line.textContent = 'New essays will go to ' + email + '.';
            success.appendChild(heading);
            success.appendChild(line);
            newsletterBox.appendChild(success);
            newsletterBox.classList.remove('is-leaving');
            requestAnimationFrame(function () {
              requestAnimationFrame(function () { success.classList.add('is-shown'); });
            });
          }, 300);
        })
        .catch(function () {
          button.textContent = 'Try again';
          button.disabled = false;
          setTimeout(function () { button.textContent = originalText; }, 3000);
        });
    });
  }
  */

  // The signup is posted in the background to the Google Apps Script in the form's action, which saves the email to
  // the owner's sheet and sends the welcome mail. The reader stays on the page.
  function sendSignup(form, email, done, fail) {
    var body = new URLSearchParams({ email: email, page: location.pathname });
    fetch(form.action, { method: 'POST', body: body, headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.ok) done(); else fail(); })
      .catch(fail);
  }

  // Footer signup: posted in the background; the footer then confirms, at the same height.
  var newsletterForm = document.querySelector('.footer-newsletter-form');
  var newsletterBox = newsletterForm && newsletterForm.closest('.footer-right');
  if (newsletterForm && newsletterBox) {
    newsletterForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = e.target.querySelector('input[type="email"]').value.trim();
      var button = e.target.querySelector('button[type="submit"]');
      var label = button.textContent;
      button.disabled = true;
      button.textContent = 'Sending...';
      sendSignup(newsletterForm, email, function () {
        newsletterBox.style.minHeight = newsletterBox.offsetHeight + 'px';
        newsletterBox.classList.add('is-leaving');
        setTimeout(function () {
          Array.prototype.forEach.call(newsletterBox.children, function (el) { el.hidden = true; });
          var success = document.createElement('div');
          success.className = 'footer-newsletter-success';
          success.setAttribute('role', 'status');
          var heading = document.createElement('span');
          heading.className = 'footer-newsletter-label';
          heading.textContent = 'You are subscribed';
          var line = document.createElement('p');
          line.textContent = 'New essays will go to ' + email + '.';
          success.appendChild(heading);
          success.appendChild(line);
          newsletterBox.appendChild(success);
          newsletterBox.classList.remove('is-leaving');
          requestAnimationFrame(function () {
            requestAnimationFrame(function () { success.classList.add('is-shown'); });
          });
        }, 300);
      }, function () {
        button.textContent = 'Try again';
        button.disabled = false;
        setTimeout(function () { button.textContent = label; }, 3000);
      });
    });
  }
  // --- Wine hero: the navbar stays wine over it and turns white only once the hero has scrolled away ---
  // .page-wine is the same wine header on inner pages: wine navbar over it, but no hand-over (no large name there)
  var wineHero = document.querySelector('.hero-wine, .page-wine, .paper-page__band'); // the paper page's wine band too (15 Dec 2026)
  var handOver = wineHero && wineHero.classList.contains('hero-wine');
  if (wineHero) {
    // var wide = window.matchMedia('(min-width: 1081px)'); (was; 769px from 14 Dec 2026 so a zoomed desktop gets it too)
    var wide = window.matchMedia('(min-width: 769px)');
    var syncNav = function () {
      // nav.classList.toggle('over-hero', wineHero.getBoundingClientRect().bottom > nav.getBoundingClientRect().bottom); (was)
      // The bar now slides up out of view on scroll down (Dec 2026), which moved its bottom edge; measure where it sits when shown
      nav.classList.toggle('over-hero', wineHero.getBoundingClientRect().bottom > nav.getBoundingClientRect().height);
      // Desktop: no navbar at the very top, where the large name already shows; a little scroll hands over
      if (!handOver) return;
      var atTop = wide.matches && window.scrollY < 24;
      nav.classList.toggle('is-tucked', atTop);
      wineHero.classList.toggle('is-condensed', wide.matches && !atTop);
    };
    syncNav();
    window.addEventListener('scroll', syncNav, { passive: true });
    window.addEventListener('resize', syncNav);
  }

  // --- Hide on scroll (Dec 2026): the bar slides away on scroll down and comes back on any scroll up ---
  // Always shown at the very top and while the phone menu is open.
  var lastNavY = window.scrollY;
  var navTicking = false;
  var menuWasOpen = false;

  function syncNavHide() {
    var y = window.scrollY;
    navTicking = false;
    if (document.body.classList.contains('menu-open')) {
      nav.classList.remove('is-hidden');
      menuWasOpen = true;
      return;
    }
    if (menuWasOpen) {
      // Closing the menu jumps back to where the reader was; that jump is not a scroll down
      menuWasOpen = false;
      lastNavY = y;
      nav.classList.remove('is-hidden');
      return;
    }
    if (y <= nav.offsetHeight) {
      nav.classList.remove('is-hidden');
      lastNavY = y;
    } else if (y > lastNavY + 4) {
      nav.classList.add('is-hidden');
      lastNavY = y;
    } else if (y < lastNavY) {
      nav.classList.remove('is-hidden');
      lastNavY = y;
    }
  }

  window.addEventListener('scroll', function () {
    if (!navTicking) {
      navTicking = true;
      requestAnimationFrame(syncNavHide);
    }
  }, { passive: true });

  // --- Reveal on scroll: blocks rise in once as they enter, siblings a beat apart ---
  var revealable = document.querySelectorAll('.research__item, .research__now, .editorial-card, .editorial-lead, .brands__grid, .reveal-me');
  if (revealable.length && 'IntersectionObserver' in window &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    var revealObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in');
          revealObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    revealable.forEach(function (el) {
      var siblings = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.matches && c.matches(el.tagName.toLowerCase() + '.' + el.classList[0]); });
      el.style.setProperty('--reveal-i', Math.max(0, siblings.indexOf(el)));
      el.classList.add('reveal');
      revealObserver.observe(el);
    });
  }

})();
