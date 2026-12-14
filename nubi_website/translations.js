const translations = {
  en: {
    language: {
      switchTo: 'FA',
      switchLabel: 'تغییر زبان به فارسی'
    },
    meta: {
      title: 'NMP — An agent that works where you do',
      description: 'Bring intelligence, tools and workflows together on your own devices.'
    },
    nav: {
      label: 'Primary',
      home: 'NMP home',
      product: 'Product',
      capabilities: 'Capabilities',
      ecosystem: 'Ecosystem',
      about: 'About',
      download: 'Download',
      cta: 'Explore NMP'
    },
    hero: {
      eyebrow: 'LOCAL-FIRST INTELLIGENCE',
      title: 'An agent that<br>works where<br>you do.',
      lead: 'Bring intelligence, tools and workflows <br>together on your own devices.',
      discover: 'Discover the platform',
      explore: 'Explore the architecture',
      scroll: 'Scroll to explore'
    },
    about: {
      eyebrow: 'ABOUT NMP',
      title: 'Intelligence that lives<br>where your work does.',
      lead: 'NMP is a modular, local-first agent. It runs on your own devices, connects to the apps you already use, and turns a plain request into finished work — without your data ever leaving home.',
      points: [
        { title: 'Local by default', text: 'Models, memory and files stay on your device.' },
        { title: 'Connected to your tools', text: 'Files, calendar, mail and chat — one flow.' },
        { title: 'Open and extensible', text: 'Add skills, swap models, own the stack.' }
      ],
      link: 'Explore the architecture'
    },
    window: {
      aria: 'NMP desktop app preview',
      nav: { home: 'Home', agents: 'Agents', tools: 'Tools', workflows: 'Workflows', settings: 'Settings' },
      greeting: { morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening' },
      sub: 'Your local agent is ready.',
      prompt: 'What do you want to do?',
      ideas: ['What do you want to do?', 'Summarize my meeting notes', 'Rename files in Downloads', 'Draft a reply to Sam'],
      flowTitle: 'Today’s flow',
      tasks: ['Summarize research notes', 'Organize project files', 'Plan next steps'],
      states: { pending: 'Pending', progress: 'In progress…', done: 'Completed' }
    },
    phone: {
      aria: 'NMP mobile app preview',
      time: '9:41',
      title: 'Your agent.<br>On the go.',
      prompt: 'What do you want to do?',
      cards: ['Scan &amp; organize<br>my documents', 'Plan my day', 'Draft replies<br>to my inbox'],
      tabs: { home: 'Home', agents: 'Agents', more: 'More' },
      aboutTitle: 'Built to<br>stay yours.',
      figures: ['On-device', 'Connected tools', 'Cloud uploads', 'Always ready'],
      zero: '0',
      always: '24/7',
      weekly: 'Tasks done this week'
    },
    chips: [
      { title: 'Local-first', text: 'Runs on your device' },
      { title: 'Real actions', text: 'Across your apps' }
    ],
    features: [
      { title: 'LOCAL INTELLIGENCE', text: 'Your data stays on your device.' },
      { title: 'REAL-WORLD ACTIONS', text: 'Take action across your apps and tools.' },
      { title: 'OPEN ECOSYSTEM', text: 'Build, extend and own your agent.' }
    ],
    architecture: {
      eyebrow: 'THE ARCHITECTURE',
      title: 'Local-first,<br>by design.',
      lead: 'Your data never leaves the device unless you decide it should. The agent runs where the context lives — inside your files, your apps, your day.',
      play: 'See how a task moves through the system',
      replay: 'Replay the flow',
      steps: [
        { number: '01', title: 'Everything starts on your device.', text: 'Files, notes, calendars and messages stay exactly where they are. No upload, no index in the cloud.' },
        { number: '02', title: 'The agent reasons locally.', text: 'A small, capable model plans the next step and decides which tool to reach for — on your machine.' },
        { number: '03', title: 'Actions happen in your tools.', text: 'Rename, draft, schedule, summarize. Every action is scoped, visible and reversible.' },
        { number: '04', title: 'The cloud is optional.', text: 'Reach for it only when a task needs more. You approve each call. Nothing leaves silently.' }
      ]
    },
    download: {
      eyebrow: 'GET NMP',
      title: 'Take your agent<br>wherever you work.',
      lead: 'We detected your device and picked the right build. Not what you need? Choose another platform.',
      allPlatforms: 'All platforms',
      yourDevice: 'Your device',
      soon: 'soon',
      scanning: 'Detecting your device…',
      unknown: 'Couldn’t detect your device — pick a platform',
      detected: 'Detected',
      detectedIos: 'iPhone / iPad',
      titleFor: 'NMP for {name}',
      titleIos: 'NMP for iPhone',
      otherBuilds: 'Other builds:',
      megabytes: 'MB',
      preparing: 'Preparing…',
      downloading: 'Downloading…',
      done: 'Done — check your downloads',
      arch: { x64: '64-bit', arm64: 'ARM64', armv7: '32-bit ARM' },
      platforms: {
        windows: {
          list: 'Windows 10 & 11 · 64-bit',
          req: 'Windows 10 or newer',
          note: 'Windows may show a SmartScreen prompt — choose “More info → Run anyway”.',
          x64: { sub: '64-bit installer (x64)', label: 'Download for Windows' },
          arm64: { sub: 'ARM64 installer', label: 'Download for Windows ARM' }
        },
        android: {
          list: 'Direct APK · Android 9+',
          req: 'Android 9 or newer',
          note: 'When the file finishes, open it and allow “Install unknown apps” for your browser if Android asks.',
          arm64: { sub: 'Direct APK · 64-bit (arm64-v8a)', label: 'Download APK' },
          armv7: { sub: 'Direct APK · 32-bit (armeabi-v7a)', label: 'Download APK (32-bit)' }
        },
        mac: {
          list: 'Apple Silicon & Intel',
          req: 'macOS 12 or newer',
          note: 'Open the .dmg and drag NMP into Applications.',
          arm64: { sub: 'Apple Silicon (M1 and newer)', label: 'Download for Mac' },
          x64: { sub: 'Intel Macs', label: 'Download for Mac (Intel)' }
        },
        linux: {
          list: 'AppImage · x64 & ARM64',
          req: 'glibc 2.31+',
          note: 'Make it executable with chmod +x, then run it.',
          x64: { sub: 'AppImage · 64-bit (x86_64)', label: 'Download AppImage' },
          arm64: { sub: 'AppImage · ARM64', label: 'Download AppImage (ARM64)' }
        },
        ios: {
          list: 'iPhone & iPad',
          req: 'iOS 17 or newer',
          note: 'iOS isn’t out yet. NMP is available now for Android, Windows, macOS and Linux.',
          soon: { sub: 'The iPhone app is on its way', label: 'Coming soon' }
        }
      }
    },
    footer: {
      tag: 'Modular AI for a more capable you — local-first, open, and yours.',
      newsletter: 'Product news, once a month',
      subscribe: 'Subscribe',
      emailOk: 'You’re on the list — thanks!',
      emailBad: 'Please enter a valid email address.',
      product: { title: 'Product', overview: 'Overview', about: 'About', capabilities: 'Capabilities', architecture: 'Architecture', download: 'Download' },
      download: { title: 'Download', windows: '64-bit', android: 'APK', ios: 'soon' },
      resources: { title: 'Resources', docs: 'Documentation', changelog: 'Changelog', security: 'Security', openSource: 'Open source', status: 'Status' },
      company: { title: 'Company', about: 'About us', careers: 'Careers', contact: 'Contact', privacy: 'Privacy', terms: 'Terms' },
      rights: 'All rights reserved.',
      status: 'Runs on your device',
      top: 'Back to top'
    }
  },

  fa: {
    language: {
      switchTo: 'EN',
      switchLabel: 'Switch language to English'
    },
    meta: {
      title: 'NMP — دستیاری که هر جا کار می‌کنید، همان‌جاست',
      description: 'هوش مصنوعی، ابزارها و کارهای روزمره‌تان را روی دستگاه خودتان کنار هم داشته باشید.'
    },
    nav: {
      label: 'منوی اصلی',
      home: 'صفحه‌ی اصلی NMP',
      product: 'محصول',
      capabilities: 'امکانات',
      ecosystem: 'اکوسیستم',
      about: 'درباره',
      download: 'دانلود',
      cta: 'با NMP آشنا شوید'
    },
    hero: {
      eyebrow: 'هوش مصنوعی روی دستگاه خودتان',
      title: 'دستیاری که<br>هر جا کار می‌کنید<br>همان‌جاست.',
      lead: 'هوش مصنوعی، ابزارها و کارهایتان<br>همه روی دستگاه خودتان، کنار هم.',
      discover: 'پلتفرم را ببینید',
      explore: 'ببینید چطور کار می‌کند',
      scroll: 'برای ادامه اسکرول کنید'
    },
    about: {
      eyebrow: 'درباره‌ی NMP',
      title: 'هوشی که کنار<br>کار شما می‌ماند.',
      lead: 'NMP یک دستیار ماژولار است که اول از همه روی دستگاه خودتان اجرا می‌شود. به برنامه‌هایی که هر روز استفاده می‌کنید وصل می‌شود و یک درخواست ساده را به کار تمام‌شده تبدیل می‌کند، بی‌آنکه داده‌هایتان از دستگاه بیرون برود.',
      points: [
        { title: 'همه‌چیز روی دستگاه خودتان', text: 'مدل، حافظه و فایل‌ها همان‌جا می‌مانند که هستند.' },
        { title: 'وصل به ابزارهای هر روزتان', text: 'فایل، تقویم، ایمیل و پیام‌ها، همه در یک مسیر.' },
        { title: 'باز و قابل‌گسترش', text: 'قابلیت اضافه کنید، مدل را عوض کنید و همه‌چیز دست خودتان باشد.' }
      ],
      link: 'ببینید چطور کار می‌کند'
    },
    window: {
      aria: 'پیش‌نمایش نسخه‌ی دسکتاپ NMP',
      nav: { home: 'خانه', agents: 'دستیارها', tools: 'ابزارها', workflows: 'گردش‌کارها', settings: 'تنظیمات' },
      greeting: { morning: 'صبح بخیر', afternoon: 'روز بخیر', evening: 'شب بخیر' },
      sub: 'دستیارتان آماده است.',
      prompt: 'امروز چه کار کنیم؟',
      ideas: ['امروز چه کار کنیم؟', 'یادداشت‌های جلسه را خلاصه کن', 'اسم فایل‌های پوشه‌ی دانلود را مرتب کن', 'جواب پیام سام را بنویس'],
      flowTitle: 'کارهای امروز',
      tasks: ['خلاصه‌ی یادداشت‌های تحقیق', 'مرتب‌کردن فایل‌های پروژه', 'برنامه‌ریزی قدم‌های بعدی'],
      states: { pending: 'در صف', progress: 'در حال انجام…', done: 'انجام شد' }
    },
    phone: {
      aria: 'پیش‌نمایش اپ موبایل NMP',
      time: '۹:۴۱',
      title: 'دستیار شما،<br>همیشه همراهتان.',
      prompt: 'امروز چه کار کنیم؟',
      cards: ['اسنادم را اسکن<br>و مرتب کن', 'برنامه‌ی امروزم را بچین', 'جواب ایمیل‌هایم را<br>آماده کن'],
      tabs: { home: 'خانه', agents: 'دستیارها', more: 'بیشتر' },
      aboutTitle: 'ساخته شده که<br>مال شما بماند.',
      figures: ['روی خود دستگاه', 'ابزار متصل', 'آپلود ابری', 'همیشه آماده'],
      zero: '۰',
      always: '۲۴/۷',
      weekly: 'کارهای انجام‌شده این هفته'
    },
    chips: [
      { title: 'اول از همه محلی', text: 'روی دستگاه خودتان اجرا می‌شود' },
      { title: 'کار واقعی', text: 'توی برنامه‌های خودتان' }
    ],
    features: [
      { title: 'هوش روی دستگاه', text: 'داده‌هایتان روی دستگاه خودتان می‌ماند.' },
      { title: 'کار واقعی، نه فقط حرف', text: 'در برنامه‌ها و ابزارهای خودتان کار را پیش ببرید.' },
      { title: 'اکوسیستم باز', text: 'بسازید، گسترش دهید و صاحب دستیارتان باشید.' }
    ],
    architecture: {
      eyebrow: 'معماری',
      title: 'از پایه،<br>محلی طراحی شده.',
      lead: 'داده‌های شما فقط وقتی از دستگاه بیرون می‌رود که خودتان بخواهید. دستیار همان‌جا کار می‌کند که کار شما هست: میان فایل‌ها، برنامه‌ها و روز شما.',
      play: 'ببینید یک کار چطور مراحلش را طی می‌کند',
      replay: 'دوباره پخش کن',
      steps: [
        { number: '۰۱', title: 'همه‌چیز از دستگاه شما شروع می‌شود.', text: 'فایل‌ها، یادداشت‌ها، تقویم و پیام‌ها دقیقاً همان‌جا می‌مانند که هستند. نه آپلودی در کار است، نه نسخه‌ای در فضای ابری.' },
        { number: '۰۲', title: 'دستیار همان‌جا فکر می‌کند.', text: 'یک مدل کوچک ولی توانا قدم بعدی را برنامه‌ریزی می‌کند و انتخاب می‌کند سراغ کدام ابزار برود، همه‌اش روی دستگاه خودتان.' },
        { number: '۰۳', title: 'کار توی خود ابزارهایتان انجام می‌شود.', text: 'تغییر نام، نوشتن پیش‌نویس، زمان‌بندی، خلاصه‌کردن. هر کار در چارچوبی است که اجازه داده‌اید، جلوی چشم شماست و می‌شود برش گرداند.' },
        { number: '۰۴', title: 'فضای ابری اختیاری است.', text: 'اگر کاری قدرت بیشتری خواست می‌توانید سراغش بروید، اما هر درخواست را خودتان تأیید می‌کنید. هیچ‌چیز بی‌خبر بیرون نمی‌رود.' }
      ]
    },
    download: {
      eyebrow: 'دریافت NMP',
      title: 'دستیارتان را<br>به هر جا که کار می‌کنید ببرید.',
      lead: 'دستگاهتان را تشخیص دادیم و نسخه‌ی مناسب را انتخاب کردیم. اگر این نیست، پلتفرم دیگری را انتخاب کنید.',
      allPlatforms: 'همه‌ی پلتفرم‌ها',
      yourDevice: 'دستگاه شما',
      soon: 'به‌زودی',
      scanning: 'در حال تشخیص دستگاه…',
      unknown: 'دستگاهتان تشخیص داده نشد، یکی از پلتفرم‌ها را انتخاب کنید',
      detected: 'تشخیص داده شد',
      detectedIos: 'آیفون / آیپد',
      titleFor: 'NMP برای {name}',
      titleIos: 'NMP برای آیفون',
      otherBuilds: 'نسخه‌های دیگر:',
      megabytes: 'مگابایت',
      preparing: 'در حال آماده‌سازی…',
      downloading: 'در حال دانلود…',
      done: 'تمام شد، پوشه‌ی دانلودها را ببینید',
      arch: { x64: '۶۴ بیتی', arm64: 'ARM64', armv7: '۳۲ بیتی ARM' },
      platforms: {
        windows: {
          list: 'Windows 10 و 11 · ۶۴ بیتی',
          req: 'Windows 10 یا جدیدتر',
          note: 'ممکن است Windows پیام SmartScreen نشان بدهد. روی «More info» و بعد «Run anyway» بزنید.',
          x64: { sub: 'نصب‌کننده‌ی ۶۴ بیتی (x64)', label: 'دانلود برای Windows' },
          arm64: { sub: 'نصب‌کننده‌ی ARM64', label: 'دانلود برای Windows ARM' }
        },
        android: {
          list: 'APK مستقیم · Android 9 به بالا',
          req: 'Android 9 یا جدیدتر',
          note: 'بعد از دانلود، فایل را باز کنید. اگر Android پرسید، نصب از منبع ناشناس را برای مرورگرتان مجاز کنید.',
          arm64: { sub: 'APK مستقیم · ۶۴ بیتی (arm64-v8a)', label: 'دانلود APK' },
          armv7: { sub: 'APK مستقیم · ۳۲ بیتی (armeabi-v7a)', label: 'دانلود APK (۳۲ بیتی)' }
        },
        mac: {
          list: 'Apple Silicon و Intel',
          req: 'macOS 12 یا جدیدتر',
          note: 'فایل dmg را باز کنید و NMP را به پوشه‌ی Applications بکشید.',
          arm64: { sub: 'Apple Silicon (M1 به بعد)', label: 'دانلود برای Mac' },
          x64: { sub: 'مک‌های Intel', label: 'دانلود برای Mac (Intel)' }
        },
        linux: {
          list: 'AppImage · x64 و ARM64',
          req: 'glibc 2.31 یا بالاتر',
          note: 'اول با دستور chmod +x قابل‌اجرایش کنید، بعد اجرایش کنید.',
          x64: { sub: 'AppImage · ۶۴ بیتی (x86_64)', label: 'دانلود AppImage' },
          arm64: { sub: 'AppImage · ARM64', label: 'دانلود AppImage (ARM64)' }
        },
        ios: {
          list: 'آیفون و آیپد',
          req: 'iOS 17 یا جدیدتر',
          note: 'نسخه‌ی iOS هنوز منتشر نشده. NMP همین حالا برای Android، Windows، macOS و Linux آماده است.',
          soon: { sub: 'نسخه‌ی آیفون در راه است', label: 'به‌زودی' }
        }
      }
    },
    footer: {
      tag: 'هوش مصنوعی ماژولار برای اینکه کارهایتان را بهتر پیش ببرید؛ محلی، باز و مال خودتان.',
      newsletter: 'خبرهای محصول، ماهی یک بار',
      subscribe: 'عضویت',
      emailOk: 'ثبت شد، ممنون!',
      emailBad: 'لطفاً یک ایمیل معتبر وارد کنید.',
      product: { title: 'محصول', overview: 'نگاه کلی', about: 'درباره', capabilities: 'امکانات', architecture: 'معماری', download: 'دانلود' },
      download: { title: 'دانلود', windows: '۶۴ بیتی', android: 'APK', ios: 'به‌زودی' },
      resources: { title: 'منابع', docs: 'مستندات', changelog: 'تغییرات نسخه‌ها', security: 'امنیت', openSource: 'متن‌باز', status: 'وضعیت سرویس' },
      company: { title: 'شرکت', about: 'درباره‌ی ما', careers: 'فرصت‌های شغلی', contact: 'تماس با ما', privacy: 'حریم خصوصی', terms: 'شرایط استفاده' },
      rights: 'تمام حقوق محفوظ است.',
      status: 'روی دستگاه شما اجرا می‌شود',
      top: 'بازگشت به بالا'
    }
  }
};
