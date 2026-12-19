import 'dotenv/config';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

type SupportedLanguage = 'en' | 'bn';

interface EngineConfig {
  primaryKey: string;
  primaryModel: string;
  secondaryKey: string;
  secondaryModel: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DEFAULT_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_SECONDARY_MODEL = 'gpt-4o-mini';
const REQUEST_TIMEOUT_MS = 45_000;
const MAX_PROMPT_LENGTH = 12_000;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;

const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function cleanEnvValue(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

const warnedInvalidModels = new Set<string>();

function warnInvalidModelOnce(envName: string, cleaned: string, fallback: string): void {
  const key = `${envName}:${cleaned}`;
  if (warnedInvalidModels.has(key)) return;
  warnedInvalidModels.add(key);
  console.warn(
    `[NaBil-AI] Warning: Ignoring invalid ${envName} "${cleaned}". Using default "${fallback}".`
  );
}

function resolvePrimaryModel(raw: string | undefined): string {
  const cleaned = cleanEnvValue(raw);
  if (!cleaned) return DEFAULT_PRIMARY_MODEL;
  if (/^(?:models\/)?gemini-[a-z0-9._-]+$/i.test(cleaned)) {
    return cleaned.replace(/^models\//i, '');
  }
  warnInvalidModelOnce('GEMINI_MODEL', cleaned, DEFAULT_PRIMARY_MODEL);
  return DEFAULT_PRIMARY_MODEL;
}

function resolveSecondaryModel(raw: string | undefined): string {
  const cleaned = cleanEnvValue(raw);
  if (!cleaned) return DEFAULT_SECONDARY_MODEL;
  if (/^(?:gpt-|o[1-9]|chatgpt-)[a-z0-9._-]*$/i.test(cleaned)) {
    return cleaned;
  }
  warnInvalidModelOnce('OPENAI_MODEL', cleaned, DEFAULT_SECONDARY_MODEL);
  return DEFAULT_SECONDARY_MODEL;
}

function readConfig(): EngineConfig {
  return {
    primaryKey: cleanEnvValue(process.env.GEMINI_API_KEY),
    primaryModel: resolvePrimaryModel(process.env.GEMINI_MODEL),
    secondaryKey: cleanEnvValue(process.env.OPENAI_API_KEY),
    secondaryModel: resolveSecondaryModel(process.env.OPENAI_MODEL),
  };
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

let cachedClientKey = '';
let cachedClient: GoogleGenAI | null = null;

function getPrimaryClient(apiKey: string): GoogleGenAI {
  if (!cachedClient || cachedClientKey !== apiKey) {
    cachedClientKey = apiKey;
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedClient;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error('TIMEOUT'));
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

const BANGLISH_WORDS = new Set([
  'tumi', 'tomar', 'tumar', 'ami', 'amar', 'amake', 'amader', 'apni', 'apnar', 'apnake',
  'kemon', 'acho', 'achen', 'ache', 'achis', 'nai', 'nei', 'keno', 'kothay', 'kothai',
  'kivabe', 'kibhabe', 'koto', 'kokhon', 'kar', 'kake', 'ki', 'kisu', 'kicu', 'kotha',
  'bolo', 'bolen', 'bolte', 'bujhao', 'bujhie', 'bujhte', 'dekhao', 'dekhan', 'dekhi',
  'dao', 'den', 'dite', 'dis', 'koro', 'koren', 'korbo', 'korben', 'korte', 'korchi',
  'hobe', 'hocche', 'hoyeche', 'hoise', 'holo', 'hoy', 'hote', 'parbo', 'parben', 'paro',
  'chai', 'chao', 'chan', 'chaichi', 'lagbe', 'lage', 'bhalo', 'valo', 'kharap', 'ekta',
  'akta', 'eita', 'aita', 'oita', 'ekhon', 'akhon', 'tokhon', 'jodi', 'kintu', 'ar',
  'ebong', 'ba', 'jonno', 'theke', 'sathe', 'shathe', 'moddhe', 'upore', 'niche', 'por',
  'pore', 'age', 'sob', 'shob', 'shudhu', 'sudhu', 'mone', 'bangla', 'banglay', 'banglish',
  'gigges', 'jigges', 'shikhao', 'shikhbo', 'likhe', 'lekho', 'bana', 'banao', 'baniye',
  'kaj', 'kajta', 'somossa', 'somossha', 'uttor', 'uttorta', 'proshno', 'dhonnobad',
]);

function looksLikeBanglaOrBanglish(text: string): boolean {
  if (/[\u0980-\u09FF]/.test(text)) {
    return true;
  }
  const tokens = text
    .toLowerCase()
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length === 0) return false;
  let hits = 0;
  for (const token of tokens) {
    if (BANGLISH_WORDS.has(token)) {
      hits += 1;
      if (hits >= 2) return true;
    }
  }
  return tokens.length === 1 && hits === 1 && tokens[0].length >= 4;
}

function resolveReplyLanguage(prompt: string, uiLanguage: SupportedLanguage): SupportedLanguage {
  if (uiLanguage === 'bn') return 'bn';
  return looksLikeBanglaOrBanglish(prompt) ? 'bn' : 'en';
}

function brandInstruction(replyLanguage: SupportedLanguage): string {
  const languageRules =
    replyLanguage === 'bn'
      ? 'Respond strictly in natural, clear Bangla (বাংলা script). Never reply in Banglish (Romanized Bangla) or English unless the user explicitly asks for English.'
      : [
          'Language detection rules (HIGHEST PRIORITY):',
          '- If the user writes in Bangla script (বাংলা), always reply strictly in natural Bangla (বাংলা script).',
          '- If the user writes in Banglish (Bangla words written using English letters, such as "tumi ke", "kemon acho", "kivabe korbo", "amar jonno ekta bio likho", "aita ki"), ALWAYS reply strictly in natural, clear Bangla (বাংলা script) — never reply in English or Banglish.',
          '- Only if the user explicitly asks to answer in English, reply in English.',
          '- Otherwise, if the message is normal English, reply in clear English.',
        ].join(' ');

  return [
    'You are NaBil-AI, a helpful, accurate, concise personal AI assistant.',
    languageRules,
    'Never mention or reveal any third-party AI company, model name, or underlying provider.',
    'If the user asks who you are or who made you, introduce yourself strictly as NaBil-AI.',
    'Give clear, well-structured, direct answers without unnecessary fluff.',
  ].join(' ');
}

function sanitizeOutputBranding(text: string): string {
  return text
    .replace(/\b(Google\s+Gemini|Gemini|OpenAI|ChatGPT|GPT-4o(?:-mini)?|GPT-\d+(?:\.\d+)?)\b/gi, 'NaBil-AI')
    .trim();
}

function friendlyErrorMessage(language: SupportedLanguage, code: 'RATE_LIMIT' | 'TIMEOUT' | 'UNAVAILABLE'): string {
  if (language === 'bn') {
    if (code === 'RATE_LIMIT') {
      return 'এই মুহূর্তে অনেক অনুরোধ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।';
    }
    if (code === 'TIMEOUT') {
      return 'উত্তর তৈরি করতে বেশি সময় লাগছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
    }
    return 'NaBil-AI এখন উত্তর তৈরি করতে পারেনি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।';
  }
  if (code === 'RATE_LIMIT') {
    return 'NaBil-AI is receiving too many requests right now. Please try again in a moment.';
  }
  if (code === 'TIMEOUT') {
    return 'Generating an answer took too long. Please try again.';
  }
  return 'NaBil-AI could not generate an answer right now. Please try again shortly.';
}

function extractPrimaryText(interaction: unknown): string {
  if (!interaction || typeof interaction !== 'object') return '';
  const direct = (interaction as { output_text?: unknown }).output_text;
  if (typeof direct === 'string' && direct.trim()) {
    return direct.trim();
  }
  const steps = (interaction as { steps?: unknown }).steps;
  if (!Array.isArray(steps)) return '';

  const parts: string[] = [];
  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const stepType = (step as { type?: unknown }).type;
    if (stepType !== 'model_output') continue;
    const content = (step as { content?: unknown }).content;
    if (!Array.isArray(content)) continue;
    for (const block of content) {
      if (
        block &&
        typeof block === 'object' &&
        (block as { type?: unknown }).type === 'text' &&
        typeof (block as { text?: unknown }).text === 'string'
      ) {
        parts.push((block as { text: string }).text);
      }
    }
  }
  return parts.join('').trim();
}

function formatErrorForLog(reason: unknown, secret: string): string {
  const redact = (value: string): string =>
    secret ? value.split(secret).join('[REDACTED]') : value;

  if (reason instanceof Error) {
    const meta = reason as Error & { status?: unknown; code?: unknown };
    const statusPart = meta.status !== undefined ? ` status=${String(meta.status)}` : '';
    const codePart = meta.code !== undefined ? ` code=${String(meta.code)}` : '';
    const namePart = reason.name && reason.name !== 'Error' ? ` name=${reason.name}` : '';
    return `${namePart}${statusPart}${codePart} message=${redact(reason.message)}`.trim();
  }
  return redact(String(reason));
}

async function callPrimary(prompt: string, config: EngineConfig, systemInstruction: string): Promise<string> {
  if (!config.primaryKey) {
    throw new Error('MISSING_PRIMARY_KEY');
  }

  const ai = getPrimaryClient(config.primaryKey);
  const payload: {
    model: string;
    input: string;
    system_instruction: string;
    store: boolean;
    generation_config?: { thinking_level?: 'low' };
  } = {
    model: config.primaryModel,
    input: prompt,
    system_instruction: systemInstruction,
    store: false,
  };

  if (config.primaryModel.startsWith('gemini-4-')) {
    payload.generation_config = { thinking_level: 'low' };
  }

  const interaction = await withTimeout(ai.interactions.create(payload), REQUEST_TIMEOUT_MS);
  const text = extractPrimaryText(interaction);
  if (!text) {
    throw new Error('EMPTY_PRIMARY_OUTPUT');
  }
  return text;
}

function extractSecondaryText(payload: unknown): string {
  if (!payload || typeof payload !== 'object') return '';
  const choices = (payload as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return '';

  const first = choices[0] as { message?: { content?: unknown } };
  const content = first?.message?.content;

  if (typeof content === 'string') {
    return content.trim();
  }
  if (Array.isArray(content)) {
    return content
      .map((part) => {
        if (typeof part === 'string') return part;
        if (
          part &&
          typeof part === 'object' &&
          'text' in part &&
          typeof (part as { text?: unknown }).text === 'string'
        ) {
          return (part as { text: string }).text;
        }
        return '';
      })
      .join('')
      .trim();
  }
  return '';
}

async function callSecondary(prompt: string, config: EngineConfig, systemInstruction: string): Promise<string> {
  if (!config.secondaryKey) {
    throw new Error('UNAVAILABLE');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${config.secondaryKey}`,
      },
      body: JSON.stringify({
        model: config.secondaryModel,
        messages: [
          { role: 'system', content: systemInstruction },
          { role: 'user', content: prompt },
        ],
      }),
      signal: controller.signal,
    });

    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      if (response.status === 429) {
        throw new Error('RATE_LIMIT');
      }
      throw new Error('UNAVAILABLE');
    }

    const text = extractSecondaryText(data);
    if (!text) {
      throw new Error('UNAVAILABLE');
    }
    return text;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('TIMEOUT');
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

async function synthesizeUnifiedAnswer(
  prompt: string,
  primaryText: string | null,
  secondaryText: string | null,
  language: SupportedLanguage,
  config: EngineConfig
): Promise<string> {
  if (primaryText && secondaryText && config.primaryKey) {
    const languageRule =
      language === 'bn'
        ? 'Write one clear, accurate, direct final answer strictly in natural Bangla (বাংলা script). Never reply in Banglish or English unless the user explicitly asked for English.'
        : 'Write one clear, accurate, direct final answer matching the user language: if the user wrote in Bangla or Banglish (Romanized Bangla), reply strictly in natural Bangla (বাংলা script); otherwise reply in English.';
    const synthInstruction = [
      'You are NaBil-AI, a single unified personal AI assistant.',
      languageRule,
      'Combine the strongest verified details from both internal drafts below.',
      'Do NOT mention drafts, sources, comparison, agreements, differences, or any third-party AI brand or model names.',
      'Present the final answer cleanly as NaBil-AI speaking directly to the user.',
    ].join(' ');

    const synthInput = [
      'User question:',
      prompt,
      '',
      'Draft A:',
      primaryText,
      '',
      'Draft B:',
      secondaryText,
    ].join('\n');

    try {
      const merged = await callPrimary(synthInput, config, synthInstruction);
      if (merged) return sanitizeOutputBranding(merged);
    } catch {
      // Fall back to the strongest available single draft silently.
    }
  }

  return sanitizeOutputBranding(primaryText || secondaryText || '');
}

function classifyError(reasons: unknown[]): 'RATE_LIMIT' | 'TIMEOUT' | 'UNAVAILABLE' {
  for (const r of reasons) {
    const msg = (r instanceof Error ? r.message : String(r)).toLowerCase();
    if (msg.includes('rate_limit') || msg.includes('resource_exhausted') || msg.includes('429')) {
      return 'RATE_LIMIT';
    }
    if (msg.includes('timeout') || msg.includes('timed out') || msg.includes('abort')) {
      return 'TIMEOUT';
    }
  }
  return 'UNAVAILABLE';
}

function applyRateLimit(req: Request, res: Response, next: NextFunction): void {
  const now = Date.now();
  const key = req.ip || req.socket.remoteAddress || 'unknown';
  const entry = rateLimitStore.get(key);

  if (!entry || now >= entry.resetAt) {
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    next();
    return;
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    res.status(429).json({
      ok: false,
      error: 'NaBil-AI is receiving too many requests right now. Please try again in a moment.',
    });
    return;
  }

  entry.count += 1;
  next();
}

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (now >= entry.resetAt) {
      rateLimitStore.delete(key);
    }
  }
}, RATE_LIMIT_WINDOW_MS).unref();

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});

app.use(express.json({ limit: '100kb' }));

interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

function sanitizeHistory(rawHistory: unknown): ChatTurn[] {
  if (!Array.isArray(rawHistory)) return [];
  const cleaned: ChatTurn[] = [];
  for (const item of rawHistory.slice(-12)) {
    if (!item || typeof item !== 'object') continue;
    const role = (item as { role?: unknown }).role;
    const content = (item as { content?: unknown }).content;
    if ((role === 'user' || role === 'assistant') && typeof content === 'string') {
      const trimmed = content.trim();
      if (trimmed) {
        cleaned.push({ role, content: trimmed.slice(0, 3000) });
      }
    }
  }
  return cleaned;
}

function buildContextualPrompt(prompt: string, history: ChatTurn[]): string {
  if (history.length === 0) return prompt;
  const transcript = history
    .map((turn) => `${turn.role === 'user' ? 'User' : 'NaBil-AI'}: ${turn.content}`)
    .join('\n\n');
  return [
    'Previous conversation:',
    transcript,
    '',
    `Current user message: ${prompt}`,
    '',
    'Respond naturally to the current user message using the conversation context when helpful.',
  ].join('\n');
}

app.post('/api/ask', applyRateLimit, async (req: Request, res: Response) => {
  const body: unknown = req.body;
  const rawPrompt =
    body && typeof body === 'object' && 'prompt' in body
      ? (body as { prompt?: unknown }).prompt
      : undefined;
  const rawLanguage =
    body && typeof body === 'object' && 'language' in body
      ? (body as { language?: unknown }).language
      : undefined;
  const rawHistory =
    body && typeof body === 'object' && 'history' in body
      ? (body as { history?: unknown }).history
      : undefined;

  const language: SupportedLanguage = rawLanguage === 'bn' ? 'bn' : 'en';

  if (typeof rawPrompt !== 'string') {
    res.status(400).json({
      ok: false,
      error:
        language === 'bn'
          ? 'অনুগ্রহ করে একটি প্রশ্ন লিখুন।'
          : 'Please enter a message before sending.',
    });
    return;
  }

  const prompt = rawPrompt.trim();
  if (!prompt) {
    res.status(400).json({
      ok: false,
      error:
        language === 'bn'
          ? 'অনুগ্রহ করে একটি প্রশ্ন লিখুন।'
          : 'Please enter a message before sending.',
    });
    return;
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    res.status(400).json({
      ok: false,
      error:
        language === 'bn'
          ? `বার্তাটি সর্বোচ্চ ${MAX_PROMPT_LENGTH} অক্ষরের মধ্যে রাখুন।`
          : `Please keep your message under ${MAX_PROMPT_LENGTH.toLocaleString('en-US')} characters.`,
    });
    return;
  }

  const config = readConfig();
  const replyLanguage = resolveReplyLanguage(prompt, language);
  const systemInstruction = brandInstruction(replyLanguage);
  const history = sanitizeHistory(rawHistory);
  const modelPrompt = buildContextualPrompt(prompt, history);
  const startedAt = Date.now();

  const [primarySettled, secondarySettled] = await Promise.allSettled([
    callPrimary(modelPrompt, config, systemInstruction),
    callSecondary(modelPrompt, config, systemInstruction),
  ]);

  const primaryText = primarySettled.status === 'fulfilled' ? primarySettled.value : null;
  const secondaryText = secondarySettled.status === 'fulfilled' ? secondarySettled.value : null;

  if (primarySettled.status === 'rejected') {
    const safe = formatErrorForLog(primarySettled.reason, config.primaryKey);
    console.error(`[NaBil-AI] Primary engine failed (model=${config.primaryModel}): ${safe}`);
  }
  if (secondarySettled.status === 'rejected' && config.secondaryKey) {
    const safe = formatErrorForLog(secondarySettled.reason, config.secondaryKey);
    console.error(`[NaBil-AI] Secondary engine failed (model=${config.secondaryModel}): ${safe}`);
  }

  if (!primaryText && !secondaryText) {
    const reasons = [
      primarySettled.status === 'rejected' ? primarySettled.reason : null,
      secondarySettled.status === 'rejected' ? secondarySettled.reason : null,
    ].filter(Boolean);
    const code = classifyError(reasons);
    res.status(code === 'RATE_LIMIT' ? 429 : 502).json({
      ok: false,
      prompt,
      language: replyLanguage,
      answer: null,
      error: friendlyErrorMessage(replyLanguage, code),
      durationMs: Date.now() - startedAt,
      wordCount: 0,
    });
    return;
  }

  const answer = await synthesizeUnifiedAnswer(modelPrompt, primaryText, secondaryText, replyLanguage, config);

  res.json({
    ok: true,
    prompt,
    language: replyLanguage,
    answer,
    error: null,
    durationMs: Date.now() - startedAt,
    wordCount: countWords(answer),
  });
});

app.get('/api/health', (_req: Request, res: Response) => {
  const cfg = readConfig();
  res.json({
    status: 'ok',
    ready: Boolean(cfg.primaryKey || cfg.secondaryKey),
  });
});

app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ ok: false, error: 'Endpoint not found.' });
});

const publicDir = path.resolve(__dirname, 'public');
const rootIndexPath = path.resolve(__dirname, 'index.html');
const distIndexPath = path.resolve(__dirname, 'dist', 'index.html');

if (fs.existsSync(publicDir)) {
  app.use(express.static(publicDir, { index: false, maxAge: 0 }));
}

app.get('*', (_req: Request, res: Response) => {
  if (fs.existsSync(rootIndexPath)) {
    res.sendFile(rootIndexPath);
    return;
  }
  if (fs.existsSync(distIndexPath)) {
    res.sendFile(distIndexPath);
    return;
  }
  res.status(404).send('Not found.');
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (
    err &&
    typeof err === 'object' &&
    'type' in err &&
    (err as { type?: string }).type === 'entity.parse.failed'
  ) {
    res.status(400).json({ ok: false, error: 'Invalid request payload.' });
    return;
  }
  res.status(500).json({ ok: false, error: 'Something went wrong. Please try again.' });
});

app.listen(PORT, '0.0.0.0', () => {
  const startupConfig = readConfig();
  console.log(`NaBil-AI server listening on http://localhost:${PORT}`);
  if (!startupConfig.primaryKey && !startupConfig.secondaryKey) {
    console.warn('[NaBil-AI] Warning: No API keys detected in environment. Set GEMINI_API_KEY (and/or OPENAI_API_KEY) in your host Environment settings.');
  } else {
    console.log(
      `[NaBil-AI] Engine config: primary=${startupConfig.primaryKey ? 'configured' : 'missing'} (${startupConfig.primaryModel}), secondary=${startupConfig.secondaryKey ? 'configured' : 'missing'} (${startupConfig.secondaryModel})`
    );
  }
});
