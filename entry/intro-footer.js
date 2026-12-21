document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll('[data-trigger="start-intro"]').forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      var mainStart = document.getElementById("start-intro");
      if (mainStart) mainStart.click();
    });
  });

  document.querySelectorAll('[data-trigger="intro-tutorial"]').forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      if (btn.tagName === "A") e.preventDefault();
      var target = document.getElementById("intro-tutorial-btn");
      if (target) target.click();
    });
  });

  document.querySelectorAll('.tab-link').forEach(function (tab) {
    tab.addEventListener('click', function (e) {
      e.preventDefault();
      var tabName = tab.getAttribute('data-w-tab');
      if (!tabName) return;
      var tabsContainer = tab.closest('.tabs');
      if (!tabsContainer) return;
      tabsContainer.querySelectorAll('.tab-link').forEach(function (t) {
        t.classList.remove('w--current');
      });
      tab.classList.add('w--current');
      tabsContainer.querySelectorAll('.tab-pane-holder').forEach(function (pane) {
        if (pane.getAttribute('data-w-tab') === tabName) {
          pane.classList.add('w--tab-active');
          pane.style.display = 'block';
        } else {
          pane.classList.remove('w--tab-active');
          pane.style.display = 'none';
        }
      });
    });
  });
});

// Bidirectional 3D Dashboard & Fluid Navbar Pill Glider Controller
(function () {
  var ticking = false;

  window.updateNavGlider = function (activeLink) {
    var glider = document.querySelector('.nav-pill-glider');
    if (!glider) return;
    if (!activeLink) {
      activeLink = document.querySelector('.navbar .nav-link.active') || document.querySelector('.navbar .nav-link');
    }
    if (!activeLink) return;

    var parent = activeLink.parentElement;
    if (!parent) return;

    var parentRect = parent.getBoundingClientRect();
    var linkRect = activeLink.getBoundingClientRect();

    var leftOffset = linkRect.left - parentRect.left;
    var topOffset = linkRect.top - parentRect.top;
    var width = linkRect.width;
    var height = linkRect.height;

    if (width > 0 && height > 0) {
      glider.style.width = width + 'px';
      glider.style.height = height + 'px';
      glider.style.transform = 'translate3d(' + leftOffset + 'px, ' + topOffset + 'px, 0)';
      glider.style.opacity = '1';
    }
  };

  function updateScrollFX() {
    var scrollY = window.pageYOffset || document.documentElement.scrollTop || 0;

    var nav = document.querySelector('.navbar');
    var isScrolled = scrollY > 45;
    if (nav) {
      if (isScrolled) nav.classList.add('scrolled');
      else nav.classList.remove('scrolled');
    }
    var heroBtn = document.getElementById('start-intro');
    var navBtnHolder = document.querySelector('.navbar .nav-button-holder');
    if (navBtnHolder) {
      var heroVisible = heroBtn ? (heroBtn.getBoundingClientRect().bottom > 70) : (scrollY <= 380);
      navBtnHolder.style.opacity = heroVisible ? '0' : '1';
      navBtnHolder.style.pointerEvents = heroVisible ? 'none' : 'auto';
      navBtnHolder.style.visibility = heroVisible ? 'hidden' : 'visible';
      navBtnHolder.style.transition = 'opacity 0.2s ease, visibility 0.2s ease';
    }

    var brandText = document.querySelector('.navbar .brand-text');
    if (brandText) {
      brandText.style.color = isScrolled ? '#0f172a' : '#ffffff';
    }

    if (!window.isNavClickScrolling) {
      var sections = ['Hero', 'Features', 'Capabilities', 'Interactive-Capabilities', 'Security', 'FAQ'];
      var activeSectionId = 'Hero';

      var docHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
      var winHeight = window.innerHeight || document.documentElement.clientHeight;
      var isNearBottom = (scrollY + winHeight) >= (docHeight - 120);

      if (isNearBottom) {
        activeSectionId = 'FAQ';
      } else if (scrollY <= 50) {
        activeSectionId = 'Hero';
      } else {
        var navOffset = 140;
        for (var i = 0; i < sections.length; i++) {
          var secEl = document.getElementById(sections[i]);
          if (secEl) {
            var rect = secEl.getBoundingClientRect();
            if (rect.top <= navOffset) {
              activeSectionId = sections[i];
            }
          }
        }
      }
      if (activeSectionId === 'Interactive-Capabilities') activeSectionId = 'Capabilities';

      var currentActiveLink = null;
      document.querySelectorAll('.navbar .nav-link').forEach(function (link) {
        var href = link.getAttribute('href');
        var isCurrent = (href === '#' + activeSectionId);
        link.classList.remove('w--current');

        if (isCurrent) {
          link.classList.add('active');
          link.style.color = '#ffffff';
          currentActiveLink = link;
        } else {
          link.classList.remove('active');
          link.style.color = isScrolled ? '#0f172a' : '#ffffff';
        }
      });

      if (currentActiveLink) {
        window.updateNavGlider(currentActiveLink);
      }
    }

    ticking = false;
  }

  window.addEventListener('scroll', function () {
    if (!ticking) {
      window.requestAnimationFrame(updateScrollFX);
      ticking = true;
    }
  }, { passive: true });

  window.addEventListener('resize', function () {
    updateScrollFX();
    var active = document.querySelector('.navbar .nav-link.active');
    if (active) window.updateNavGlider(active);
  });

  function syncNavbarAfterReveal() {
    if (!window.location.hash) window.scrollTo(0, 0);
    updateScrollFX();
    var active = document.querySelector('.navbar .nav-link.active');
    if (active) window.updateNavGlider(active);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () {
      syncNavbarAfterReveal();
      setTimeout(syncNavbarAfterReveal, 50);
    });
  } else {
    syncNavbarAfterReveal();
    setTimeout(syncNavbarAfterReveal, 50);
  }
  window.addEventListener('load', syncNavbarAfterReveal, { once: true });
  window.addEventListener('mrdoc:intro-done', function () {
    requestAnimationFrame(syncNavbarAfterReveal);
  });
  document.fonts?.ready?.then?.(syncNavbarAfterReveal);
})();
