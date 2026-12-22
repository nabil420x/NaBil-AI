(() => {
  'use strict';

  const MAX_PROMPT_LENGTH = 12000;
  const LANG_STORAGE_KEY = 'nabil_ai_lang';
  const THREADS_STORAGE_KEY = 'nabil_ai_threads';
  const MAX_THREADS = 25;

  const STRINGS = {
    en: {
      newChat: 'New chat',
      recentChats: 'Recent chats',
      clearAll: 'Clear',
      noChatsYet: 'Your conversations will appear here.',
      headerNewChat: 'NaBil-AI',
      welcomeTitle: 'NaBil-AI, ready when you are.',
      welcomeSubtitle: 'Ask in English, বাংলা, or Banglish — or drop a file below.',
      greetMorning: 'Good morning',
      greetAfternoon: 'Good afternoon',
      greetEvening: 'Good evening',
      greetNight: 'Good night',
      quickAttach: 'Attach a file',
      quickWeb: 'Turn on Web search',
      quickWebOn: 'Web search on',
      quickLang: 'Switch to বাংলা',
      starter1Title: 'Explain a concept',
      starter1Desc: 'REST vs GraphQL in plain words',
      starter2Title: 'Plan my day',
      starter2Desc: 'Build a realistic 3-step focus routine',
      starter3Title: 'Write or polish',
      starter3Desc: 'Draft a crisp two-sentence bio',
      starter4Title: 'Ask in Bangla',
      starter4Desc: 'Chat naturally in Bangla or Banglish',
      inputLabel: 'Message NaBil-AI',
      inputPlaceholder: 'Message NaBil-AI...',
      composerHint: 'Enter to send · Shift+Enter for new line',
      copy: 'Copy',
      copied: 'Copied',
      exportBtn: 'Export',
      exported: 'Downloaded',
      exportMarkdown: 'Download Markdown (.md)',
      exportMarkdownSub: 'Keeps headings, lists & code',
      exportText: 'Download Text (.txt)',
      exportTextSub: 'Clean plain-text transcript',
      roleYou: 'You',
      exportedOn: 'Exported',
      wordsUnit: 'words',
      webToggle: 'Web',
      webToggleTitle: 'Include real-time web results',
      sourcesLabel: 'Sources',
      attachTitle: 'Attach files (image, PDF, text/code)',
      removeFile: 'Remove file',
      attachmentsLabel: 'Attachments',
      errTooManyFiles: 'You can attach up to 3 files per message.',
      errUnsupportedFile: 'Unsupported file type. Use image, PDF, or text/code files.',
      errFileTooLarge: 'Each file must be under 4 MB.',
      errTotalTooLarge: 'Total attachments must be under 8 MB.',
      errReadFile: 'Could not read the selected file.',
      errFileEmpty: 'Selected file is empty.',
      networkError: 'Unable to reach NaBil-AI right now. Please try again.',
      starters: [
        'Explain the difference between REST and GraphQL in simple terms.',
        'Suggest a realistic 3-step daily focus routine for working from home.',
        'Write a crisp two-sentence bio for a software developer named Nabil.',
        'tumi ke ar amake kivabe sahajjo korte paro?',
      ],
    },
    bn: {
      newChat: 'নতুন চ্যাট',
      recentChats: 'সাম্প্রতিক চ্যাট',
      clearAll: 'সব মুছুন',
      noChatsYet: 'আপনার কথোপকথনগুলো এখানে সংরক্ষিত থাকবে।',
      headerNewChat: 'NaBil-AI',
      welcomeTitle: 'বলুন, আজ কী নিয়ে কাজ করব?',
      welcomeSubtitle: 'ইংরেজি, বাংলা বা Banglish-এ প্রশ্ন করুন — অথবা ফাইল যুক্ত করুন।',
      greetMorning: 'সুপ্রভাত',
      greetAfternoon: 'শুভ অপরাহ্ণ',
      greetEvening: 'শুভ সন্ধ্যা',
      greetNight: 'শুভ রাত্রি',
      quickAttach: 'ফাইল যুক্ত করুন',
      quickWeb: 'ওয়েব সার্চ চালু করুন',
      quickWebOn: 'ওয়েব সার্চ চালু আছে',
      quickLang: 'English-এ যান',
      starter1Title: 'সহজে বুঝিয়ে বলো',
      starter1Desc: 'REST ও GraphQL-এর পার্থক্য জানুন',
      starter2Title: 'দিনের পরিকল্পনা',
      starter2Desc: '৩ ধাপের কার্যকর ফোকাস রুটিন বানান',
      starter3Title: 'লেখা তৈরি করো',
      starter3Desc: 'দুই লাইনের একটি সুন্দর বায়ো লিখুন',
      starter4Title: 'বাংলায় কথা বলো',
      starter4Desc: 'বাংলা বা Banglish-এ স্বাভাবিকভাবে চ্যাট করুন',
      inputLabel: 'NaBil-AI-কে লিখুন',
      inputPlaceholder: 'NaBil-AI-কে বার্তা লিখুন...',
      composerHint: 'Enter চাপলে যাবে · Shift+Enter নতুন লাইন',
      copy: 'কপি',
      copied: 'কপি হয়েছে',
      exportBtn: 'এক্সপোর্ট',
      exported: 'ডাউনলোড হয়েছে',
      exportMarkdown: 'Markdown ডাউনলোড (.md)',
      exportMarkdownSub: 'হেডিং, লিস্ট ও কোডসহ সংরক্ষণ',
      exportText: 'টেক্সট ডাউনলোড (.txt)',
      exportTextSub: 'সহজ প্লেইন-টেক্সট কপি',
      roleYou: 'আপনি',
      exportedOn: 'রপ্তানির তারিখ',
      wordsUnit: 'শব্দ',
      webToggle: 'ওয়েব',
      webToggleTitle: 'সাম্প্রতিক ওয়েব তথ্য যুক্ত করুন',
      sourcesLabel: 'উৎস',
      attachTitle: 'ফাইল যুক্ত করুন (ছবি, PDF, টেক্সট/কোড)',
      removeFile: 'ফাইল সরান',
      attachmentsLabel: 'সংযুক্ত ফাইল',
      errTooManyFiles: 'একটি বার্তায় সর্বোচ্চ ৩টি ফাইল যুক্ত করা যাবে।',
      errUnsupportedFile: 'অসমর্থিত ফাইল। ছবি, PDF বা টেক্সট/কোড ফাইল দিন।',
      errFileTooLarge: 'প্রতিটি ফাইল সর্বোচ্চ ৪ MB হতে পারবে।',
      errTotalTooLarge: 'মোট ফাইল সাইজ সর্বোচ্চ ৮ MB হতে পারবে।',
      errReadFile: 'ফাইলটি পড়া যায়নি।',
      errFileEmpty: 'ফাইলটি খালি।',
      networkError: 'এই মুহূর্তে NaBil-AI-এর সাথে সংযোগ করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
      starters: [
        'REST আর GraphQL-এর পার্থক্য সহজ ভাষায় বুঝিয়ে বলো।',
        'বাসা থেকে কাজ করার জন্য ৩ ধাপের একটি কার্যকর দৈনিক ফোকাস রুটিন দাও।',
        'নাবিল নামের একজন সফটওয়্যার ডেভেলপারের জন্য দুই লাইনের একটি সুন্দর বায়ো লেখো।',
        'tumi ke ar amake kivabe sahajjo korte paro?',
      ],
    },
  };

  let currentLang = loadInitialLanguage();
  let threads = loadThreads();
  let activeThreadId = null;
  let isSending = false;
  let webSearchEnabled = false;
  let draftAttachments = [];

  const MAX_ATTACHMENTS = 3;
  const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
  const MAX_TOTAL_ATTACHMENT_BYTES = 8 * 1024 * 1024;
  const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']);
  const TEXT_EXTENSIONS = new Set([
    '.txt', '.md', '.markdown', '.csv', '.tsv', '.json', '.xml', '.yaml', '.yml',
    '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.py', '.java', '.c', '.cpp',
    '.h', '.cs', '.go', '.rs', '.php', '.rb', '.swift', '.kt', '.sql', '.sh',
    '.html', '.htm', '.css', '.scss', '.log', '.ini', '.toml',
  ]);

  const elements = {
    shell: document.querySelector('.app-shell'),
    mainPane: document.querySelector('.main-pane'),
    sidebar: document.getElementById('sidebar'),
    sidebarBackdrop: document.getElementById('sidebarBackdrop'),
    openSidebarBtn: document.getElementById('openSidebarBtn'),
    closeSidebarBtn: document.getElementById('closeSidebarBtn'),
    brandHomeBtn: document.getElementById('brandHomeBtn'),
    newChatBtn: document.getElementById('newChatBtn'),
    headerNewChatBtn: document.getElementById('headerNewChatBtn'),
    headerTitle: document.getElementById('headerTitle'),
    threadList: document.getElementById('threadList'),
    clearAllBtn: document.getElementById('clearAllBtn'),
    chatScroll: document.getElementById('chatScroll'),
    welcomeView: document.getElementById('welcomeView'),
    welcomeGreeting: document.getElementById('welcomeGreeting'),
    welcomeDate: document.getElementById('welcomeDate'),
    quickAttachBtn: document.getElementById('quickAttachBtn'),
    quickWebBtn: document.getElementById('quickWebBtn'),
    quickLangBtn: document.getElementById('quickLangBtn'),
    messageList: document.getElementById('messageList'),
    chatForm: document.getElementById('chatForm'),
    attachmentTray: document.getElementById('attachmentTray'),
    attachmentError: document.getElementById('attachmentError'),
    fileInput: document.getElementById('fileInput'),
    attachBtn: document.getElementById('attachBtn'),
    chatInput: document.getElementById('chatInput'),
    webSearchBtn: document.getElementById('webSearchBtn'),
    sendBtn: document.getElementById('sendBtn'),
    exportBtn: document.getElementById('exportBtn'),
    exportBtnText: document.getElementById('exportBtnText'),
    exportMenu: document.getElementById('exportMenu'),
    exportMarkdownBtn: document.getElementById('exportMarkdownBtn'),
    exportTextBtn: document.getElementById('exportTextBtn'),
    imageLightbox: document.getElementById('imageLightbox'),
    lightboxBackdrop: document.getElementById('lightboxBackdrop'),
    lightboxCaption: document.getElementById('lightboxCaption'),
    lightboxCloseBtn: document.getElementById('lightboxCloseBtn'),
    lightboxImg: document.getElementById('lightboxImg'),
    langButtons: Array.from(document.querySelectorAll('.lang-btn')),
    starterCards: Array.from(document.querySelectorAll('.starter-card')),
  };

  let exportMenuOpen = false;
  let exportFeedbackTimer = null;

  function loadInitialLanguage() {
    try {
      return window.localStorage.getItem(LANG_STORAGE_KEY) === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  }

  function loadThreads() {
    try {
      const raw = window.localStorage.getItem(THREADS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.slice(0, MAX_THREADS) : [];
    } catch {
      return [];
    }
  }

  function saveThreads() {
    try {
      const serializable = threads.slice(0, MAX_THREADS).map((thread) => ({
        id: thread.id,
        title: thread.title,
        updatedAt: thread.updatedAt,
        messages: (thread.messages || []).map((msg) => {
          const cleanMsg = { ...msg };
          if (Array.isArray(msg.attachments)) {
            cleanMsg.attachments = msg.attachments.map((att) => ({
              name: att.name,
              mimeType: att.mimeType,
              size: att.size,
              kind: att.kind,
            }));
          }
          return cleanMsg;
        }),
      }));
      window.localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(serializable));
    } catch {
      // Ignore storage quota or restricted context errors.
    }
  }

  function t(key) {
    return STRINGS[currentLang][key] ?? STRINGS.en[key] ?? key;
  }

  function isMobile() {
    return window.matchMedia('(max-width: 820px)').matches;
  }

  function closeMobileSidebar() {
    elements.shell.classList.remove('sidebar-mobile-open');
    elements.sidebarBackdrop.hidden = true;
  }

  function toggleSidebar() {
    if (isMobile()) {
      const open = elements.shell.classList.toggle('sidebar-mobile-open');
      elements.sidebarBackdrop.hidden = !open;
      elements.openSidebarBtn.setAttribute('aria-expanded', String(open));
      return;
    }
    const collapsed = elements.shell.classList.toggle('sidebar-collapsed');
    elements.openSidebarBtn.setAttribute('aria-expanded', String(!collapsed));
  }

  function clearElement(el) {
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function getActiveThread() {
    return threads.find((item) => item.id === activeThreadId) || null;
  }

  function makeTitle(prompt) {
    const clean = prompt.replace(/\s+/g, ' ').trim();
    return clean.length > 42 ? `${clean.slice(0, 42)}…` : clean;
  }

  function formatDuration(ms) {
    if (typeof ms !== 'number' || ms <= 0) return '';
    return `${(ms / 1000).toFixed(1)}s`;
  }

  function autoResizeInput() {
    elements.chatInput.style.height = 'auto';
    const nextHeight = Math.min(elements.chatInput.scrollHeight, 180);
    elements.chatInput.style.height = `${nextHeight}px`;
    const hasContent = Boolean(elements.chatInput.value.trim()) || draftAttachments.length > 0;
    elements.sendBtn.disabled = isSending || !hasContent;
    if (elements.attachBtn) {
      elements.attachBtn.disabled = isSending || draftAttachments.length >= MAX_ATTACHMENTS;
    }
  }

  function scrollToBottom(smooth) {
    elements.chatScroll.scrollTo({
      top: elements.chatScroll.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
  }

  function getExportableMessages(thread) {
    if (!thread || !Array.isArray(thread.messages)) return [];
    return thread.messages.filter((msg) => {
      if (msg.pending || msg.error) return false;
      const hasText = typeof msg.content === 'string' && msg.content.trim().length > 0;
      const hasAtt = Array.isArray(msg.attachments) && msg.attachments.length > 0;
      return hasText || hasAtt;
    });
  }

  function updateExportButtonState() {
    const hasMessages = getExportableMessages(getActiveThread()).length > 0;
    elements.exportBtn.disabled = !hasMessages;
    if (!hasMessages && exportMenuOpen) {
      closeExportMenu(false);
    }
  }

  function openExportMenu() {
    if (elements.exportBtn.disabled) return;
    exportMenuOpen = true;
    elements.exportMenu.hidden = false;
    elements.exportBtn.setAttribute('aria-expanded', 'true');
  }

  function closeExportMenu(restoreFocus) {
    if (!exportMenuOpen) return;
    exportMenuOpen = false;
    elements.exportMenu.hidden = true;
    elements.exportBtn.setAttribute('aria-expanded', 'false');
    if (restoreFocus) {
      elements.exportBtn.focus();
    }
  }

  function buildSafeFilename(title, extension) {
    const dateStamp = new Date().toISOString().slice(0, 10);
    const slug = String(title ?? '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    const base = slug ? `nabil-ai-${slug}` : `nabil-ai-chat-${dateStamp}`;
    return `${base}.${extension}`;
  }

  function formatExportDate() {
    try {
      return new Date().toLocaleString(currentLang === 'bn' ? 'bn-BD' : 'en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return new Date().toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  function formatAsMarkdown(thread) {
    const messages = getExportableMessages(thread);
    const header = [
      `# ${thread.title || 'NaBil-AI Conversation'}`,
      '',
      `${t('exportedOn')}: ${formatExportDate()}`,
    ].join('\n');

    const body = messages
      .map((msg) => {
        const speaker = msg.role === 'user' ? t('roleYou') : 'NaBil-AI';
        const parts = [`## ${speaker}`];
        if (msg.role === 'user' && Array.isArray(msg.attachments) && msg.attachments.length > 0) {
          parts.push(
            `${t('attachmentsLabel')}: ${msg.attachments.map((att) => att.name).join(', ')}`
          );
        }
        if (typeof msg.content === 'string' && msg.content.trim()) {
          parts.push(msg.content.trim());
        }
        let section = parts.join('\n\n');
        const safeSources = getSafeSources(msg.sources);
        if (msg.role === 'assistant' && safeSources.length > 0) {
          const sourceLines = safeSources.map((src) => `- [${src.title}](${src.url})`);
          section += `\n\n### ${t('sourcesLabel')}\n\n${sourceLines.join('\n')}`;
        }
        return section;
      })
      .join('\n\n---\n\n');

    return `${header}\n\n---\n\n${body}\n`;
  }

  function markdownToPlainText(raw) {
    const normalized = String(raw ?? '').replace(/\r\n/g, '\n');
    const codeBlocks = [];
    const withPlaceholders = normalized.replace(/```[a-zA-Z0-9_-]*\n([\s\S]*?)```/g, (_m, code) => {
      const idx = codeBlocks.length;
      const indented = String(code)
        .replace(/\n$/, '')
        .split('\n')
        .map((line) => `    ${line}`)
        .join('\n');
      codeBlocks.push(indented);
      return `[[CODE_BLOCK_${idx}]]`;
    });

    const cleaned = withPlaceholders
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/\*\*(.+?)\*\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^[-*]\s+/gm, '• ');

    return cleaned.replace(/\[\[CODE_BLOCK_(\d+)\]\]/g, (_m, idx) => codeBlocks[Number(idx)] ?? '');
  }

  function formatAsPlainText(thread) {
    const messages = getExportableMessages(thread);
    const title = thread.title || 'NaBil-AI Conversation';
    const divider = '----------------------------------------';
    const header = [title, `${t('exportedOn')}: ${formatExportDate()}`, divider].join('\n');

    const body = messages
      .map((msg) => {
        const speaker = msg.role === 'user' ? t('roleYou') : 'NaBil-AI';
        const lines = [`${speaker}:`];
        if (msg.role === 'user' && Array.isArray(msg.attachments) && msg.attachments.length > 0) {
          lines.push(
            `${t('attachmentsLabel')}: ${msg.attachments.map((att) => att.name).join(', ')}`
          );
        }
        const rawText = typeof msg.content === 'string' ? msg.content.trim() : '';
        if (rawText) {
          lines.push(msg.role === 'user' ? rawText : markdownToPlainText(rawText).trim());
        }
        let section = lines.join('\n');
        const safeSources = getSafeSources(msg.sources);
        if (msg.role === 'assistant' && safeSources.length > 0) {
          const sourceLines = safeSources.map((src) => `- ${src.title} (${src.url})`);
          section += `\n\n${t('sourcesLabel')}:\n${sourceLines.join('\n')}`;
        }
        return section;
      })
      .join(`\n\n${divider}\n\n`);

    return `${header}\n\n${body}\n`;
  }

  function exportConversation(format) {
    const thread = getActiveThread();
    if (!thread || getExportableMessages(thread).length === 0) return;

    const isMarkdown = format === 'md';
    const content = isMarkdown ? formatAsMarkdown(thread) : formatAsPlainText(thread);
    const filename = buildSafeFilename(thread.title, isMarkdown ? 'md' : 'txt');
    const mimeType = isMarkdown ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8';

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    closeExportMenu(false);
    elements.exportBtn.classList.add('is-exported');
    elements.exportBtnText.textContent = t('exported');
    if (exportFeedbackTimer) window.clearTimeout(exportFeedbackTimer);
    exportFeedbackTimer = window.setTimeout(() => {
      elements.exportBtn.classList.remove('is-exported');
      elements.exportBtnText.textContent = t('exportBtn');
      exportFeedbackTimer = null;
    }, 1800);
  }

  async function copyText(text, button, defaultLabelKey) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const temp = document.createElement('textarea');
      temp.value = text;
      temp.setAttribute('readonly', '');
      temp.style.position = 'absolute';
      temp.style.left = '-9999px';
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      document.body.removeChild(temp);
    }
    button.classList.add('is-copied');
    button.textContent = t('copied');
    window.setTimeout(() => {
      button.classList.remove('is-copied');
      button.textContent = t(defaultLabelKey);
    }, 1600);
  }

  // Safe DOM renderer: headings, paragraphs, lists, bold, inline code, and fenced code blocks.
  function appendInlineFormatting(parent, text) {
    const pattern = /(`[^`]+`|\*\*.+?\*\*)/g;
    let lastIndex = 0;
    let match = pattern.exec(text);

    while (match !== null) {
      if (match.index > lastIndex) {
        parent.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
      }
      const token = match[0];
      if (token.startsWith('`') && token.endsWith('`')) {
        const code = document.createElement('code');
        code.className = 'inline-code';
        code.textContent = token.slice(1, -1);
        parent.appendChild(code);
      } else if (token.startsWith('**') && token.endsWith('**')) {
        const strong = document.createElement('strong');
        strong.textContent = token.slice(2, -2);
        parent.appendChild(strong);
      }
      lastIndex = pattern.lastIndex;
      match = pattern.exec(text);
    }

    if (lastIndex < text.length) {
      parent.appendChild(document.createTextNode(text.slice(lastIndex)));
    }
  }

  function renderTextSegment(container, rawText) {
    const lines = rawText.split('\n');
    let listEl = null;
    let listType = null;
    let paragraphLines = [];

    function flushParagraph() {
      if (paragraphLines.length === 0) return;
      const p = document.createElement('p');
      paragraphLines.forEach((line, idx) => {
        if (idx > 0) p.appendChild(document.createElement('br'));
        appendInlineFormatting(p, line);
      });
      container.appendChild(p);
      paragraphLines = [];
    }

    function flushList() {
      if (!listEl) return;
      container.appendChild(listEl);
      listEl = null;
      listType = null;
    }

    for (const rawLine of lines) {
      const trimmed = rawLine.trim();
      if (!trimmed) {
        flushParagraph();
        flushList();
        continue;
      }

      const headingMatch = /^#{1,4}\s+(.+)$/.exec(trimmed);
      const bulletMatch = /^[-*•]\s+(.+)$/.exec(trimmed);
      const numberedMatch = /^[0-9০-৯]+[.)]\s+(.+)$/.exec(trimmed);

      if (headingMatch) {
        flushParagraph();
        flushList();
        const h = document.createElement('h3');
        h.className = 'msg-heading';
        appendInlineFormatting(h, headingMatch[1]);
        container.appendChild(h);
      } else if (bulletMatch) {
        flushParagraph();
        if (listType !== 'ul') {
          flushList();
          listEl = document.createElement('ul');
          listType = 'ul';
        }
        const li = document.createElement('li');
        appendInlineFormatting(li, bulletMatch[1]);
        listEl.appendChild(li);
      } else if (numberedMatch) {
        flushParagraph();
        if (listType !== 'ol') {
          flushList();
          listEl = document.createElement('ol');
          listType = 'ol';
        }
        const li = document.createElement('li');
        appendInlineFormatting(li, numberedMatch[1]);
        listEl.appendChild(li);
      } else {
        flushList();
        paragraphLines.push(trimmed);
      }
    }

    flushParagraph();
    flushList();
  }

  function renderMarkdownSafe(container, rawText) {
    clearElement(container);
    const normalized = String(rawText ?? '').replace(/\r\n/g, '\n');
    const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
    let lastIndex = 0;
    let match = codeBlockRegex.exec(normalized);

    while (match !== null) {
      if (match.index > lastIndex) {
        renderTextSegment(container, normalized.slice(lastIndex, match.index));
      }
      const lang = match[1] || 'code';
      const codeContent = match[2].replace(/\n$/, '');

      const card = document.createElement('div');
      card.className = 'code-card';

      const head = document.createElement('div');
      head.className = 'code-card-head';
      const langSpan = document.createElement('span');
      langSpan.textContent = lang;
      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'code-copy-btn';
      copyBtn.textContent = t('copy');
      copyBtn.addEventListener('click', () => copyText(codeContent, copyBtn, 'copy'));
      head.appendChild(langSpan);
      head.appendChild(copyBtn);

      const pre = document.createElement('pre');
      const code = document.createElement('code');
      code.textContent = codeContent;
      pre.appendChild(code);

      card.appendChild(head);
      card.appendChild(pre);
      container.appendChild(card);

      lastIndex = codeBlockRegex.lastIndex;
      match = codeBlockRegex.exec(normalized);
    }

    if (lastIndex < normalized.length) {
      renderTextSegment(container, normalized.slice(lastIndex));
    }
  }

  function renderThreadList() {
    clearElement(elements.threadList);
    elements.clearAllBtn.hidden = threads.length === 0;

    if (threads.length === 0) {
      const p = document.createElement('p');
      p.className = 'sidebar-empty';
      p.textContent = t('noChatsYet');
      elements.threadList.appendChild(p);
      return;
    }

    threads.forEach((thread) => {
      const item = document.createElement('div');
      item.className = `thread-item${thread.id === activeThreadId ? ' is-active' : ''}`;

      const openBtn = document.createElement('button');
      openBtn.type = 'button';
      openBtn.className = 'thread-open-btn';
      openBtn.textContent = thread.title;
      openBtn.title = thread.title;
      openBtn.addEventListener('click', () => {
        activeThreadId = thread.id;
        renderThreadList();
        renderConversation();
        closeMobileSidebar();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'thread-delete-btn';
      delBtn.setAttribute('aria-label', 'Delete chat');
      delBtn.textContent = '×';
      delBtn.addEventListener('click', (event) => {
        event.stopPropagation();
        threads = threads.filter((x) => x.id !== thread.id);
        if (activeThreadId === thread.id) {
          activeThreadId = null;
        }
        saveThreads();
        renderThreadList();
        renderConversation();
      });

      item.appendChild(openBtn);
      item.appendChild(delBtn);
      elements.threadList.appendChild(item);
    });
  }

  function createAssistantMessageRow(msg) {
    const row = document.createElement('div');
    row.className = 'msg-row';

    const avatar = document.createElement('div');
    avatar.className = 'assistant-avatar';
    avatar.setAttribute('aria-hidden', 'true');
    const avatarImg = document.createElement('img');
    avatarImg.src = '/nabil-logo.svg';
    avatarImg.alt = '';
    avatarImg.className = 'assistant-avatar-img';
    avatarImg.width = 30;
    avatarImg.height = 30;
    avatar.appendChild(avatarImg);

    const content = document.createElement('div');
    content.className = 'assistant-content';

    const name = document.createElement('div');
    name.className = 'assistant-name';
    name.textContent = 'NaBil-AI';
    content.appendChild(name);

    if (msg.pending) {
      const stack = document.createElement('div');
      stack.className = 'thinking-stack';
      ['w-95', 'w-78', 'w-48'].forEach((cls) => {
        const line = document.createElement('div');
        line.className = `skeleton-line ${cls}`;
        stack.appendChild(line);
      });
      content.appendChild(stack);
    } else if (msg.error) {
      const errP = document.createElement('p');
      errP.className = 'msg-error';
      errP.textContent = msg.error;
      content.appendChild(errP);
    } else {
      const body = document.createElement('div');
      body.className = 'assistant-body';
      renderMarkdownSafe(body, msg.content);
      content.appendChild(body);

      const safeSources = getSafeSources(msg.sources);
      if (safeSources.length > 0) {
        content.appendChild(createSourcesBlock(safeSources));
      }

      const actions = document.createElement('div');
      actions.className = 'msg-actions';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'msg-action-btn';
      copyBtn.textContent = t('copy');
      copyBtn.addEventListener('click', () => copyText(msg.content, copyBtn, 'copy'));
      actions.appendChild(copyBtn);

      const metaParts = [];
      if (msg.usedWebSearch) metaParts.push(t('webToggle'));
      const dur = formatDuration(msg.durationMs);
      if (dur) metaParts.push(dur);
      if (msg.wordCount > 0) metaParts.push(`${msg.wordCount} ${t('wordsUnit')}`);
      if (metaParts.length > 0) {
        const meta = document.createElement('span');
        meta.className = 'msg-meta';
        meta.textContent = metaParts.join(' · ');
        actions.appendChild(meta);
      }

      content.appendChild(actions);
    }

    row.appendChild(avatar);
    row.appendChild(content);
    return row;
  }

  function getGreetingLabel() {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return t('greetMorning');
    if (hour >= 12 && hour < 17) return t('greetAfternoon');
    if (hour >= 17 && hour < 22) return t('greetEvening');
    return t('greetNight');
  }

  function formatTodayLabel() {
    try {
      const locale = currentLang === 'bn' ? 'bn-BD' : 'en-US';
      return new Intl.DateTimeFormat(locale, {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
      }).format(new Date());
    } catch {
      return new Date().toDateString();
    }
  }

  function updateWelcomeMeta() {
    if (elements.welcomeGreeting) {
      elements.welcomeGreeting.textContent = getGreetingLabel();
    }
    if (elements.welcomeDate) {
      elements.welcomeDate.textContent = formatTodayLabel();
    }
    updateQuickWebLabel();
  }

  function updateQuickWebLabel() {
    if (!elements.quickWebBtn) return;
    elements.quickWebBtn.textContent = webSearchEnabled ? t('quickWebOn') : t('quickWeb');
    elements.quickWebBtn.classList.toggle('is-active', webSearchEnabled);
    elements.quickWebBtn.setAttribute('aria-pressed', String(webSearchEnabled));
  }

  function renderConversation() {
    const thread = getActiveThread();
    if (!thread || thread.messages.length === 0) {
      if (elements.mainPane) elements.mainPane.classList.add('is-home');
      if (elements.welcomeView) elements.welcomeView.hidden = false;
      elements.messageList.hidden = true;
      clearElement(elements.messageList);
      elements.headerTitle.textContent = t('headerNewChat');
      updateWelcomeMeta();
      updateExportButtonState();
      return;
    }

    if (elements.mainPane) elements.mainPane.classList.remove('is-home');
    if (elements.welcomeView) elements.welcomeView.hidden = true;
    elements.messageList.hidden = false;
    elements.headerTitle.textContent = thread.title;
    clearElement(elements.messageList);

    thread.messages.forEach((msg) => {
      if (msg.role === 'user') {
        const row = document.createElement('div');
        row.className = 'msg-row is-user';
        const stack = document.createElement('div');
        stack.className = 'user-msg-stack';

        if (Array.isArray(msg.attachments) && msg.attachments.length > 0) {
          stack.appendChild(createMessageAttachments(msg.attachments));
        }

        if (typeof msg.content === 'string' && msg.content.trim()) {
          const bubble = document.createElement('div');
          bubble.className = 'user-bubble';
          bubble.textContent = msg.content;
          stack.appendChild(bubble);
        }

        row.appendChild(stack);
        elements.messageList.appendChild(row);
      } else {
        elements.messageList.appendChild(createAssistantMessageRow(msg));
      }
    });

    updateExportButtonState();
  }

  function startNewChat() {
    activeThreadId = null;
    elements.chatInput.value = '';
    clearDraftAttachments();
    showAttachmentError('');
    autoResizeInput();
    renderThreadList();
    renderConversation();
    closeMobileSidebar();
    elements.chatInput.focus();
  }

  function applyLanguage(lang) {
    currentLang = lang === 'bn' ? 'bn' : 'en';
    document.documentElement.lang = currentLang;

    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, currentLang);
    } catch {
      // Ignore storage errors inside restricted contexts.
    }

    elements.langButtons.forEach((btn) => {
      const isActive = btn.dataset.lang === currentLang;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });

    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.textContent = t(key);
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      if (key) el.setAttribute('placeholder', t(key));
    });

    if (elements.webSearchBtn) {
      elements.webSearchBtn.setAttribute('aria-label', t('webToggleTitle'));
      elements.webSearchBtn.setAttribute('title', t('webToggleTitle'));
    }
    if (elements.attachBtn) {
      elements.attachBtn.setAttribute('aria-label', t('attachTitle'));
      elements.attachBtn.setAttribute('title', t('attachTitle'));
    }

    renderDraftAttachments();
    renderThreadList();
    renderConversation();
    updateWelcomeMeta();
  }

  function formatFileSize(bytes) {
    if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes < 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  function detectFileKind(file) {
    const mime = String(file.type || '').trim().toLowerCase();
    const name = String(file.name || '').trim();
    const dotIdx = name.lastIndexOf('.');
    const ext = dotIdx >= 0 ? name.slice(dotIdx).toLowerCase() : '';

    if (ALLOWED_IMAGE_MIMES.has(mime)) {
      return { kind: 'image', mimeType: mime === 'image/jpg' ? 'image/jpeg' : mime };
    }
    if (mime === 'application/pdf' || ext === '.pdf') {
      return { kind: 'pdf', mimeType: 'application/pdf' };
    }
    if (
      mime.startsWith('text/') ||
      mime === 'application/json' ||
      mime === 'application/xml' ||
      mime === 'application/javascript' ||
      mime === 'application/x-javascript' ||
      mime === 'application/typescript' ||
      TEXT_EXTENSIONS.has(ext)
    ) {
      return { kind: 'text', mimeType: mime || 'text/plain' };
    }
    if (ext === '.png') return { kind: 'image', mimeType: 'image/png' };
    if (ext === '.jpg' || ext === '.jpeg') return { kind: 'image', mimeType: 'image/jpeg' };
    if (ext === '.webp') return { kind: 'image', mimeType: 'image/webp' };
    if (ext === '.gif') return { kind: 'image', mimeType: 'image/gif' };
    return null;
  }

  function createAttachmentSvg(kind) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    const path1 = document.createElementNS(svgNS, 'path');
    path1.setAttribute('d', 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z');
    svg.appendChild(path1);

    const poly = document.createElementNS(svgNS, 'polyline');
    poly.setAttribute('points', '14 2 14 8 20 8');
    svg.appendChild(poly);

    if (kind === 'text') {
      const line = document.createElementNS(svgNS, 'line');
      line.setAttribute('x1', '8');
      line.setAttribute('y1', '13');
      line.setAttribute('x2', '16');
      line.setAttribute('y2', '13');
      svg.appendChild(line);
      const line2 = document.createElementNS(svgNS, 'line');
      line2.setAttribute('x1', '8');
      line2.setAttribute('y1', '17');
      line2.setAttribute('x2', '14');
      line2.setAttribute('y2', '17');
      svg.appendChild(line2);
    }
    return svg;
  }

  function showAttachmentError(message) {
    if (!elements.attachmentError) return;
    if (!message) {
      elements.attachmentError.hidden = true;
      elements.attachmentError.textContent = '';
      return;
    }
    elements.attachmentError.textContent = message;
    elements.attachmentError.hidden = false;
  }

  function openLightbox(src, name) {
    if (!elements.imageLightbox || !src) return;
    elements.lightboxImg.src = src;
    elements.lightboxImg.alt = name || 'Image preview';
    elements.lightboxCaption.textContent = name || '';
    elements.imageLightbox.hidden = false;
  }

  function closeLightbox() {
    if (!elements.imageLightbox) return;
    elements.imageLightbox.hidden = true;
    elements.lightboxImg.removeAttribute('src');
  }

  function clearDraftAttachments() {
    draftAttachments.forEach((att) => {
      if (att.previewUrl && !att.previewInMessage) {
        URL.revokeObjectURL(att.previewUrl);
      }
    });
    draftAttachments = [];
    renderDraftAttachments();
  }

  function renderDraftAttachments() {
    if (!elements.attachmentTray) return;
    clearElement(elements.attachmentTray);
    if (draftAttachments.length === 0) {
      elements.attachmentTray.hidden = true;
      return;
    }
    elements.attachmentTray.hidden = false;

    draftAttachments.forEach((att) => {
      const chip = document.createElement('div');
      chip.className = 'attachment-chip';

      if (att.kind === 'image' && att.previewUrl) {
        const thumbBtn = document.createElement('button');
        thumbBtn.type = 'button';
        thumbBtn.className = 'attachment-chip-thumb-btn';
        thumbBtn.setAttribute('aria-label', att.name);
        const img = document.createElement('img');
        img.className = 'attachment-chip-thumb';
        img.src = att.previewUrl;
        img.alt = att.name;
        img.referrerPolicy = 'no-referrer';
        thumbBtn.appendChild(img);
        thumbBtn.addEventListener('click', () => openLightbox(att.previewUrl, att.name));
        chip.appendChild(thumbBtn);
      } else {
        const iconBox = document.createElement('span');
        iconBox.className = 'attachment-chip-icon';
        iconBox.appendChild(createAttachmentSvg(att.kind));
        chip.appendChild(iconBox);
      }

      const info = document.createElement('div');
      info.className = 'attachment-chip-info';
      const nameEl = document.createElement('span');
      nameEl.className = 'attachment-chip-name';
      nameEl.textContent = att.name;
      nameEl.title = att.name;
      const sizeEl = document.createElement('span');
      sizeEl.className = 'attachment-chip-size';
      sizeEl.textContent = formatFileSize(att.size);
      info.appendChild(nameEl);
      info.appendChild(sizeEl);
      chip.appendChild(info);

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'attachment-remove-btn';
      removeBtn.setAttribute('aria-label', t('removeFile'));
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => {
        if (att.previewUrl) URL.revokeObjectURL(att.previewUrl);
        draftAttachments = draftAttachments.filter((x) => x.id !== att.id);
        showAttachmentError('');
        renderDraftAttachments();
        autoResizeInput();
      });
      chip.appendChild(removeBtn);

      elements.attachmentTray.appendChild(chip);
    });
  }

  function createMessageAttachments(attachments) {
    const wrap = document.createElement('div');
    wrap.className = 'msg-attachments';

    attachments.forEach((att) => {
      if (att.kind === 'image' && att.previewUrl) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'msg-att-thumb-btn';
        btn.title = att.name;
        btn.setAttribute('aria-label', att.name);
        const img = document.createElement('img');
        img.className = 'msg-att-thumb';
        img.src = att.previewUrl;
        img.alt = att.name;
        img.referrerPolicy = 'no-referrer';
        btn.appendChild(img);
        btn.addEventListener('click', () => openLightbox(att.previewUrl, att.name));
        wrap.appendChild(btn);
      } else {
        const card = document.createElement('div');
        card.className = 'msg-att-file';
        card.title = att.name;
        const icon = document.createElement('span');
        icon.className = 'msg-att-icon';
        icon.appendChild(createAttachmentSvg(att.kind));
        const meta = document.createElement('div');
        meta.className = 'msg-att-meta';
        const nameEl = document.createElement('span');
        nameEl.className = 'msg-att-name';
        nameEl.textContent = att.name;
        const sizeEl = document.createElement('span');
        sizeEl.className = 'msg-att-size';
        sizeEl.textContent = formatFileSize(att.size);
        meta.appendChild(nameEl);
        meta.appendChild(sizeEl);
        card.appendChild(icon);
        card.appendChild(meta);
        wrap.appendChild(card);
      }
    });

    return wrap;
  }

  function readFileAsBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const commaIdx = result.indexOf(',');
        resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
      };
      reader.onerror = () => reject(new Error('READ_ERROR'));
      reader.readAsDataURL(file);
    });
  }

  async function addFilesToDraft(fileList) {
    const incoming = Array.from(fileList || []);
    if (incoming.length === 0) return;

    showAttachmentError('');
    let currentTotal = draftAttachments.reduce((sum, att) => sum + att.size, 0);

    for (const file of incoming) {
      if (draftAttachments.length >= MAX_ATTACHMENTS) {
        showAttachmentError(t('errTooManyFiles'));
        break;
      }
      const detected = detectFileKind(file);
      if (!detected) {
        showAttachmentError(t('errUnsupportedFile'));
        continue;
      }
      if (file.size === 0) {
        showAttachmentError(t('errFileEmpty'));
        continue;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        showAttachmentError(t('errFileTooLarge'));
        continue;
      }
      if (currentTotal + file.size > MAX_TOTAL_ATTACHMENT_BYTES) {
        showAttachmentError(t('errTotalTooLarge'));
        break;
      }

      try {
        const base64Data = await readFileAsBase64(file);
        const previewUrl = detected.kind === 'image' ? URL.createObjectURL(file) : null;
        draftAttachments.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name || `image.${detected.mimeType.split('/')[1] || 'png'}`,
          mimeType: detected.mimeType,
          size: file.size,
          kind: detected.kind,
          base64Data,
          previewUrl,
          previewInMessage: false,
        });
        currentTotal += file.size;
      } catch {
        showAttachmentError(t('errReadFile'));
      }
    }

    renderDraftAttachments();
    autoResizeInput();
  }

  function getSafeSources(rawSources) {
    if (!Array.isArray(rawSources)) return [];
    const seen = new Set();
    const result = [];
    for (const item of rawSources) {
      if (!item || typeof item !== 'object' || typeof item.url !== 'string') continue;
      let parsed;
      try {
        parsed = new URL(item.url.trim());
      } catch {
        continue;
      }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') continue;
      const safeUrl = parsed.toString();
      if (seen.has(safeUrl)) continue;
      seen.add(safeUrl);
      const host = parsed.hostname.replace(/^www\./i, '');
      const title =
        typeof item.title === 'string' && item.title.trim() ? item.title.trim() : host;
      result.push({ url: safeUrl, title, host });
      if (result.length >= 8) break;
    }
    return result;
  }

  function createSourcesBlock(sources) {
    const block = document.createElement('div');
    block.className = 'sources-block';

    const label = document.createElement('div');
    label.className = 'sources-label';
    label.textContent = t('sourcesLabel');
    block.appendChild(label);

    const grid = document.createElement('div');
    grid.className = 'sources-grid';

    sources.forEach((src) => {
      const link = document.createElement('a');
      link.className = 'source-link';
      link.href = src.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.title = src.title;

      const titleSpan = document.createElement('span');
      titleSpan.className = 'source-link-title';
      titleSpan.textContent = src.title;

      const hostSpan = document.createElement('span');
      hostSpan.className = 'source-link-host';
      hostSpan.textContent = src.host;

      link.appendChild(titleSpan);
      link.appendChild(hostSpan);
      grid.appendChild(link);
    });

    block.appendChild(grid);
    return block;
  }

  async function sendMessage(rawText) {
    const prompt = String(rawText ?? '').trim();
    const outgoingAttachments = draftAttachments.slice();
    if ((!prompt && outgoingAttachments.length === 0) || isSending || prompt.length > MAX_PROMPT_LENGTH) {
      return;
    }

    let thread = getActiveThread();
    const fallbackTitle = outgoingAttachments[0] ? outgoingAttachments[0].name : 'New chat';
    if (!thread) {
      thread = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: makeTitle(prompt || fallbackTitle),
        updatedAt: new Date().toISOString(),
        messages: [],
      };
      threads = [thread, ...threads].slice(0, MAX_THREADS);
      activeThreadId = thread.id;
    } else {
      thread.updatedAt = new Date().toISOString();
      threads = [thread, ...threads.filter((x) => x.id !== thread.id)];
    }

    const priorHistory = thread.messages
      .filter((m) => !m.pending && !m.error && typeof m.content === 'string' && m.content.trim())
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    const msgAttachments = outgoingAttachments.map((att) => {
      att.previewInMessage = true;
      return {
        name: att.name,
        mimeType: att.mimeType,
        size: att.size,
        kind: att.kind,
        previewUrl: att.previewUrl,
      };
    });

    const userMsg = { role: 'user', content: prompt };
    if (msgAttachments.length > 0) {
      userMsg.attachments = msgAttachments;
    }
    thread.messages.push(userMsg);
    const pendingMsg = { role: 'assistant', content: '', pending: true };
    thread.messages.push(pendingMsg);

    const payloadAttachments = outgoingAttachments.map((att) => ({
      name: att.name,
      mimeType: att.mimeType,
      data: att.base64Data,
    }));

    draftAttachments = [];
    showAttachmentError('');
    renderDraftAttachments();

    isSending = true;
    elements.chatInput.value = '';
    autoResizeInput();
    renderThreadList();
    renderConversation();
    scrollToBottom(true);

    try {
      const response = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          language: currentLang,
          history: priorHistory,
          useWebSearch: webSearchEnabled,
          attachments: payloadAttachments,
        }),
      });

      const data = await response.json().catch(() => null);
      pendingMsg.pending = false;

      if (!response.ok || !data || !data.ok) {
        pendingMsg.error =
          data && typeof data.error === 'string' ? data.error : t('networkError');
      } else {
        pendingMsg.content = data.answer || '';
        pendingMsg.durationMs = data.durationMs || 0;
        pendingMsg.wordCount = data.wordCount || 0;
        pendingMsg.sources = getSafeSources(data.sources);
        pendingMsg.usedWebSearch = Boolean(data.usedWebSearch);
      }
    } catch {
      pendingMsg.pending = false;
      pendingMsg.error = t('networkError');
    } finally {
      isSending = false;
      thread.updatedAt = new Date().toISOString();
      saveThreads();
      autoResizeInput();
      renderThreadList();
      renderConversation();
      scrollToBottom(true);
    }
  }

  elements.chatForm.addEventListener('submit', (event) => {
    event.preventDefault();
    sendMessage(elements.chatInput.value);
  });

  elements.chatInput.addEventListener('input', autoResizeInput);
  elements.chatInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      if (!elements.sendBtn.disabled) {
        sendMessage(elements.chatInput.value);
      }
    }
  });

  elements.starterCards.forEach((card) => {
    card.addEventListener('click', () => {
      const idx = Number(card.dataset.starter);
      const starters = STRINGS[currentLang].starters;
      if (Number.isInteger(idx) && starters[idx]) {
        sendMessage(starters[idx]);
      }
    });
  });

  elements.openSidebarBtn.addEventListener('click', toggleSidebar);
  elements.closeSidebarBtn.addEventListener('click', closeMobileSidebar);
  elements.sidebarBackdrop.addEventListener('click', closeMobileSidebar);
  elements.brandHomeBtn.addEventListener('click', startNewChat);
  elements.newChatBtn.addEventListener('click', startNewChat);
  elements.headerNewChatBtn.addEventListener('click', startNewChat);

  elements.clearAllBtn.addEventListener('click', () => {
    threads = [];
    activeThreadId = null;
    saveThreads();
    renderThreadList();
    renderConversation();
  });

  elements.langButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyLanguage(btn.dataset.lang || 'en'));
  });

  if (elements.webSearchBtn) {
    elements.webSearchBtn.addEventListener('click', () => {
      webSearchEnabled = !webSearchEnabled;
      elements.webSearchBtn.classList.toggle('is-active', webSearchEnabled);
      elements.webSearchBtn.setAttribute('aria-pressed', String(webSearchEnabled));
      updateQuickWebLabel();
    });
  }

  if (elements.quickAttachBtn && elements.fileInput) {
    elements.quickAttachBtn.addEventListener('click', () => {
      if (!elements.attachBtn || !elements.attachBtn.disabled) {
        elements.fileInput.click();
      }
    });
  }

  if (elements.quickWebBtn) {
    elements.quickWebBtn.addEventListener('click', () => {
      webSearchEnabled = !webSearchEnabled;
      if (elements.webSearchBtn) {
        elements.webSearchBtn.classList.toggle('is-active', webSearchEnabled);
        elements.webSearchBtn.setAttribute('aria-pressed', String(webSearchEnabled));
      }
      updateQuickWebLabel();
      elements.chatInput.focus();
    });
  }

  if (elements.quickLangBtn) {
    elements.quickLangBtn.addEventListener('click', () => {
      applyLanguage(currentLang === 'en' ? 'bn' : 'en');
      elements.chatInput.focus();
    });
  }

  elements.exportBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    if (exportMenuOpen) {
      closeExportMenu(false);
    } else {
      openExportMenu();
    }
  });

  elements.exportMarkdownBtn.addEventListener('click', () => exportConversation('md'));
  elements.exportTextBtn.addEventListener('click', () => exportConversation('txt'));

  if (elements.attachBtn && elements.fileInput) {
    elements.attachBtn.addEventListener('click', () => {
      if (!elements.attachBtn.disabled) {
        elements.fileInput.click();
      }
    });

    elements.fileInput.addEventListener('change', () => {
      if (elements.fileInput.files && elements.fileInput.files.length > 0) {
        addFilesToDraft(elements.fileInput.files);
      }
      elements.fileInput.value = '';
    });
  }

  elements.chatInput.addEventListener('paste', (event) => {
    const items = event.clipboardData && event.clipboardData.files;
    if (items && items.length > 0) {
      event.preventDefault();
      addFilesToDraft(items);
    }
  });

  if (elements.mainPane) {
    let dragDepth = 0;
    const hasFiles = (event) =>
      Boolean(
        event.dataTransfer &&
          Array.from(event.dataTransfer.types || []).includes('Files')
      );

    elements.mainPane.addEventListener('dragenter', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth += 1;
      elements.mainPane.classList.add('is-drag-over');
    });

    elements.mainPane.addEventListener('dragover', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      elements.mainPane.classList.add('is-drag-over');
    });

    elements.mainPane.addEventListener('dragleave', () => {
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) {
        elements.mainPane.classList.remove('is-drag-over');
      }
    });

    elements.mainPane.addEventListener('drop', (event) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepth = 0;
      elements.mainPane.classList.remove('is-drag-over');
      if (event.dataTransfer && event.dataTransfer.files) {
        addFilesToDraft(event.dataTransfer.files);
      }
    });
  }

  if (elements.lightboxBackdrop) {
    elements.lightboxBackdrop.addEventListener('click', closeLightbox);
  }
  if (elements.lightboxCloseBtn) {
    elements.lightboxCloseBtn.addEventListener('click', closeLightbox);
  }

  document.addEventListener('click', (event) => {
    if (!exportMenuOpen) return;
    if (!elements.exportMenu.contains(event.target) && !elements.exportBtn.contains(event.target)) {
      closeExportMenu(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (elements.imageLightbox && !elements.imageLightbox.hidden) {
        closeLightbox();
        return;
      }
      if (exportMenuOpen) {
        closeExportMenu(true);
      }
    }
  });

  window.addEventListener('resize', () => {
    if (!isMobile()) {
      closeMobileSidebar();
    }
  });

  applyLanguage(currentLang);
  autoResizeInput();
})();
