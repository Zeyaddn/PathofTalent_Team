(function() {
  'use strict';

  /* Loader */
  window.addEventListener('load', function() {
    document.getElementById('pageLoader').classList.remove('active');
  });

  /* Theme */
  var themeToggle = document.getElementById('themeToggle');
  var savedTheme = localStorage.getItem('theme') || 'dark';
  document.documentElement.className = savedTheme + '-theme';

  themeToggle.addEventListener('click', function() {
    var isDark = document.documentElement.classList.contains('dark-theme');
    var newTheme = isDark ? 'light' : 'dark';
    document.documentElement.className = newTheme + '-theme';
    localStorage.setItem('theme', newTheme);
  });

  /* Navigation */
  var nav = true;
  var links = document.querySelectorAll('#sidebarNav .nav-link');
  var pages = document.querySelectorAll('.page');
  var loader = document.getElementById('pageLoader');

  function showPage(pageId) {
    if (!nav) return;
    nav = false;
    loader.classList.add('active');
    setTimeout(function() {
      pages.forEach(function(p) { p.classList.remove('active'); });
      var target = document.getElementById('page-' + pageId);
      if (target) target.classList.add('active');
      links.forEach(function(l) {
        l.classList.toggle('active', l.getAttribute('data-page') === pageId);
      });
      loader.classList.remove('active');
      nav = true;
      /* trigger performance animation when navigating to it */
      if (pageId === 'performance') {
        initPerformance();
      }
    }, 350);
  }

  links.forEach(function(link) {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      var page = this.getAttribute('data-page');
      showPage(page);
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebarOverlay').classList.remove('active');
    });
  });

  /* Mobile Sidebar */
  var hamburger = document.getElementById('hamburger');
  var sidebar = document.getElementById('sidebar');
  var overlay = document.getElementById('sidebarOverlay');

  hamburger.addEventListener('click', function() {
    sidebar.classList.toggle('open');
    overlay.classList.toggle('active');
  });
  overlay.addEventListener('click', function() {
    sidebar.classList.remove('open');
    overlay.classList.remove('active');
  });

  /* Greeting */
  (function() {
    var h = new Date().getHours();
    var greeting = 'Good evening';
    if (h < 12) greeting = 'Good morning';
    else if (h < 18) greeting = 'Good afternoon';
    var el = document.getElementById('greeting');
    if (el) el.textContent = greeting + ', Ahmed';
  })();

  /* Global Search */
  var searchInput = document.getElementById('globalSearch');
  searchInput.addEventListener('input', function() {
    var q = this.value.toLowerCase().trim();
    document.querySelectorAll('.task-card').forEach(function(card) {
      var title = card.querySelector('.task-title');
      var req = card.querySelector('.task-req');
      var text = '';
      if (title) text += title.textContent.toLowerCase();
      if (req) text += ' ' + req.textContent.toLowerCase();
      card.style.display = (!q || text.indexOf(q) !== -1) ? '' : 'none';
    });
  });

  /* Task Tabs */
  document.querySelectorAll('.tasks-tab').forEach(function(tab) {
    tab.addEventListener('click', function() {
      document.querySelectorAll('.tasks-tab').forEach(function(t) { t.classList.remove('active'); });
      this.classList.add('active');
      var target = this.getAttribute('data-tab');
      document.querySelectorAll('.tasks-panel').forEach(function(p) { p.classList.remove('active'); });
      var panel = document.getElementById('panel-' + target);
      if (panel) panel.classList.add('active');
    });
  });

  /* Task Submit */
  function esc(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  (function() {
    var reviewPanel = document.getElementById('panel-review');
    var newPanel = document.getElementById('panel-new');
    var tabs = document.querySelectorAll('.tasks-tab');
    var counts = {
      new: document.querySelector('.tasks-tab[data-tab="new"] .tab-count'),
      review: document.querySelector('.tasks-tab[data-tab="review"] .tab-count'),
      completed: document.querySelector('.tasks-tab[data-tab="completed"] .tab-count')
    };
    var badge = document.getElementById('taskBadge');

    function updateCounts() {
      var newCount = newPanel.querySelectorAll('.task-card').length;
      var reviewCount = reviewPanel.querySelectorAll('.task-card').length;
      if (counts.new) counts.new.textContent = newCount;
      if (counts.review) counts.review.textContent = reviewCount;
      if (badge) badge.textContent = newCount + reviewCount;
    }

    newPanel.addEventListener('click', function(e) {
      var btn = e.target.closest('.submit-btn');
      if (!btn) return;
      var card = btn.closest('.task-card');
      if (!card) return;
      var title = card.querySelector('.task-title');
      var req = card.querySelector('.task-req');
      var fileInput = card.querySelector('input[type="file"]');
      var textarea = card.querySelector('textarea');
      var comment = textarea ? textarea.value.trim() : '';
      var files = fileInput && fileInput.files.length > 0 ? fileInput.files : null;

      var reviewCard = document.createElement('div');
      reviewCard.className = 'task-card review';
      var filesHtml = '';
      if (files) {
        for (var i = 0; i < files.length; i++) {
          var icon = files[i].name.match(/\.(pdf|doc|docx|zip)$/i) ? 'bx bxs-file-pdf' : 'bx bx-image';
          filesHtml += '<span class="task-file"><i class="' + icon + '"></i> ' + esc(files[i].name) + '</span>';
        }
      } else {
        filesHtml = '<span class="task-file"><i class="bx bx-file"></i> submitted-file</span>';
      }
      var today = new Date();
      var dateStr = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      reviewCard.innerHTML =
        '<div class="task-badge ora">Under Review</div>' +
        '<div class="task-body">' +
          '<h3 class="task-title">' + esc(title ? title.textContent : '') + '</h3>' +
          '<div class="task-meta"><i class="bx bx-calendar"></i> Submitted ' + dateStr + '</div>' +
          '<div class="task-files">' + filesHtml + '</div>' +
          (comment ? '<div class="comment-box"><i class="bx bxs-quote-left"></i> ' + esc(comment) + '</div>' : '') +
          '<div class="waiting-badge"><i class="bx bx-hourglass"></i> Waiting for evaluation</div>' +
        '</div>';

      reviewPanel.insertBefore(reviewCard, reviewPanel.firstChild);
      card.remove();
      updateCounts();
      document.querySelectorAll('.tasks-tab').forEach(function(t) { t.classList.remove('active'); });
      var reviewTab = document.querySelector('.tasks-tab[data-tab="review"]');
      if (reviewTab) reviewTab.classList.add('active');
      document.querySelectorAll('.tasks-panel').forEach(function(p) { p.classList.remove('active'); });
      if (reviewPanel) reviewPanel.classList.add('active');
    });
  })();

  /* Meetings */
  (function() {
    var startBtn = document.getElementById('startBtn');
    var stopBtn = document.getElementById('stopBtn');
    var recBar = document.getElementById('recBar');
    var recTime = document.getElementById('recTime');
    var meetingsList = document.getElementById('meetingsList');
    var interval;
    var seconds = 0;

    function formatTime(s) {
      var m = Math.floor(s / 60);
      var sec = s % 60;
      return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
    }

    startBtn.addEventListener('click', function() {
      seconds = 0;
      recTime.textContent = '00:00';
      recBar.classList.remove('hidden');
      startBtn.disabled = true;
      startBtn.style.opacity = '0.5';
      interval = setInterval(function() {
        seconds++;
        recTime.textContent = formatTime(seconds);
      }, 1000);
    });

    stopBtn.addEventListener('click', function() {
      clearInterval(interval);
      startBtn.disabled = false;
      startBtn.style.opacity = '1';
      recBar.classList.add('hidden');

      var duration = formatTime(seconds);
      var today = new Date();
      var dateStr = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

      var item = document.createElement('div');
      item.className = 'm-item';
      item.innerHTML =
        '<div class="m-icon"><i class="bx bx-video-recording"></i></div>' +
        '<div class="m-info"><strong>Meeting ' + dateStr + '</strong><div class="txt-muted">' + dateStr + ' &middot; ' + duration + '</div></div>' +
        '<span class="m-status attended">Attended</span>';
      meetingsList.insertBefore(item, meetingsList.firstChild);
    });
  })();

  /* Performance */
  var perfLoaded = false;
  function initPerformance() {
    if (perfLoaded) return;
    perfLoaded = true;
    var loader = document.getElementById('perfLoader');
    var cards = document.getElementById('perfCards');
    if (!loader || !cards) return;
    loader.classList.remove('fade-out', 'hidden');
    cards.classList.remove('show-cards');
    cards.classList.add('hidden-cards');
    setTimeout(function() {
      loader.classList.add('fade-out');
      setTimeout(function() {
        loader.classList.add('hidden');
        cards.classList.remove('hidden-cards');
        cards.classList.add('show-cards');
      }, 500);
    }, 2500);
  }
  /* trigger if performance is the default active page */
  if (document.getElementById('page-performance').classList.contains('active')) {
    initPerformance();
  }

  /* Department Tabs */
  document.querySelectorAll('.dept-tab').forEach(function(tab) {
    tab.addEventListener('click', function() {
      document.querySelectorAll('.dept-tab').forEach(function(t) { t.classList.remove('active'); });
      this.classList.add('active');
      var dept = this.getAttribute('data-dept');
      document.querySelectorAll('.l-grid').forEach(function(g) { g.classList.remove('active'); });
      var target = document.querySelector('.l-grid[data-dept="' + dept + '"]');
      if (target) target.classList.add('active');
    });
  });

  /* Logout */
  function handleLogout() {
    if (confirm('Are you sure you want to log out?')) {
      alert('You have been logged out.');
    }
  }
  var logoutBtn1 = document.getElementById('logoutBtn');
  var logoutBtn2 = document.getElementById('logoutBtn2');
  if (logoutBtn1) logoutBtn1.addEventListener('click', function(e) { e.preventDefault(); handleLogout(); });
  if (logoutBtn2) logoutBtn2.addEventListener('click', function(e) { e.preventDefault(); handleLogout(); });

  /* Finances */
  (function() {
    var total = 0;
    document.querySelectorAll('.e-amount').forEach(function(cell) {
      var val = parseFloat(cell.textContent.replace(/[$,]/g, ''));
      if (!isNaN(val)) total += val;
    });
    var yourPaid = 500.00;
    var budget = 5000;
    var remaining = budget - total;
    var yourEl = document.getElementById('yourPaid');
    var totalEl = document.getElementById('totalPaid');
    var balanceEl = document.getElementById('balanceLeft');
    if (yourEl) yourEl.textContent = '$' + yourPaid.toFixed(2);
    if (totalEl) totalEl.textContent = '$' + total.toFixed(2);
    if (balanceEl) balanceEl.textContent = '$' + remaining.toFixed(2);
  })();

})();
