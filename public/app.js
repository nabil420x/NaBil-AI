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
      welcomeTitle: 'What can I help with?',
      welcomeSubtitle: 'Ask NaBil-AI in English, বাংলা, or Banglish.',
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
      welcomeTitle: 'আজ কীভাবে সাহায্য করতে পারি?',
      welcomeSubtitle: 'ইংরেজি, বাংলা অথবা Banglish-এ NaBil-AI-কে প্রশ্ন করুন।',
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

  const elements = {
    shell: document.querySelector('.app-shell'),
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
    messageList: document.getElementById('messageList'),
    chatForm: document.getElementById('chatForm'),
    chatInput: document.getElementById('chatInput'),
    sendBtn: document.getElementById('sendBtn'),
    exportBtn: document.getElementById('exportBtn'),
    exportBtnText: document.getElementById('exportBtnText'),
    exportMenu: document.getElementById('exportMenu'),
    exportMarkdownBtn: document.getElementById('exportMarkdownBtn'),
    exportTextBtn: document.getElementById('exportTextBtn'),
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
      window.localStorage.setItem(THREADS_STORAGE_KEY, JSON.stringify(threads.slice(0, MAX_THREADS)));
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
    elements.sendBtn.disabled = isSending || !elements.chatInput.value.trim();
  }

  function scrollToBottom(smooth) {
    elements.chatScroll.scrollTo({
      top: elements.chatScroll.scrollHeight,
      behavior: smooth ? 'smooth' : 'auto',
    });
  }

  function getExportableMessages(thread) {
    if (!thread || !Array.isArray(thread.messages)) return [];
    return thread.messages.filter(
      (msg) => !msg.pending && !msg.error && typeof msg.content === 'string' && msg.content.trim()
    );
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
        return `## ${speaker}\n\n${msg.content.trim()}`;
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
        const text = msg.role === 'user' ? msg.content.trim() : markdownToPlainText(msg.content).trim();
        return `${speaker}:\n${text}`;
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
    avatar.textContent = 'N';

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

      const actions = document.createElement('div');
      actions.className = 'msg-actions';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'msg-action-btn';
      copyBtn.textContent = t('copy');
      copyBtn.addEventListener('click', () => copyText(msg.content, copyBtn, 'copy'));
      actions.appendChild(copyBtn);

      const metaParts = [];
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

  function renderConversation() {
    const thread = getActiveThread();
    if (!thread || thread.messages.length === 0) {
      elements.welcomeView.hidden = false;
      elements.messageList.hidden = true;
      clearElement(elements.messageList);
      elements.headerTitle.textContent = t('headerNewChat');
      updateExportButtonState();
      return;
    }

    elements.welcomeView.hidden = true;
    elements.messageList.hidden = false;
    elements.headerTitle.textContent = thread.title;
    clearElement(elements.messageList);

    thread.messages.forEach((msg) => {
      if (msg.role === 'user') {
        const row = document.createElement('div');
        row.className = 'msg-row is-user';
        const bubble = document.createElement('div');
        bubble.className = 'user-bubble';
        bubble.textContent = msg.content;
        row.appendChild(bubble);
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

    renderThreadList();
    renderConversation();
  }

  async function sendMessage(rawText) {
    const prompt = String(rawText ?? '').trim();
    if (!prompt || isSending || prompt.length > MAX_PROMPT_LENGTH) return;

    let thread = getActiveThread();
    if (!thread) {
      thread = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: makeTitle(prompt),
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
      .filter((m) => !m.pending && !m.error && typeof m.content === 'string')
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    thread.messages.push({ role: 'user', content: prompt });
    const pendingMsg = { role: 'assistant', content: '', pending: true };
    thread.messages.push(pendingMsg);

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

  document.addEventListener('click', (event) => {
    if (!exportMenuOpen) return;
    if (!elements.exportMenu.contains(event.target) && !elements.exportBtn.contains(event.target)) {
      closeExportMenu(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && exportMenuOpen) {
      closeExportMenu(true);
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
