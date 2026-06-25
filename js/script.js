(function() {
  'use strict';

  var loader = document.getElementById('pageLoader');

  window.addEventListener('load', function() {
    loader.classList.remove('active');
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

  /* Navigation — load pages from /pages/ (fallback to embedded templates) */
  var navLock = true;
  var navLinks = document.querySelectorAll('#sidebarNav .nav-link');
  var pageContent = document.getElementById('page-content');
  var pageCache = {};
  var aiLive = null; // persistent AI chat DOM snapshot

  function runPageInit(pageId){
    try {
      if (pageId === 'home') initHome();
      else if (pageId === 'rating') initRating();
      else if (pageId === 'performance') initPerformance();
      else if (pageId === 'tasks') initTasks();
      else if (pageId === 'meetings') initMeetings();
      else if (pageId === 'schedule') initSchedule();
      else if (pageId === 'notifications') initNotifications();
      else if (pageId === 'account') initAccount();
      else if (pageId === 'settings') initSettings();
      else if (pageId === 'help') initHelp();
      else if (pageId === 'finances') initFinances();
      else if (pageId === 'learning') initLearning();
      else if (pageId === 'ai') initAi();
    } catch(e) { console.warn('Page init error:', e); }
  }

  window.showPage = function(pageId) {
    if (!navLock) return;
    navLock = false;
    // Save AI page state before leaving
    var aiPage = document.getElementById('page-ai');
    if (aiPage) aiLive = aiPage.outerHTML;
    // Exit immersive mode if navigating away from AI page
    if (pageId !== 'ai') document.documentElement.classList.remove('ai-immersive');
    loader.classList.add('active');

    function activate(content){
      if (pageId === 'ai' && aiLive) content = aiLive;
      pageContent.innerHTML = content;
      var section = pageContent.querySelector('.page');
      if (section) section.classList.add('active');
      navLinks.forEach(function(l) {
        l.classList.toggle('active', l.getAttribute('data-page') === pageId);
      });
      loader.classList.remove('active');
      navLock = true;
      runPageInit(pageId);
      var fab = document.getElementById('aiFab');
      var panel = document.getElementById('aiPanel');
      if (pageId === 'ai') {
        if (fab) { fab.style.display = 'none'; fab.classList.remove('open'); }
        if (panel) { panel.style.display = 'none'; panel.classList.remove('open'); }
      } else {
        if (fab) fab.style.display = '';
        if (panel) panel.style.display = '';
      }
    }

    if (pageCache[pageId]) {
      activate(pageCache[pageId]);
    } else {
      fetch('pages/' + pageId + '.html?t=' + Date.now())
        .then(function(r){ if(!r.ok) throw Error(); return r.text() })
        .then(function(html){
          pageCache[pageId] = html;
          activate(html);
        })
        .catch(function(){
          var tpl = document.getElementById('tpl-' + pageId);
          if (tpl) { pageCache[pageId] = tpl.innerHTML; activate(tpl.innerHTML); }
          else { activate('<div class="page-header" style="padding:40px;text-align:center"><h1>404</h1><p>Page not found</p></div>'); }
        });
    }
  };

  navLinks.forEach(function(link) {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      showPage(this.getAttribute('data-page'));
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  });

  /* Dropdown page-jump links */
  document.querySelectorAll('.page-jump').forEach(function(link) {
    link.addEventListener('click', function(e) {
      e.preventDefault();
      showPage(this.getAttribute('data-page'));
      sidebar.classList.remove('open');
      overlay.classList.remove('active');
    });
  });

  /* Search */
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

  /* Global helpers */
  function showToast(id, message, type) {
    var el = document.getElementById(id);
    if (!el) return;
    el.className = 'toast-msg ' + type;
    el.innerHTML = '<i class="bx ' + (type === 'success' ? 'bx-check-circle' : 'bx-x-circle') + '"></i> ' + message;
    el.style.display = 'block';
    setTimeout(function() { el.style.display = 'none'; }, 4000);
  }

  function toggleFaq(el) {
    el.classList.toggle('open');
    var answer = el.nextElementSibling;
    if (answer) answer.classList.toggle('open');
  }

  function handleLogout() {
    if (confirm('Are you sure you want to log out?')) {
      aiLive = null;
      if (window.clearAiMemory) window.clearAiMemory();
      alert('You have been logged out.');
    }
  }
  var lb1 = document.getElementById('logoutBtn');
  var lb2 = document.getElementById('logoutBtn2');
  if (lb1) lb1.addEventListener('click', function(e) { e.preventDefault(); handleLogout(); });
  if (lb2) lb2.addEventListener('click', function(e) { e.preventDefault(); handleLogout(); });

  /* ===== Page init functions ===== */

  function initHome() {
    var h = new Date().getHours();
    var g = 'Good evening';
    if (h < 12) g = 'Good morning';
    else if (h < 18) g = 'Good afternoon';
    var el = document.getElementById('greeting');
    if (el) el.textContent = g + ', Ahmed';
  }

  function initRating() {
    var bars = document.querySelectorAll('.bar-fill');
    bars.forEach(function(bar) {
      var w = bar.style.width;
      if (w && parseFloat(w) > 0) {
        bar.style.width = '0%';
        setTimeout(function() { bar.style.width = w; }, 100);
      }
    });
  }

  var taskFileData = {}; // {cardId: [{file, dataUrl, name, type}]}

  function initTasks() {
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

    var reviewPanel = document.getElementById('panel-review');
    var newPanel = document.getElementById('panel-new');

    function esc(str) {
      var div = document.createElement('div');
      div.appendChild(document.createTextNode(str));
      return div.innerHTML;
    }

    function updateCounts() {
      var tabs = {
        n: document.querySelector('.tasks-tab[data-tab="new"] .tab-count'),
        r: document.querySelector('.tasks-tab[data-tab="review"] .tab-count'),
        c: document.querySelector('.tasks-tab[data-tab="completed"] .tab-count')
      };
      var badge = document.getElementById('taskBadge');
      var nc = newPanel ? newPanel.querySelectorAll('.task-card').length : 0;
      var rc = reviewPanel ? reviewPanel.querySelectorAll('.task-card').length : 0;
      var cc = document.querySelector('#panel-completed .task-card');
      var ccnt = cc ? cc.parentElement.querySelectorAll('.task-card').length : 0;
      if (tabs.n) tabs.n.textContent = nc;
      if (tabs.r) tabs.r.textContent = rc;
      if (tabs.c) tabs.c.textContent = ccnt;
      if (badge) badge.textContent = nc + rc;
    }

    // File management for each task card
    newPanel.querySelectorAll('.task-card').forEach(function(card) {
      var id = card.getAttribute('data-id') || Math.random().toString(36).slice(2);
      if (!card.getAttribute('data-id')) card.setAttribute('data-id', id);
      taskFileData[id] = [];
      var fileInput = card.querySelector('.task-file-input');
      var previews = card.querySelector('.task-file-previews');
      var attachBtn = card.querySelector('.task-attach-btn');

      attachBtn.addEventListener('click', function() { fileInput.click(); });

      fileInput.addEventListener('change', function() {
        var files = this.files;
        for (var fi = 0; fi < files.length; fi++) {
          var file = files[fi];
          var reader = new FileReader();
          reader.onload = (function(f) {
            return function(e) {
              taskFileData[id].push({file: f, dataUrl: e.target.result, name: f.name, type: f.type});
              renderPreviews(id, previews, fileInput);
            };
          })(file);
          if (file.type.startsWith('image/') || file.type === 'application/pdf') {
            reader.readAsDataURL(file);
          } else {
            reader.readAsArrayBuffer(file);
          }
        }
        this.value = '';
      });
    });

    function renderPreviews(id, container, fileInput) {
      container.innerHTML = '';
      taskFileData[id].forEach(function(f, idx) {
        var chip = document.createElement('div');
        chip.className = 'task-file-preview';
        if (f.type.startsWith('image/')) {
          var img = document.createElement('img');
          img.src = f.dataUrl;
          img.alt = f.name;
          chip.appendChild(img);
        } else {
          chip.innerHTML = '<i class="bx bxs-file-pdf"></i>';
        }
        var info = document.createElement('span');
        info.className = 'task-file-name';
        info.textContent = f.name.length > 18 ? f.name.slice(0, 15) + '..' : f.name;
        chip.appendChild(info);
        var del = document.createElement('button');
        del.className = 'task-file-del';
        del.innerHTML = '<i class="bx bx-x"></i>';
        del.addEventListener('click', function() {
          taskFileData[id].splice(idx, 1);
          renderPreviews(id, container, fileInput);
        });
        chip.appendChild(del);
        container.appendChild(chip);
      });
    }

    // Submit handler
    if (newPanel) {
      newPanel.addEventListener('click', function(e) {
        var btn = e.target.closest('.submit-btn');
        if (!btn) return;
        var card = btn.closest('.task-card');
        if (!card) return;
        var id = card.getAttribute('data-id');
        var title = card.querySelector('.task-title');
        var textarea = card.querySelector('textarea');
        var comment = textarea ? textarea.value.trim() : '';
        var files = taskFileData[id] || [];

        var rc = document.createElement('div');
        rc.className = 'task-card review';
        var fh = '';
        if (files.length) {
          files.forEach(function(f) {
            var ic = f.type === 'application/pdf' ? 'bx bxs-file-pdf' : (f.type.startsWith('image/') ? 'bx bx-image' : 'bx bx-file');
            fh += '<span class="task-file"><i class="' + ic + '"></i> ' + esc(f.name) + '</span>';
          });
        } else {
          fh = '<span class="task-file"><i class="bx bx-file"></i> submitted-file</span>';
        }
        var d = new Date();
        var ds = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        rc.innerHTML =
          '<div class="task-badge ora">Under Review</div>' +
          '<div class="task-body">' +
            '<h3 class="task-title">' + esc(title ? title.textContent : '') + '</h3>' +
            '<div class="task-meta"><i class="bx bx-calendar"></i> Submitted ' + ds + '</div>' +
            '<div class="task-files">' + fh + '</div>' +
            (comment ? '<div class="comment-box"><i class="bx bxs-quote-left"></i> ' + esc(comment) + '</div>' : '') +
            '<div class="waiting-badge"><i class="bx bx-hourglass"></i> Waiting for evaluation</div>' +
          '</div>';
        reviewPanel.insertBefore(rc, reviewPanel.firstChild);
        card.remove();
        delete taskFileData[id];
        updateCounts();
        document.querySelectorAll('.tasks-tab').forEach(function(t) { t.classList.remove('active'); });
        var rt = document.querySelector('.tasks-tab[data-tab="review"]');
        if (rt) rt.classList.add('active');
        document.querySelectorAll('.tasks-panel').forEach(function(p) { p.classList.remove('active'); });
        if (reviewPanel) reviewPanel.classList.add('active');
      });
    }
    updateCounts();
  }

  function initMeetings() {
    var startBtn = document.getElementById('startBtn');
    var stopBtn = document.getElementById('stopBtn');
    var recBar = document.getElementById('recBar');
    var recTime = document.getElementById('recTime');
    var meetingsList = document.getElementById('meetingsList');
    var interval;
    var seconds = 0;

    function fmt(s) {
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
      interval = setInterval(function() { seconds++; recTime.textContent = fmt(seconds); }, 1000);
    });

    stopBtn.addEventListener('click', function() {
      clearInterval(interval);
      startBtn.disabled = false;
      startBtn.style.opacity = '1';
      recBar.classList.add('hidden');
      var duration = fmt(seconds);
      var d = new Date();
      var ds = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      var item = document.createElement('div');
      item.className = 'm-item';
      item.innerHTML =
        '<div class="m-icon"><i class="bx bx-video-recording"></i></div>' +
        '<div class="m-info"><strong>Meeting ' + ds + '</strong><div class="txt-muted">' + ds + ' &middot; ' + duration + '</div></div>' +
        '<span class="m-status attended">Attended</span>';
      meetingsList.insertBefore(item, meetingsList.firstChild);
      showToast('meetingsToast', 'Meeting attended! Duration: ' + duration, 'success');
    });
  }

  var perfTimer;
  function initPerformance() {
    var pl = document.getElementById('perfLoader');
    var pc = document.getElementById('perfCards');
    if (!pl || !pc) return;
    clearTimeout(perfTimer);
    pl.classList.remove('fade-out', 'hidden');
    pc.classList.remove('show-cards');
    pc.classList.add('hidden-cards');
    var bar = document.getElementById('perfLoadBar');
    var txt = document.getElementById('perfLoadTxt');
    if (bar) { bar.style.width = '0%'; }
    if (txt) { txt.textContent = 'Analyzing team data...'; txt.style.opacity = '1'; }
    var steps = [
      { pct: 20, label: 'Analyzing team data...', delay: 400 },
      { pct: 45, label: 'Comparing member scores...', delay: 900 },
      { pct: 70, label: 'Calculating performance metrics...', delay: 1400 },
      { pct: 90, label: 'Finalizing results...', delay: 1900 }
    ];
    steps.forEach(function(s) {
      setTimeout(function() {
        if (bar) bar.style.width = s.pct + '%';
        if (txt) txt.textContent = s.label;
      }, s.delay);
    });
    perfTimer = setTimeout(function() {
      if (bar) bar.style.width = '100%';
      if (txt) txt.textContent = 'Ready!';
      setTimeout(function() {
        pl.classList.add('fade-out');
        setTimeout(function() {
          pl.classList.add('hidden');
          pc.classList.remove('hidden-cards');
          pc.classList.add('show-cards');
        }, 500);
      }, 300);
    }, 2400);
  }

  function initSchedule() {
    var events = [
      { date: '2026-06-10', title: 'Sprint Planning', type: 'meeting' },
      { date: '2026-06-15', title: 'Redesign Dashboard due', type: 'deadline' },
      { date: '2026-06-20', title: 'Design Review', type: 'meeting' },
      { date: '2026-06-22', title: 'Fix Navbar due', type: 'deadline' },
      { date: '2026-06-25', title: 'API Integration due', type: 'deadline' },
      { date: '2026-06-27', title: 'Team Standup', type: 'meeting' },
      { date: '2026-06-30', title: 'Monthly Report due', type: 'task' },
      { date: '2026-07-05', title: 'Sprint Review', type: 'meeting' },
      { date: '2026-07-12', title: 'UI Audit', type: 'task' }
    ];

    var today = new Date();
    var currentMonth = today.getMonth();
    var currentYear = today.getFullYear();
    var selectedDate = null;

    var calGrid = document.getElementById('calGrid');
    var calTitle = document.getElementById('calTitle');
    var calEvents = document.getElementById('calEvents');
    if (!calGrid) return;

    function renderEvents(filterDate) {
      var list = events.slice();
      if (filterDate) {
        list = list.filter(function(e) { return e.date === filterDate; });
      }
      list.sort(function(a, b) { return a.date.localeCompare(b.date); });
      var eHtml = '';
      if (list.length === 0) {
        eHtml = '<div class="txt-muted" style="padding:10px 0;font-size:13px">' + (filterDate ? 'No events on this day' : 'No upcoming events') + '</div>';
      } else {
        list.forEach(function(e) {
          var d = new Date(e.date + 'T00:00:00');
          var label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
          eHtml += '<div class="e-item"><span class="e-dot ' + e.type + '"></span><div class="e-info"><strong>' + e.title + '</strong><span>' + label + '</span></div><span class="e-badge ' + e.type + '">' + e.type + '</span></div>';
        });
      }
      if (filterDate) {
        eHtml += '<div style="padding:8px 0 0"><a href="#" class="cal-clear" style="font-size:12px;color:var(--pri);text-decoration:none"><i class="bx bx-x"></i> Show all events</a></div>';
      }
      calEvents.innerHTML = eHtml;
      var clearLink = calEvents.querySelector('.cal-clear');
      if (clearLink) {
        clearLink.addEventListener('click', function(e) {
          e.preventDefault();
          selectedDate = null;
          renderCalendar();
        });
      }
    }

    function updateDayClicks() {
      calGrid.querySelectorAll('.cal-day.has-event').forEach(function(day) {
        day.addEventListener('click', function() {
          var date = this.getAttribute('data-date');
          if (selectedDate === date) {
            selectedDate = null;
          } else {
            selectedDate = date;
          }
          renderCalendar();
        });
      });
    }

    function renderCalendar() {
      var firstDay = new Date(currentYear, currentMonth, 1).getDay();
      var daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      var daysInPrev = new Date(currentYear, currentMonth, 0).getDate();

      var monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      calTitle.textContent = monthNames[currentMonth] + ' ' + currentYear;

      var html = '';
      for (var i = firstDay - 1; i >= 0; i--) {
        html += '<div class="cal-day other">' + (daysInPrev - i) + '</div>';
      }
      for (var d = 1; d <= daysInMonth; d++) {
        var dateStr = currentYear + '-' + String(currentMonth + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
        var isToday = (d === today.getDate() && currentMonth === today.getMonth() && currentYear === today.getFullYear());
        var dayEvents = events.filter(function(e) { return e.date === dateStr; });
        var cls = 'cal-day';
        if (isToday) cls += ' today';
        if (dayEvents.length) cls += ' has-event';
        if (selectedDate === dateStr) cls += ' selected';
        var dots = dayEvents.map(function(e) { return '<span class="cal-dot ' + e.type + '"></span>'; }).join('');
        html += '<div class="' + cls + '" data-date="' + dateStr + '">' + d + (dots ? '<div class="cal-dots">' + dots + '</div>' : '') + '</div>';
      }
      var totalCells = firstDay + daysInMonth;
      var remaining = (7 - totalCells % 7) % 7;
      for (var j = 1; j <= remaining; j++) {
        html += '<div class="cal-day other">' + j + '</div>';
      }
      calGrid.innerHTML = html;
      updateDayClicks();

      var filter = selectedDate;
      if (!filter) {
        filter = today.toISOString().slice(0, 10);
      }
      renderEvents(filter);
    }

    document.getElementById('calPrev').addEventListener('click', function() {
      currentMonth--;
      if (currentMonth < 0) { currentMonth = 11; currentYear--; }
      selectedDate = null;
      renderCalendar();
    });
    document.getElementById('calNext').addEventListener('click', function() {
      currentMonth++;
      if (currentMonth > 11) { currentMonth = 0; currentYear++; }
      selectedDate = null;
      renderCalendar();
    });

    document.getElementById('addEventBtn').addEventListener('click', function() {
      var title = document.getElementById('eventTitle').value.trim();
      var date = document.getElementById('eventDate').value;
      var type = document.getElementById('eventType').value;
      if (!title) { showToast('scheduleToast', 'Enter an event title', 'error'); return; }
      if (!date) { showToast('scheduleToast', 'Select a date', 'error'); return; }
      events.push({ date: date, title: title, type: type });
      selectedDate = null;
      renderCalendar();
      showToast('scheduleToast', 'Event added: ' + title, 'success');
      document.getElementById('eventTitle').value = '';
      document.getElementById('eventDate').value = '';
    });

    renderCalendar();
  }

  function initNotifications() {
    var dot = document.querySelector('.notif-dot');
    var pageItems = document.querySelectorAll('.notif-page-item');
    var badge = document.getElementById('notifBadge');

    function updateNotifUI() {
      var unreadCount = 0;
      pageItems.forEach(function(item) {
        if (item.classList.contains('new')) unreadCount++;
      });
      if (dot) dot.style.display = unreadCount === 0 ? 'none' : '';
      if (badge) { badge.textContent = unreadCount; badge.style.display = unreadCount === 0 ? 'none' : ''; }
    }

    document.querySelectorAll('.notif-item').forEach(function(item) {
      item.addEventListener('click', function() {
        this.classList.remove('new');
        var nid = this.getAttribute('data-nid');
        if (nid) {
          var pi = document.querySelector('.notif-page-item[data-nid="' + nid + '"]');
          if (pi) pi.classList.remove('new');
        }
        updateNotifUI();
      });
    });

    pageItems.forEach(function(item) {
      item.addEventListener('click', function() {
        this.classList.remove('new');
        var b = this.querySelector('.npi-badge');
        if (b) { b.textContent = 'Read'; b.className = 'npi-badge badge-old'; }
        var nid = this.getAttribute('data-nid');
        if (nid) {
          var di = document.querySelector('.notif-item[data-nid="' + nid + '"]');
          if (di) di.classList.remove('new');
        }
        updateNotifUI();
      });
    });

    function markAllRead() {
      document.querySelectorAll('.notif-item.new, .notif-page-item.new').forEach(function(item) {
        item.classList.remove('new');
        var b = item.querySelector('.npi-badge');
        if (b) { b.textContent = 'Read'; b.className = 'npi-badge badge-old'; }
      });
      updateNotifUI();
    }

    var markBtn = document.getElementById('markAllRead');
    if (markBtn) markBtn.addEventListener('click', markAllRead);
    var pageMarkBtn = document.getElementById('notifPageMarkAll');
    if (pageMarkBtn) pageMarkBtn.addEventListener('click', markAllRead);

    updateNotifUI();
  }

  function initAccount() {
    var btn = document.getElementById('saveAccountBtn');
    if (!btn) return;
    function getProfile() {
      return {
        name: document.getElementById('accName').value.trim(),
        email: document.getElementById('accEmail').value.trim(),
        role: document.getElementById('accRole').value.trim()
      };
    }
    var initialProfile = getProfile();
    btn.addEventListener('click', function() {
      var p = getProfile();
      if (!p.name) { showToast('accountToast', 'Name cannot be empty', 'error'); return; }
      if (!p.email || p.email.indexOf('@') === -1) { showToast('accountToast', 'Enter a valid email address', 'error'); return; }
      if (!p.role) { showToast('accountToast', 'Role cannot be empty', 'error'); return; }
      if (p.name === initialProfile.name && p.email === initialProfile.email && p.role === initialProfile.role) {
        showToast('accountToast', 'No changes detected.', 'error');
        return;
      }
      document.querySelectorAll('.user-name').forEach(function(el) { el.textContent = p.name; });
      initialProfile = p;
      showToast('accountToast', 'Profile updated successfully!', 'success');
    });

    var passBtn = document.getElementById('savePassBtn');
    if (passBtn) {
      passBtn.addEventListener('click', function() {
        var pass = document.getElementById('accPass').value;
        var passC = document.getElementById('accPassConfirm').value;
        if (!pass) { showToast('accountToast', 'Enter a new password', 'error'); return; }
        if (pass.length < 6) { showToast('accountToast', 'Password must be at least 6 characters', 'error'); return; }
        if (pass !== passC) { showToast('accountToast', 'Passwords do not match', 'error'); return; }
        showToast('accountToast', 'Password updated successfully!', 'success');
        document.getElementById('accPass').value = '';
        document.getElementById('accPassConfirm').value = '';
      });
    }
  }

  function initSettings() {
    var themeToggle = document.getElementById('pageThemeToggle');
    if (themeToggle) {
      themeToggle.checked = document.documentElement.classList.contains('dark-theme');
      themeToggle.addEventListener('change', function() {
        var isDark = document.documentElement.classList.contains('dark-theme');
        var newTheme = isDark ? 'light' : 'dark';
        document.documentElement.className = newTheme + '-theme';
        localStorage.setItem('theme', newTheme);
      });
    }
    var initialSettings = {};
    function captureSettings() {
      initialSettings = {
        notif: document.getElementById('setNotif').checked,
        email: document.getElementById('setEmail').checked,
        lang: document.getElementById('setLang').value,
        tz: document.getElementById('setTz').value,
        compact: document.getElementById('setCompact').checked,
        font: document.getElementById('setFont').value,
        accent: document.getElementById('setAccent').value
      };
    }
    captureSettings();

    var saveBtn = document.getElementById('saveSettingsBtn');
    if (saveBtn) {
      saveBtn.addEventListener('click', function() {
        var changes = [];
        var n = document.getElementById('setNotif').checked;
        var e = document.getElementById('setEmail').checked;
        var l = document.getElementById('setLang').value;
        var t = document.getElementById('setTz').value;
        var c = document.getElementById('setCompact').checked;
        var f = document.getElementById('setFont').value;
        var a = document.getElementById('setAccent').value;

        if (n !== initialSettings.notif) changes.push('Notifications: ' + (n ? 'On' : 'Off'));
        if (e !== initialSettings.email) changes.push('Email Reports: ' + (e ? 'On' : 'Off'));
        if (l !== initialSettings.lang) changes.push('Language: ' + l);
        if (t !== initialSettings.tz) changes.push('Timezone: ' + t);
        if (c !== initialSettings.compact) changes.push('Compact Mode: ' + (c ? 'On' : 'Off'));
        if (f !== initialSettings.font) changes.push('Font Size: ' + f);
        if (a !== initialSettings.accent) changes.push('Accent: ' + a);

        if (changes.length === 0) { showToast('settingsToast', 'No changes detected.', 'error'); return; }
        showToast('settingsToast', 'Settings saved! ' + changes.join(', '), 'success');
        captureSettings();
      });
    }
  }

  function initHelp() {
    var btn = document.getElementById('sendHelpBtn');
    if (!btn) return;
    btn.addEventListener('click', function() {
      var sub = document.getElementById('helpSub');
      var msg = document.getElementById('helpMsg');
      if (!sub.value.trim()) { showToast('helpToast', 'Please enter a subject', 'error'); return; }
      if (!msg.value.trim()) { showToast('helpToast', 'Please describe your issue', 'error'); return; }
      showToast('helpToast', 'Message sent! Support will reply within 24 hours.', 'success');
      sub.value = '';
      msg.value = '';
    });
  }

  function initFinances() {
    var total = 0;
    document.querySelectorAll('.e-amount').forEach(function(cell) {
      var val = parseFloat(cell.textContent.replace(/[E£$,]/g, ''));
      if (!isNaN(val)) total += val;
    });
    var yourPaid = 500.00;
    var budget = 5000;
    var remaining = budget - total;
    var yEl = document.getElementById('yourPaid');
    var tEl = document.getElementById('totalPaid');
    var bEl = document.getElementById('balanceLeft');
    if (yEl) yEl.textContent = 'E£' + yourPaid.toFixed(2);
    if (tEl) tEl.textContent = 'E£' + total.toFixed(2);
    if (bEl) bEl.textContent = 'E£' + remaining.toFixed(2);
  }

  var learnTimer;
  function initLearning() {
    var loader = document.getElementById('learnLoader');
    var content = document.getElementById('learnContent');
    if (loader) { loader.style.display = ''; }
    if (content) { content.classList.add('hidden-learn'); }
    var bar = document.getElementById('learnLoadBar');
    var txt = document.getElementById('learnLoadTxt');
    if (bar) bar.style.width = '0%';
    if (txt) { txt.textContent = 'Loading resources...'; }
    clearTimeout(learnTimer);
    var steps = [
      { pct: 25, label: 'Fetching department files...', delay: 500 },
      { pct: 50, label: 'Organizing by category...', delay: 1000 },
      { pct: 80, label: 'Preparing downloads...', delay: 1500 }
    ];
    steps.forEach(function(s) {
      setTimeout(function() {
        if (bar) bar.style.width = s.pct + '%';
        if (txt) txt.textContent = s.label;
      }, s.delay);
    });
    learnTimer = setTimeout(function() {
      if (bar) bar.style.width = '100%';
      if (txt) txt.textContent = 'Ready!';
      setTimeout(function() {
        if (loader) { loader.style.display = 'none'; }
        if (content) { content.classList.remove('hidden-learn'); }
      }, 400);
    }, 2000);
    if (!content) return;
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
    document.querySelectorAll('.l-dl').forEach(function(link) {
      link.addEventListener('click', function(e) {
        e.preventDefault();
        var name = this.closest('.l-item').querySelector('strong');
        alert('Download: ' + (name ? name.textContent : 'file'));
      });
    });
  }

  /* Load home on start */
  showPage('home');
})();
