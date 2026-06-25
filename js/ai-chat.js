(function() {
  'use strict';

  var teamName = 'Path Of Talent';
  var geminiKey = 'AQ.Ab8RN6KvJisARVGohG5R2aKo3PV75iXJL2bouGJ2SqYj_4Rfbg';
  var pendingFiles = [];
  var MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  var apiAvail = true;
  var convHistory = [];

  var TEXT_EXTS = {txt:'',js:'',py:'',css:'',html:'',htm:'',json:'',md:'',csv:'',xml:'',yaml:'',yml:'',ini:'',cfg:'',log:'',sh:'',bat:'',ps1:'',sql:'',php:'',rb:'',go:'',java:'',ts:'',jsx:'',tsx:'',scss:'',less:''};
  var IMG_EXTS = {png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',bmp:'image/bmp',svg:'image/svg+xml'};
  var DOC_EXTS = {pdf:'application/pdf'};

  function isArabic(text) {
    return /[\u0600-\u06FF]/.test(text);
  }

  function esc(str) {
    var d = document.createElement('div');
    d.appendChild(document.createTextNode(str));
    return d.innerHTML;
  }

  function scrollToBottom(el) {
    el.style.scrollBehavior = 'smooth';
    el.scrollTop = el.scrollHeight;
  }

  function copyText(btn) {
    var body = btn.closest('.ai-msg-body') || btn.parentElement;
    var content = body.querySelector('.ai-msg-content') || body;
    var text = content.textContent.replace(/[📋✅]/g, '').trim();
    navigator.clipboard.writeText(text).then(function() {
      btn.innerHTML = '<i class="bx bx-check"></i> Copy';
      btn.classList.add('copied');
      setTimeout(function() { btn.innerHTML = '<i class="bx bx-copy"></i> Copy'; btn.classList.remove('copied'); }, 1500);
    });
  }

  function appendMsg(container, text, isUser, langAr) {
    var div = document.createElement('div');
    div.className = 'ai-msg ' + (isUser ? 'ai-user' : 'ai-reply') + (langAr ? ' ar' : '');
    var copyLabel = langAr ? 'نسخ' : 'Copy';
    var copyBtn = '<button class="ai-copy" onclick="copyText(this)" title="' + (langAr ? 'نسخ' : 'Copy') + '"><i class="bx bx-copy"></i> ' + copyLabel + '</button>';
    div.innerHTML = '<div class="ai-msg-avatar"><i class="bx ' + (isUser ? 'bx-user' : 'bx-bot') + '"></i></div><div class="ai-msg-body"><div class="ai-msg-content"' + (langAr ? ' dir="auto"' : '') + '>' + text + '</div>' + copyBtn + '</div>';
    container.appendChild(div);
    scrollToBottom(container);
    // Sync to the other chat container
    var other = container.id === 'aiMsgs' ? document.getElementById('aiFullMsgs') : document.getElementById('aiMsgs');
    if (other && other !== container) {
      var clone = div.cloneNode(true);
      other.appendChild(clone);
      scrollToBottom(other);
    }
  }

  function appendFileMsg(container, file, langAr) {
    var div = document.createElement('div');
    div.className = 'ai-msg ai-user' + (langAr ? ' ar' : '');
    var html = '<div class="ai-msg-avatar"><i class="bx bx-user"></i></div><div class="ai-msg-body"><div class="ai-msg-content"><div class="ai-file">';
    if (file.type === 'image') {
      html += '<div class="ai-file-img-wrap"><img class="ai-file-img" src="' + file.data + '" alt="' + esc(file.name) + '"></div>';
    }
    if (file.type === 'text') {
      var preview = file.text ? file.text.slice(0, 200) + (file.text.length > 200 ? '...' : '') : '';
      html += '<div class="ai-file-text"><pre>' + esc(preview) + '</pre></div>';
    }
    if (file.type === 'document') {
      html += '<div class="ai-file-doc"><i class="bx bxs-file-pdf"></i><span>PDF document</span></div>';
    }
    html += '<div class="ai-file-info"><i class="bx bx-file"></i><span><strong>' + esc(file.name) + '</strong> (' + file.size + ')</span></div></div>' + (langAr ? '<button class="ai-copy" onclick="copyText(this)" title="نسخ"><i class="bx bx-copy"></i> نسخ</button>' : '<button class="ai-copy" onclick="copyText(this)" title="Copy"><i class="bx bx-copy"></i> Copy</button>') + '</div></div>';
    div.innerHTML = html;
    container.appendChild(div);
    scrollToBottom(container);
    var other = container.id === 'aiMsgs' ? document.getElementById('aiFullMsgs') : null;
    if (!other) other = container.id === 'aiFullMsgs' ? document.getElementById('aiMsgs') : null;
    if (other && other !== container) {
      var clone = div.cloneNode(true);
      other.appendChild(clone);
      scrollToBottom(other);
    }
  }

  function showTyping(container) {
    var div = document.createElement('div');
    div.className = 'ai-msg ai-reply ai-typing';
    div.id = 'aiTyping';
    div.innerHTML = '<div class="ai-msg-avatar"><i class="bx bx-bot"></i></div><div class="ai-msg-content"><span class="typing-text">🧠 Thinking</span><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>';
    container.appendChild(div);
    scrollToBottom(container);
    var other = container.id === 'aiMsgs' ? document.getElementById('aiFullMsgs') : document.getElementById('aiMsgs');
    if (other && other !== container) {
      var clone = div.cloneNode(true);
      clone.id = 'aiTypingClone';
      other.appendChild(clone);
      scrollToBottom(other);
    }
  }

  function hideTyping() {
    document.querySelectorAll('.ai-typing').forEach(function(el){ el.remove(); });
  }

  function setPlaceholder(el) {
    if (!el) return;
    el.placeholder = isArabic(el.value) ? 'اسألني أي حاجة...' : 'Ask me anything...';
  }

  /* === Knowledge Base (fallback) — works fully offline === */
  var kb = [
    // greetings
    {tags:['السلام','مرحبا','اهلا','hello','hi','hey','صباح','مساء','مساء الخير','good morning','good evening'],
     en: '👋 Hello! Welcome to <strong>'+teamName+'</strong>! How can I help you today?',
     ar: '👋 مرحباً! أهلاً بيك في <strong>'+teamName+'</strong>! أنا مساعدك الذكي.'},
    {tags:['شكر','thanks','thank','متشكر','تسلم','تسلمي','thx'],
     en: '😊 You\'re welcome! I\'m here anytime.',
     ar: '😊 عفواً! أنا موجود في أي وقت.'},
    {tags:['مع السلامة','bye','goodbye','سلام','تصبح','good night','night'],
     en: '👋 Goodbye! Come back anytime.',
     ar: '👋 مع السلامة! ارجع لما تحب.'},
    {tags:['ازيك','عامل','اخبار','how are','كيف','حالك'],
     en: '🙂 I\'m great, thanks for asking! How can I help you?',
     ar: '🙂 أنا تمام، شكراً لسؤالك! إزاي أقدر أساعدك؟'},
    {tags:['اسمك','اسم','what is your name','who are you','مين انت'],
     en: '🤖 I\'m the <strong>'+teamName+'</strong> AI assistant. I speak English & Arabic!',
     ar: '🤖 أنا مساعد <strong>'+teamName+'</strong> الذكي. بتكلم عربي وإنجليزي!'},

    // platform overview
    {tags:['منصة','الموقع','ايه','إيه','what is',"what's",'about','tell me about','note','معلومات عن','المنصة','المنصه','السيستم'],
     en: '<strong>'+teamName+'</strong> is a team management platform with sections: Tasks, Meetings, Ratings, Performance, Finances, Schedule, Learning. Navigate using the sidebar on the left.',
     ar: '<strong>'+teamName+'</strong> منصة إدارة فريق فيها: المهام، الاجتماعات، التقييم، الأداء، المالية، الجدول، التعلم. استخدم القائمة الجانبية.'},
    {tags:['فكرة','بيان','رؤية','مهمة','mission','vision','purpose'],
     en: '🎯 <strong>'+teamName+'</strong> helps teams collaborate, track progress, and grow together through transparent tasks, ratings, and learning.',
     ar: '🎯 <strong>'+teamName+'</strong> بتساعد الفرق تتعاون وتتابع التقدم وتتطور مع بعض بالمهام والتقييم والتعلم.'},
    {tags:['مستخدمين','فريق','team','members','اعضاء','أعضاء'],
     en: '👥 Your team has members with roles (Admin, Member, etc). Each person has tasks, ratings, and a profile.',
     ar: '👥 الفريق فيه أعضاء بصلاحيات (Admin, Member). كل واحد عنده مهام وتقييم وبروفايل.'},

    // tasks
    {tags:['مهام','تاسكات','تاسك','تسليم','submit','رفع','upload','تسليم','task','tasks'],
     en: '📋 <strong>Tasks:</strong><br>• <strong>New:</strong> Upload file + comment, click Submit.<br>• <strong>Under Review:</strong> Waiting for evaluation.<br>• <strong>Completed:</strong> Has a score (1-5 stars).<br>Use the search bar to filter tasks.',
     ar: '📋 <strong>المهام:</strong><br>• <strong>New:</strong> ارفع ملف + تعليق، اضغط Submit.<br>• <strong>Under Review:</strong> قيد التقييم.<br>• <strong>Completed:</strong> ليها تقييم (1-5 نجوم).<br>استخدم البحث لتصفية المهام.'},
    {tags:['تسليم','deadline','تسليم','تاريخ','time','وقت'],
     en: '⏰ Each task has a submission deadline. Check the date on the task card. Late submissions may affect your rating.',
     ar: '⏰ كل مهمة ليها تاريخ تسليم. تأكد من التاريخ على البطاقة. التسليم المتأخر ممكن يأثر على تقييمك.'},
    {tags:['ملف','files','file','attach','رفع','upload files'],
     en: '📎 You can upload files (images, PDFs, docs) when submitting a task. Click upload, select files, add a comment, then Submit.',
     ar: '📎 تقدر ترفع ملفات (صور، PDF، مستندات) لما تسلم مهمة. اضغط رفع، اختار الملفات، أضف تعليق، واضغط Submit.'},

    // meetings
    {tags:['اجتماع','اجتماعات','meeting','سوشل','ميتينج','اجتمع'],
     en: '🎥 <strong>Meetings:</strong><br>• Click <strong>Start Meeting</strong> to begin recording.<br>• Click <strong>Stop</strong> when done.<br>• Recorded meetings appear in the history.',
     ar: '🎥 <strong>الاجتماعات:</strong><br>• اضغط <strong>Start Meeting</strong> عشان تبدأ تسجيل.<br>• اضغط <strong>Stop</strong> عشان تنهي.<br>• الاجتماعات المسجلة بتظهر في التاريخ.'},
    {tags:['تسجيل','record','video','كاميرا','camera'],
     en: '🎥 To record a meeting: go to Meetings page → Start Meeting → Allow camera/mic → Stop when done. The recording saves automatically.',
     ar: '🎥 عشان تسجل اجتماع: روح صفحة Meetings → Start Meeting → سمح بالكاميرا والميكروفون → Stop لما تخلص. التسجيل بيحفظ تلقائياً.'},

    // ratings
    {tags:['تقييم','rating','نجوم','stars','score','تصنيف','تقيم','التقييم'],
     en: '⭐ <strong>Rating:</strong><br>• Each completed task gets 1-5 stars.<br>• Your average rating is shown on the Ratings page.<br>• Higher rating = better performance.',
     ar: '⭐ <strong>التقييم:</strong><br>• كل مهمة كاملة بتاخد من 1 لـ 5 نجوم.<br>• متوسط تقييمك بيظهر في صفحة Ratings.<br>• التقييم الأعلى = أداء أفضل.'},
    {tags:['مين','أعلى','top','best','اعلى','highest'],
     en: '🏆 Check the <strong>Ratings</strong> page to see who has the highest average. Team leaderboard is also on the Performance page.',
     ar: '🏆 تفقد صفحة <strong>Ratings</strong> عشان تشوف مين عنده أعلى متوسط. ترتيب الفريق كمان في صفحة Performance.'},

    // performance
    {tags:['أداء','اداء','performance','ترتيب','leaderboard','منافسة','تنافس'],
     en: '📊 <strong>Performance:</strong> VS animation shows members competing. After the animation, score cards display detailed results. Compare your stats!',
     ar: '📊 <strong>أداء الفريق:</strong> أنيميشن تنافس بين الأعضاء. بعد الأنيميشن بتظهر بطاقات النتائج التفصيلية. قارن إحصائياتك!'},
    {tags:['مقارنة','compare','VS','vs','مين احسن'],
     en: '📊 The Performance page runs a VS battle animation between team members, then shows score cards with detailed stats.',
     ar: '📊 صفحة Performance بتعمل أنيميشن تنافس بين أعضاء الفريق، وبعدين بتظهر بطاقات النتائج.'},

    // finances
    {tags:['ميزانية','finance','فلوس','مصروفات','budget','money','مالية','حسابات','دفع','payment','paid'],
     en: '💰 <strong>Finances:</strong><br>• Your paid amount<br>• Total team paid<br>• Remaining from E£5,000 budget<br>Track all financial transactions on the Finances page.',
     ar: '💰 <strong>المالية:</strong><br>• المبلغ اللي دفعته<br>• إجمالي الفريق<br>• المتبقي من ميزانية E£5,000<br>تتبع كل المعاملات المالية.'},
    {tags:['مرتب','salary','مرتبات','راتب','pay','مرتبات'],
     en: '💰 The team budget is E£5,000. Each member\'s payments and remaining balance are shown on the Finances page.',
     ar: '💰 ميزانية الفريق E£5,000. مدفوعات كل عضو والرصيد المتبقي بيظهروا في صفحة Finances.'},

    // schedule
    {tags:['جدول','مواعيد','schedule','calendar','deadline','تقويم','event'],
     en: '📅 <strong>Schedule:</strong> Interactive calendar. Dates with dots have events. Click to see details.',
     ar: '📅 <strong>الجدول:</strong> تقويم تفاعلي. التواريخ اللي عليها نقاط فيها أحداث. اضغط عشان تشوف التفاصيل.'},
    {tags:['حدث','events','مناسبة','occasion'],
     en: '📅 Events show as dots on calendar dates. Click any date with a dot to view event details.',
     ar: '📅 الأحداث بتظهر كنقاط على التواريخ في التقويم. اضغط على تاريخ عليه نقطة عشان تشوف التفاصيل.'},

    // learning
    {tags:['تعلم','learning','learn','موارد','resources','كورس','course','study','دورات'],
     en: '📚 <strong>Learning:</strong> Resources organized by department:<br>• Design<br>• Development<br>• Marketing<br>• Management<br>Browse and access learning materials.',
     ar: '📚 <strong>التعلم:</strong> موارد مقسمة حسب القسم:<br>• التصميم<br>• التطوير<br>• التسويق<br>• الإدارة<br>تصفح المواد التعليمية.'},
    {tags:['ديزاين','design','frontend','فرونت','back','ui','ux'],
     en: '🎨 Design resources are in the Learning section under the Design department.',
     ar: '🎨 موارد التصميم في قسم Learning تحت قسم Design.'},
    {tags:['برمجة','development','dev','develop','programming','كود','code'],
     en: '💻 Development resources are in the Learning section under the Dev department.',
     ar: '💻 موارد التطوير في قسم Learning تحت قسم Dev.'},
    {tags:['تسويق','marketing','market'],
     en: '📈 Marketing resources are in the Learning section under the Marketing department.',
     ar: '📈 موارد التسويق في قسم Learning تحت قسم Marketing.'},
    {tags:['ادارة','management','manage','إدارة','manager'],
     en: '📋 Management resources are in the Learning section under the Management department.',
     ar: '📋 موارد الإدارة في قسم Learning تحت قسم Management.'},

    // notifications
    {tags:['اشعارات','notification','تنبيهات','notif','bell','جرس','نوتیفيكيشن'],
     en: '🔔 <strong>Notifications:</strong> Click the bell icon in the top bar. Full notification history on the Notifications page. Red dot means new alerts.',
     ar: '🔔 <strong>الإشعارات:</strong> اضغط على أيقونة الجرس في الأعلى. التاريخ الكامل في صفحة Notifications. النقطة الحمرا معناه فيه إشعار جديد.'},

    // account / profile
    {tags:['حساب','account','profile','بروفايل','يوزر','user','username'],
     en: '👤 <strong>Account:</strong> You can update:<br>• Name<br>• Email<br>• Role<br>• Team<br>• Password<br>Go to the Account page to make changes.',
     ar: '👤 <strong>الحساب:</strong> تقدر تعدل:<br>• الاسم<br>• البريد<br>• الدور<br>• الفريق<br>• كلمة السر<br>روح لصفحة Account عشان تغير.'},
    {tags:['باسورد','password','كلمة السر','سر','تغيير','change password'],
     en: '🔑 Go to Account page → Change Password → enter old + new password → Save.',
     ar: '🔑 روح لصفحة Account → Change Password → اكتب القديم + الجديد → Save.'},
    {tags:['بريد','email','ايميل','إيميل','change email'],
     en: '📧 Go to Account page to update your email address.',
     ar: '📧 روح لصفحة Account عشان تغير بريدك الإلكتروني.'},

    // settings
    {tags:['إعدادات','ضبط','settings','theme','mode','وضع','داكن','dark','light','نضام'],
     en: '⚙️ <strong>Settings:</strong> You can customize:<br>• Dark/Light mode<br>• Notifications on/off<br>• Language (English/Arabic)<br>• Timezone<br>• Font<br>• Accent color',
     ar: '⚙️ <strong>الإعدادات:</strong> تقدر تخصص:<br>• الوضع الداكن/الفاتح<br>• الإشعارات تشغيل/إيقاف<br>• اللغة (عربي/إنجليزي)<br>• المنطقة الزمنية<br>• الخط<br>• لون الواجهة'},
    {tags:['داكن','dark','مظلم','night mode','الوضع'],
     en: '🌙 Go to Settings → toggle Dark/Light mode. Dark mode is easier on the eyes at night.',
     ar: '🌙 روح للإعدادات وغير بين Dark/Light mode. الوضع الداكن مريح للعين بالليل.'},
    {tags:['لغة','language','lang','عربي','english','عربى'],
     en: '🌐 Go to Settings → Language → choose English or Arabic. The interface and AI assistant will switch.',
     ar: '🌐 روح للإعدادات → Language → اختار English أو العربية. الواجهة والمساعد هيتغيروا.'},

    // navigation
    {tags:['القائمة','التنقل','navigate','sidebar','menu','قائمة','جاب','جانبية','شريط'],
     en: '🧭 Use the <strong>sidebar</strong> on the left to navigate. On mobile, tap the ☐ icon to open it.',
     ar: '🧭 استخدم القائمة <strong>الجانبية</strong> على الشمال. في الموبايل، اضغط ☐ عشان تفتحها.'},
    {tags:['بحث','search','find','filter','تصفية'],
     en: '🔍 Use the <strong>search bar</strong> at the top to filter tasks and find what you need quickly.',
     ar: '🔍 استخدم <strong>شريط البحث</strong> في الأعلى لتصفية المهام وإيجاد اللي عايزه بسرعة.'},
    {tags:['هوم','home','الرئيسية','الرئيسيه'],
     en: '🏠 The <strong>Home</strong> page gives you an overview: recent tasks, upcoming meetings, and quick stats.',
     ar: '🏠 صفحة <strong>Home</strong> بتعطيك نظرة عامة: المهام الأخيرة، الاجتماعات القادمة، وإحصائيات سريعة.'},

    // help / support
    {tags:['مساعدة','help','دعم','support','faq','تواصل','اتصال'],
     en: '❓ <strong>Help:</strong> Visit the Help page for FAQ and a contact form. Fill in subject + message and send. We\'ll get back to you!',
     ar: '❓ <strong>المساعدة:</strong> زر صفحة Help عشان تشوف الأسئلة الشائعة ونموذج التواصل. اكتب الموضوع + الرسالة وإحنا هنرد عليك!'},
    {tags:['مشكلة','مشكله','problem','error','غلط','غلطه','bug','report','ابلاغ'],
     en: '🐛 If you found a bug or have an issue, go to Help → contact form and describe the problem. We\'ll fix it ASAP!',
     ar: '🐛 لو لقيت مشكلة أو خطأ، روح لصفحة Help → نموذج التواصل واشرح المشكلة. هنصلحها بسرعة!'},

    // ai assistant
    {tags:['مساعد','ذكاء','ai','assistant','bot','chat','شات','شات بوت'],
     en: '🤖 I\'m the <strong>'+teamName+' AI Assistant</strong>! I speak English & Arabic. You can ask me about the platform, upload files, or just chat!',
     ar: '🤖 أنا مساعد <strong>'+teamName+'</strong> الذكي! بتكلم عربي وإنجليزي. تقدر تسألني عن المنصة، ترفع ملفات، أو تتكلم عادي!'},
    {tags:['كود','code','برمجة','programming','script','سكربت'],
     en: '💻 You can upload code/text files to me and I\'ll analyze them! Just click the 📎 button and select your file.',
     ar: '💻 تقدر ترفعلي ملفات كود أو نص وحللها! بس اضغط على زر 📎 واختار ملفك.'},

    // features
    {tags:['ميزات','features','مميزات','بتعمل','can you','تقدر'],
     en: '💡 I can help you with:<br>• Explaining platform features<br>• Answering questions<br>• Analyzing uploaded files (images, code, text)<br>• Task, meeting, rating info<br>Just ask!',
     ar: '💡 أنا بقدر أساعدك ب:<br>• شرح ميزات المنصة<br>• الإجابة على أسئلتك<br>• تحليل الملفات المرفوعة (صور، كود، نص)<br>• معلومات المهام والاجتماعات والتقييم<br>فقط اسأل!'},

    // colors theme
    {tags:['لون','accent','color','الوان','ألوان'],
     en: '🎨 You can change the accent color in Settings. Pick your favorite!',
     ar: '🎨 تقدر تغير لون الواجهة في الإعدادات. اختار اللي يعجبك!'},

    // quick tips
    {tags:['نصيحة','tip','tips','حيلة','shortcut','اختصار'],
     en: '💡 Quick tip: Use the search bar to quickly filter tasks. Press Enter to search!',
     ar: '💡 نصيحة: استخدم شريط البحث عشان تصفي المهام بسرعة. اضغط Enter للبحث!'},

    // follow-up / context
    {tags:['مش فاهم','فهمت','ايوه','ok','understand','got it','تمام','اهه','أها','كده','ايوه','yes'],
     en: '👍 Great! If you need more help, just ask. I\'m here!',
     ar: '👍 تمام! لو محتاج حاجة تاني، بس اسأل. أنا موجود!'},
    {tags:['تاني',' مرة','again','repeat','redo','re','عاود','رجع'],
     en: '🔄 Sure! Which part would you like me to explain again in more detail?',
     ar: '🔄 طبعاً! أي جزء عايزني أشرحه تاني بتفصيل أكتر؟'},
    {tags:['مش','not','لا','no','غلط','wrong','incorrect','مش كده','مش دا'],
     en: '😅 Sorry about that! Let me try again. What specifically is confusing?',
     ar: '😅 آسف! خليني أحاول تاني. إيه بالضبط اللي مش واضح؟'}
  ];

  function kbReply(q) {
    var ql = q.toLowerCase().replace(/[^\w\s\u0600-\u06FF]/g,'');
    var words = ql.split(/\s+/).filter(function(w){ return w.length > 1 });
    var best = null, bestScore = 0;
    kb.forEach(function(entry) {
      var score = 0;
      entry.tags.forEach(function(tag) {
        var t = tag.toLowerCase();
        if (ql.indexOf(t) !== -1) score += 5;
        words.forEach(function(w) {
          if (t.indexOf(w) !== -1) score += 2;
          if (w.indexOf(t) !== -1) score += 3;
        });
      });
      if (score > bestScore) { bestScore = score; best = entry; }
    });
    if (best && bestScore >= 7) return {text: isArabic(q) ? best.ar : best.en, arabic: isArabic(q), instant: true};
    if (isArabic(q)) return {text: '🤔 مش فاهم. جرب تسأل عن: المهام، الاجتماعات، التقييم، الأداء، المالية، الجدول، التعلم، الإعدادات، الحساب، أو ارفع ملف.', arabic: true};
    return {text: '🤔 I\'m not sure. Try asking about: tasks, meetings, ratings, performance, finances, schedule, learning, settings, account, or upload a file.', arabic: false};
  }

  /* === File helpers === */
  function readFileAsText(file) {
    return new Promise(function(resolve) {
      var r = new FileReader();
      r.onload = function() { resolve(r.result); };
      r.readAsText(file);
    });
  }

  function readFileAsDataURL(file) {
    return new Promise(function(resolve) {
      var r = new FileReader();
      r.onload = function() { resolve(r.result); };
      r.readAsDataURL(file);
    });
  }

  function formatSize(bytes) {
    if (bytes < 1024) return bytes + 'B';
    if (bytes < 1048576) return (bytes/1024).toFixed(1) + 'KB';
    return (bytes/1048576).toFixed(1) + 'MB';
  }

  function renderChips(chipsId) {
    var el = document.getElementById(chipsId);
    if (!el) return;
    el.innerHTML = '';
    pendingFiles.forEach(function(f, i) {
      var chip = document.createElement('span');
      chip.className = 'ai-chip';
      chip.innerHTML = esc(f.name) + ' <i class="bx bx-x" data-idx="' + i + '"></i>';
      chip.querySelector('i').onclick = function() {
        pendingFiles.splice(parseInt(this.dataset.idx), 1);
        renderChips(chipsId);
        var uploadBtn = document.getElementById(chipsId === 'aiChips' ? 'aiUpload' : 'aiFullUpload');
        if (uploadBtn) uploadBtn.classList.toggle('has-file', pendingFiles.length > 0);
      };
      el.appendChild(chip);
    });
  }

  function handleFiles(fileInput, uploadBtn, chipsId, msgs, lang) {
    var files = fileInput.files;
    if (!files || !files.length) return;
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      if (f.size > MAX_FILE_SIZE) {
        appendMsg(msgs, '⚠️ "' + esc(f.name) + '" ' + (isArabic(lang) ? 'حجمه كبير (أقصى حد 10MB)' : 'is too large (max 10MB)'), false, isArabic(lang));
        continue;
      }
      var ext = f.name.split('.').pop().toLowerCase();
      var type = 'unknown';
      if (TEXT_EXTS[ext] !== undefined) type = 'text';
      else if (IMG_EXTS[ext] !== undefined) type = 'image';
      else if (DOC_EXTS[ext] !== undefined) type = 'document';
      else { appendMsg(msgs, '⚠️ "' + esc(f.name) + '" ' + (isArabic(lang) ? 'نوع مش مدعوم. ادعم txt, png, jpg, gif, pdf, webp' : 'type not supported. I support txt, png, jpg, gif, pdf, webp'), false, isArabic(lang)); continue; }
      pendingFiles.push({file: f, name: f.name, type: type, ext: ext, size: formatSize(f.size)});
    }
    fileInput.value = '';
    if (uploadBtn) uploadBtn.classList.toggle('has-file', pendingFiles.length > 0);
    renderChips(chipsId);
  }

  /* === Gemini AI with file support & memory === */
  function askGeminiWithFiles(q, files) {
    var lang = isArabic(q) ? 'Arabic' : 'English';
    var parts = [];

    // Determine if user is asking about an uploaded file (explain/read/شرح)
    var hasExplainIntent = /شرح|حلل|اقرأ|قراءة|تلخيص|لخص|فسر|explain|analyze|read|summarize|interpret/i.test(q);
    var isFollowUp = !files.length && convHistory.length > 0 && q.length > 0;

    // Add file contents
    var textParts = [];
    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      if (f.type === 'image' || f.type === 'document') {
        if (textParts.length) {
          parts.push({text: textParts.join('\n---\n')});
          textParts = [];
        }
        var mime = f.type === 'image' ? (IMG_EXTS[f.ext] || 'image/png') : (DOC_EXTS[f.ext] || 'application/pdf');
        parts.push({inlineData: {mimeType: mime, data: f.data.split(',')[1]}});
      }
    }
    if (!textParts.length && !parts.length) textParts.push('');
    textParts.push('');

    var prompt = 'You are an AI tutor and assistant for "'+teamName+'", a team platform. Respond in '+lang+'. Be friendly, thorough, and helpful.';

    if (files.length) {
      var fileList = files.map(function(f){ return f.name + ' (' + f.size + ')' }).join(', ');
      prompt += '\n\nThe user attached the following file(s): ' + fileList;

      if (hasExplainIntent) {
        prompt += '\n\nRead the attached file(s) COMPLETELY and THOROUGHLY. Then provide a detailed explanation that includes:\n- A clear overview of what the content is about\n- Key points and main ideas broken down into sections\n- Important details, examples, or code snippets\n- A structured format using headings, bullet points, and numbered lists\n- Use <h3> tags for section headings, <ul>/<ol> for lists, <strong> for emphasis\n- If code, use <pre><code> blocks\n- Make the response visually organized and easy to read';
      } else {
        prompt += '\n\nRead the attached file(s) and respond to the user\'s request about them. Be thorough and provide well-structured answers.';
      }
    }

    if (isFollowUp) {
      prompt += '\n\nThe user is following up on our conversation. Consider what was discussed before and respond naturally.';
    }

    var parts2 = [];
    if (textParts.length) {
      for (var j = 0; j < textParts.length; j++) {
        if (textParts[j].trim()) parts2.push({text: textParts[j]});
      }
    }
    parts2 = parts.concat(parts2);

    var userText = q || (lang === 'Arabic' ? 'اقرأ و حلل و اشرح الملفات المرفوعة بالتفصيل' : 'Read and explain the attached files in detail');
    parts2.push({text: prompt + '\n\n' + userText});

    // Build conversation context from history
    var contents = [];
    for (var h = 0; h < convHistory.length; h++) {
      contents.push({role: convHistory[h].role, parts: [{text: convHistory[h].text}]});
    }
    contents.push({role:'user', parts: parts2});

    var body = JSON.stringify({
      contents: contents,
      generationConfig:{temperature:0.6, maxOutputTokens:8192, topP:0.95}
    });

    function doFetch() {
      return fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key='+geminiKey, {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body: body
      })
      .then(function(r){
        if (r.ok) return r.json();
        return r.json().then(function(e) { throw e.error || {code: r.status}; });
      })
      .then(function(d){
        if(d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts) {
          var reply = d.candidates[0].content.parts[0].text;
          convHistory.push({role:'user', text: q});
          convHistory.push({role:'model', text: reply});
          if (convHistory.length > 20) convHistory.splice(0, 2);
          return reply;
        }
        throw {code: 0};
      });
    }

    function fetchWithRetry(retries, delay) {
      return doFetch().catch(function(err) {
        if (retries > 0 && (err.code === 429 || err.code === 503)) {
          return new Promise(function(r) { setTimeout(r, delay); })
            .then(function() { return fetchWithRetry(retries - 1, delay * 1.5); });
        }
        throw err;
      });
    }

    return fetchWithRetry(3, 2000);
  }

  /* === Send === */
  function sendMsg(msgs, input, sendBtn, fileInput, uploadBtn, chipsId) {
    var q = input.value.trim();
    var hasFiles = pendingFiles.length > 0;
    if (!q && !hasFiles) return;

    // For simple text queries (no files), check KB first — reply instantly, no thinking
    if (!hasFiles && q) {
      var kbResult = kbReply(q);
      if (kbResult && kbResult.instant) {
        input.value = '';
        input.style.height = 'auto';
        setPlaceholder(input);
        appendMsg(msgs, esc(q), true, isArabic(q));
        appendMsg(msgs, kbResult.text, false, kbResult.arabic);
        convHistory.push({role:'user', text: q});
        convHistory.push({role:'model', text: kbResult.text});
        if (convHistory.length > 20) convHistory.splice(0, 2);
        sendBtn.disabled = false;
        if (input) input.focus();
        return;
      }
    }

    // Files are involved or KB didn't match → show previews, thinking, call Gemini
    var filesToSend = hasFiles ? pendingFiles.slice() : [];
    pendingFiles = [];
    if (uploadBtn) uploadBtn.classList.remove('has-file');
    if (chipsId) { var chipsEl = document.getElementById(chipsId); if (chipsEl) chipsEl.innerHTML = ''; }

    sendBtn.disabled = true;

    var readPromises = filesToSend.map(function(f) {
      if (f.type === 'image') return readFileAsDataURL(f.file).then(function(url) { f.data = url; });
      if (f.type === 'text') return readFileAsText(f.file).then(function(text) { f.text = text; });
      if (f.type === 'document') return readFileAsDataURL(f.file).then(function(url) { f.data = url; });
      return Promise.resolve();
    });

    Promise.all(readPromises).then(function() {
      var fileLang = isArabic(q);
      for (var i = 0; i < filesToSend.length; i++) {
        appendFileMsg(msgs, filesToSend[i], fileLang);
      }
      if (q) {
        input.value = '';
        input.style.height = 'auto';
        setPlaceholder(input);
        appendMsg(msgs, esc(q), true, isArabic(q));
      }
      showTyping(msgs);
      var typingTimer = setTimeout(function() {
        hideTyping();
        var timeoutMsg = isArabic(q || '') ? '⏱️ عذراً، الاستجابة أخذت وقت أطول من المتوقع. جرب تسأل سؤال أقصر أو اسأل عن حاجة تانية.' : '⏱️ Sorry, the response is taking too long. Try a shorter question or ask about something else.';
        appendMsg(msgs, timeoutMsg, false, isArabic(q || ''));
        sendBtn.disabled = false;
        if (input) input.focus();
      }, 60000);

      var textParts = [];
      if (q) textParts.push(q);
      for (var j = 0; j < filesToSend.length; j++) {
        if (filesToSend[j].type === 'text' && filesToSend[j].text) {
          textParts.push('\nFile "' + filesToSend[j].name + '":\n```\n' + filesToSend[j].text + '\n```');
        }
      }
      var query = textParts.join('\n\n');

      return askGeminiWithFiles(query, filesToSend).then(function(reply) {
        clearTimeout(typingTimer);
        hideTyping();
        appendMsg(msgs, reply.replace(/\n/g,'<br>'), false, isArabic(reply));
        sendBtn.disabled = false;
        if (input) input.focus();
      }).catch(function(err) {
        clearTimeout(typingTimer);
        hideTyping();
        console.warn('AI API error:', err);
        var hasFiles = filesToSend.length > 0;
        var noApi;
        if (hasFiles && isArabic(q || '')) {
          noApi = '📄 تم استلام ملفاتك  <strong>' + filesToSend.map(function(f){ return esc(f.name); }).join(', ') + '</strong>.\n⚠️ الذكاء الاصطناعي مشغول دلوقتي. كلمني تاني وهيكون جاهز!\nأو جرب تسأل عن: <strong>المهام، الاجتماعات، التقييم، الأداء، المالية، الجدول، التعلم، الإعدادات</strong>.';
        } else if (hasFiles) {
          noApi = '📄 Got your file(s): <strong>' + filesToSend.map(function(f){ return esc(f.name); }).join(', ') + '</strong>.\n⚠️ AI is busy right now. Try again in a moment!\nOr ask about: <strong>tasks, meetings, ratings, performance, finances, schedule, learning, settings</strong>.';
        } else {
          noApi = isArabic(q || '')
            ? '⚠️ الذكاء الاصطناعي مشغول شوية. جرب تكتب كلمتك تاني بعد دقيقة.'
            : '⚠️ AI is busy. Please try again in a moment.';
        }
        appendMsg(msgs, noApi.replace(/\n/g,'<br>'), false, isArabic(q || ''));
        sendBtn.disabled = false;
        if (input) input.focus();
      });
    });
  }

  function setupChat(inputId, msgsId, sendId, fileId, uploadId, chipsId) {
    var msgs = document.getElementById(msgsId);
    var input = document.getElementById(inputId);
    var send = document.getElementById(sendId);
    var fileInput = document.getElementById(fileId);
    var uploadBtn = document.getElementById(uploadId);
    if (!msgs || !input || !send) return;

    setPlaceholder(input);

    if (fileInput && uploadBtn) {
      uploadBtn.addEventListener('click', function() { fileInput.click(); });
      fileInput.addEventListener('change', function() {
        handleFiles(fileInput, uploadBtn, chipsId, msgs, input.value);
      });
    }

    input.addEventListener('input', function() {
      setPlaceholder(this);
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 80) + 'px';
    });
    input.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(msgs, input, send, fileInput, uploadBtn, chipsId); }
    });
    send.addEventListener('click', function() { sendMsg(msgs, input, send, fileInput, uploadBtn, chipsId); });
    input.focus();
  }

  /* === Init === */
  document.addEventListener('DOMContentLoaded', function() {
    var fab = document.getElementById('aiFab');
    var panel = document.getElementById('aiPanel');
    var closeBtn = document.getElementById('aiClose');
    var zoomBtn = document.getElementById('aiZoom');
    var fullPageBtn = document.getElementById('aiFullPage');
    var isOpen = false;

    if (fab) {
      setupChat('aiInput', 'aiMsgs', 'aiSend', 'aiFile', 'aiUpload', 'aiChips');
      function toggle() {
        isOpen = !isOpen;
        panel.classList.toggle('open', isOpen);
        panel.classList.remove('focus');
        fab.classList.toggle('open', isOpen);
        if (zoomBtn) { zoomBtn.querySelector('i').className = 'bx bx-expand'; zoomBtn.title = 'Focus mode'; }
        if (isOpen) { var inp = document.getElementById('aiInput'); if (inp) inp.focus(); }
      }
      fab.addEventListener('click', toggle);
      if (closeBtn) closeBtn.addEventListener('click', toggle);

      // Zoom: toggle focus mode on floating panel
      if (zoomBtn) zoomBtn.addEventListener('click', function() {
        var isFocus = panel.classList.toggle('focus');
        zoomBtn.querySelector('i').className = isFocus ? 'bx bx-minimize' : 'bx bx-expand';
        zoomBtn.title = isFocus ? 'Minimize' : 'Focus mode';
        if (isFocus) {
          isOpen = true;
          panel.classList.add('open');
          fab.classList.add('open');
          var msgs = document.getElementById('aiMsgs');
          if (msgs) scrollToBottom(msgs);
        }
        var inp = document.getElementById('aiInput');
        if (inp) inp.focus();
      });

      // Full page: navigate to AI page
      if (fullPageBtn) fullPageBtn.addEventListener('click', function() {
        isOpen = false;
        panel.classList.remove('open', 'focus');
        fab.classList.remove('open');
        if (window.showPage) window.showPage('ai');
      });
    }

    /* Keyboard shortcut: Ctrl+Shift+A to toggle AI focus from any page */
    document.addEventListener('keydown', function(e) {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === 'a' || e.key === 'A')) {
        e.preventDefault();
        if (!panel) return;
        var isFocus = panel.classList.contains('focus');
        if (panel.classList.contains('open') && isFocus) {
          panel.classList.remove('focus', 'open');
          if (fab) fab.classList.remove('open');
          if (zoomBtn) { zoomBtn.querySelector('i').className = 'bx bx-expand'; zoomBtn.title = 'Focus mode'; }
          isOpen = false;
        } else {
          panel.classList.add('focus', 'open');
          if (fab) fab.classList.add('open');
          if (zoomBtn) { zoomBtn.querySelector('i').className = 'bx bx-minimize'; zoomBtn.title = 'Minimize'; }
          isOpen = true;
          var msgs = document.getElementById('aiMsgs');
          if (msgs) scrollToBottom(msgs);
          var inp = document.getElementById('aiInput');
          if (inp) setTimeout(function() { inp.focus(); }, 100);
        }
      }
    });
  });

  window.copyText = copyText;
  window.clearAiMemory = function() { convHistory = []; };

  window.initAi = function() {
    // Force clear stale cache so new HTML (buttons, etc.) loads from template
    if (window.aiLive) window.aiLive = null;
    // Reset immersive mode on fresh load
    var full = document.getElementById('aiFullPage');
    var immBtn = document.getElementById('aiImmersive');
    if (full) full.classList.remove('immersive');
    if (immBtn) { immBtn.querySelector('i').className = 'bx bx-fullscreen'; immBtn.classList.remove('active'); immBtn.title = 'Focus mode'; }
    document.documentElement.classList.remove('ai-immersive');

    // Attach immersive toggle on the full AI page button
    if (immBtn) immBtn.addEventListener('click', function() {
      var full = document.getElementById('aiFullPage');
      if (!full) return;
      var isImmersive = full.classList.toggle('immersive');
      immBtn.querySelector('i').className = isImmersive ? 'bx bx-exit-fullscreen' : 'bx bx-fullscreen';
      immBtn.classList.toggle('active', isImmersive);
      immBtn.title = isImmersive ? 'Exit focus' : 'Focus mode';
      document.documentElement.classList.toggle('ai-immersive', isImmersive);
    });

    var loader = document.getElementById('aiLoader');
    if (loader && !loader.classList.contains('hide')) {
      var texts = ['Initializing AI...', 'Loading models...', 'Almost ready...', 'Ready!'];
      var i = 0;
      var tEl = loader.querySelector('.ai-loader-text');
      var interval = setInterval(function() {
        i++;
        if (i < texts.length && tEl) tEl.textContent = texts[i];
      }, 400);
      setTimeout(function() {
        clearInterval(interval);
        if (tEl) tEl.textContent = texts[texts.length-1];
        setTimeout(function() { loader.classList.add('hide'); }, 300);
      }, 1600);
    } else if (loader) {
      loader.classList.add('hide');
    }
    setupChat('aiFullInput', 'aiFullMsgs', 'aiFullSend', 'aiFullFile', 'aiFullUpload', 'aiFullChips');
    // Copy floating panel messages to full page (skip welcome msg)
    var floatMsgs = document.getElementById('aiMsgs');
    var fullMsgs = document.getElementById('aiFullMsgs');
    if (floatMsgs && fullMsgs && fullMsgs.children.length <= 1) {
      var msgs = floatMsgs.querySelectorAll('.ai-msg');
      for (var mi = 1; mi < msgs.length; mi++) {
        var m = msgs[mi];
        if (m.id === 'aiTyping' || m.id === 'aiTypingClone') continue;
        fullMsgs.appendChild(m.cloneNode(true));
      }
      scrollToBottom(fullMsgs);
    }
  };

})();
