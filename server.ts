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

function resolveSecondaryKey(raw: string | undefined): string {
  const cleaned = cleanEnvValue(raw);
  if (!cleaned) return '';
  if (/^sk-[A-Za-z0-9_-]{16,}$/.test(cleaned)) {
    return cleaned;
  }
  const key = 'OPENAI_API_KEY:invalid';
  if (!warnedInvalidModels.has(key)) {
    warnedInvalidModels.add(key);
    console.warn(
      '[NaBil-AI] Warning: Ignoring invalid OPENAI_API_KEY format. Secondary engine disabled until a valid key is set.'
    );
  }
  return '';
}

function readConfig(): EngineConfig {
  return {
    primaryKey: cleanEnvValue(process.env.GEMINI_API_KEY),
    primaryModel: resolvePrimaryModel(process.env.GEMINI_MODEL),
    secondaryKey: resolveSecondaryKey(process.env.OPENAI_API_KEY),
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

function currentDateContext(): string {
  const now = new Date();
  const formatted = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(now);
  const year = now.getUTCFullYear();
  return `Today's real current date is ${formatted} (UTC), and the current year is ${year}. Always treat ${year} as the current year when answering date, year, or time-relative questions. Never say the current year is 2024.`;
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
    currentDateContext(),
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

function friendlyErrorMessage(
  language: SupportedLanguage,
  code: 'RATE_LIMIT' | 'TIMEOUT' | 'UNAVAILABLE',
  useWebSearch = false
): string {
  if (language === 'bn') {
    if (code === 'RATE_LIMIT') {
      return useWebSearch
        ? 'লাইভ ওয়েব সার্চের সীমা শেষ হয়েছে। সাধারণ উত্তর পেতে ওয়েব বন্ধ করে আবার চেষ্টা করুন, অথবা কিছুক্ষণ পর চেষ্টা করুন।'
        : 'এই মুহূর্তে অনেক অনুরোধ চলছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।';
    }
    if (code === 'TIMEOUT') {
      return 'উত্তর তৈরি করতে বেশি সময় লাগছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
    }
    return 'NaBil-AI এখন উত্তর তৈরি করতে পারেনি। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।';
  }
  if (code === 'RATE_LIMIT') {
    return useWebSearch
      ? 'Live web search has reached its current limit. Turn off Web to continue with a standard reply, or try again later.'
      : 'NaBil-AI is receiving too many requests right now. Please try again in a moment.';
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

interface GroundingSource {
  url: string;
  title: string;
}

interface PrimaryResult {
  text: string;
  sources: GroundingSource[];
}

function sanitizeCitationUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function fallbackTitleFromUrl(safeUrl: string): string {
  try {
    return new URL(safeUrl).hostname.replace(/^www\./i, '');
  } catch {
    return safeUrl;
  }
}

function extractGroundingSources(interaction: unknown): GroundingSource[] {
  if (!interaction || typeof interaction !== 'object') return [];
  const steps = (interaction as { steps?: unknown }).steps;
  if (!Array.isArray(steps)) return [];

  const byUrl = new Map<string, GroundingSource>();
  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    if ((step as { type?: unknown }).type !== 'model_output') continue;
    const content = (step as { content?: unknown }).content;
    if (!Array.isArray(content)) continue;

    for (const block of content) {
      if (!block || typeof block !== 'object') continue;
      if ((block as { type?: unknown }).type !== 'text') continue;
      const annotations = (block as { annotations?: unknown }).annotations;
      if (!Array.isArray(annotations)) continue;

      for (const ann of annotations) {
        if (!ann || typeof ann !== 'object') continue;
        if ((ann as { type?: unknown }).type !== 'url_citation') continue;
        const rawUrl = (ann as { url?: unknown }).url;
        if (typeof rawUrl !== 'string' || !rawUrl.trim()) continue;
        const safeUrl = sanitizeCitationUrl(rawUrl);
        if (!safeUrl || byUrl.has(safeUrl)) continue;

        const rawTitle = (ann as { title?: unknown }).title;
        const title =
          typeof rawTitle === 'string' && rawTitle.trim()
            ? rawTitle.trim().slice(0, 140)
            : fallbackTitleFromUrl(safeUrl);
        byUrl.set(safeUrl, { url: safeUrl, title });
        if (byUrl.size >= 8) {
          return Array.from(byUrl.values());
        }
      }
    }
  }
  return Array.from(byUrl.values());
}

type AttachmentKind = 'image' | 'pdf' | 'text';

interface ValidatedAttachment {
  name: string;
  mimeType: string;
  size: number;
  kind: AttachmentKind;
  base64Data: string;
  textContent?: string;
}

type MultimodalContentBlock =
  | { type: 'image'; mime_type: string; data: string }
  | { type: 'document'; mime_type: string; data: string }
  | { type: 'text'; text: string };

const MAX_ATTACHMENTS = 3;
const MAX_ATTACHMENT_BYTES = 4 * 1024 * 1024;
const MAX_TOTAL_ATTACHMENT_BYTES = 8 * 1024 * 1024;
const MAX_TEXT_ATTACHMENT_CHARS = 60_000;

const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const TEXT_EXTENSIONS = new Set([
  '.txt', '.md', '.markdown', '.csv', '.tsv', '.json', '.xml', '.yaml', '.yml',
  '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.py', '.java', '.c', '.cpp',
  '.h', '.cs', '.go', '.rs', '.php', '.rb', '.swift', '.kt', '.sql', '.sh',
  '.html', '.htm', '.css', '.scss', '.env', '.log', '.ini', '.toml',
]);

function normalizeMimeType(rawMime: string, fileName: string): { kind: AttachmentKind; mimeType: string } | null {
  const mime = rawMime.trim().toLowerCase();
  if (ALLOWED_IMAGE_MIMES.has(mime)) {
    return { kind: 'image', mimeType: mime };
  }
  if (mime === 'application/pdf') {
    return { kind: 'pdf', mimeType: 'application/pdf' };
  }
  if (mime === 'image/jpg') {
    return { kind: 'image', mimeType: 'image/jpeg' };
  }
  const dotIdx = fileName.lastIndexOf('.');
  const ext = dotIdx >= 0 ? fileName.slice(dotIdx).toLowerCase() : '';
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
  if (ext === '.pdf') {
    return { kind: 'pdf', mimeType: 'application/pdf' };
  }
  if (ext === '.png') return { kind: 'image', mimeType: 'image/png' };
  if (ext === '.jpg' || ext === '.jpeg') return { kind: 'image', mimeType: 'image/jpeg' };
  if (ext === '.webp') return { kind: 'image', mimeType: 'image/webp' };
  if (ext === '.gif') return { kind: 'image', mimeType: 'image/gif' };
  return null;
}

function sanitizeAttachments(
  rawAttachments: unknown,
  language: SupportedLanguage
): { ok: true; attachments: ValidatedAttachment[] } | { ok: false; error: string } {
  if (rawAttachments === undefined || rawAttachments === null) {
    return { ok: true, attachments: [] };
  }
  if (!Array.isArray(rawAttachments)) {
    return {
      ok: false,
      error: language === 'bn' ? 'অবৈধ ফাইল ডেটা।' : 'Invalid attachment payload.',
    };
  }
  if (rawAttachments.length > MAX_ATTACHMENTS) {
    return {
      ok: false,
      error:
        language === 'bn'
          ? `একটি বার্তায় সর্বোচ্চ ${MAX_ATTACHMENTS}টি ফাইল যুক্ত করা যাবে।`
          : `You can attach up to ${MAX_ATTACHMENTS} files per message.`,
    };
  }

  const cleaned: ValidatedAttachment[] = [];
  let totalBytes = 0;

  for (const item of rawAttachments) {
    if (!item || typeof item !== 'object') {
      return {
        ok: false,
        error: language === 'bn' ? 'অবৈধ ফাইল ডেটা।' : 'Invalid attachment item.',
      };
    }
    const rawName = (item as { name?: unknown }).name;
    const rawMime = (item as { mimeType?: unknown }).mimeType;
    const rawData = (item as { data?: unknown }).data;

    if (typeof rawName !== 'string' || typeof rawData !== 'string') {
      return {
        ok: false,
        error: language === 'bn' ? 'অবৈধ ফাইল ফরম্যাট।' : 'Invalid attachment format.',
      };
    }

    const safeName = rawName.replace(/[\r\n\0]/g, '').trim().slice(0, 120) || 'file';
    const normalized = normalizeMimeType(typeof rawMime === 'string' ? rawMime : '', safeName);
    if (!normalized) {
      return {
        ok: false,
        error:
          language === 'bn'
            ? `"${safeName}" ফাইল ধরনটি সমর্থিত নয়। ছবি, PDF বা টেক্সট/কোড ফাইল দিন।`
            : `"${safeName}" is not a supported file type. Please attach an image, PDF, or text/code file.`,
      };
    }

    const strippedData = rawData.replace(/^data:[^;]+;base64,/i, '').replace(/\s+/g, '');
    if (!strippedData || !/^[A-Za-z0-9+/=]+$/.test(strippedData)) {
      return {
        ok: false,
        error:
          language === 'bn'
            ? `"${safeName}" ফাইলটি পড়া যায়নি।`
            : `Could not read "${safeName}".`,
      };
    }

    const decoded = Buffer.from(strippedData, 'base64');
    if (decoded.byteLength === 0) {
      return {
        ok: false,
        error:
          language === 'bn'
            ? `"${safeName}" ফাইলটি খালি।`
            : `"${safeName}" is empty.`,
      };
    }
    if (decoded.byteLength > MAX_ATTACHMENT_BYTES) {
      return {
        ok: false,
        error:
          language === 'bn'
            ? `"${safeName}" ফাইলটি খুব বড় (সর্বোচ্চ ৪ MB)।`
            : `"${safeName}" exceeds the 4 MB per-file limit.`,
      };
    }

    totalBytes += decoded.byteLength;
    if (totalBytes > MAX_TOTAL_ATTACHMENT_BYTES) {
      return {
        ok: false,
        error:
          language === 'bn'
            ? 'একটি বার্তার মোট ফাইল সাইজ সর্বোচ্চ ৮ MB হতে পারবে।'
            : 'Total attachments exceed the 8 MB limit per message.',
      };
    }

    let textContent: string | undefined;
    if (normalized.kind === 'text') {
      const fullText = decoded.toString('utf8');
      textContent =
        fullText.length > MAX_TEXT_ATTACHMENT_CHARS
          ? `${fullText.slice(0, MAX_TEXT_ATTACHMENT_CHARS)}\n\n[Truncated due to length]`
          : fullText;
    }

    cleaned.push({
      name: safeName,
      mimeType: normalized.mimeType,
      size: decoded.byteLength,
      kind: normalized.kind,
      base64Data: normalized.kind === 'text' ? '' : strippedData,
      textContent,
    });
  }

  return { ok: true, attachments: cleaned };
}

function buildPrimaryInput(prompt: string, attachments: ValidatedAttachment[]): string | MultimodalContentBlock[] {
  if (attachments.length === 0) {
    return prompt;
  }

  const blocks: MultimodalContentBlock[] = [];
  for (const att of attachments) {
    if (att.kind === 'image') {
      blocks.push({
        type: 'image',
        mime_type: att.mimeType,
        data: att.base64Data,
      });
    } else if (att.kind === 'pdf') {
      blocks.push({
        type: 'document',
        mime_type: 'application/pdf',
        data: att.base64Data,
      });
    } else {
      blocks.push({
        type: 'text',
        text: `Attached file: "${att.name}"\n---\n${att.textContent ?? ''}\n---`,
      });
    }
  }
  blocks.push({
    type: 'text',
    text: prompt,
  });
  return blocks;
}

async function callPrimary(
  prompt: string,
  config: EngineConfig,
  systemInstruction: string,
  useWebSearch = false,
  attachments: ValidatedAttachment[] = []
): Promise<PrimaryResult> {
  if (!config.primaryKey) {
    throw new Error('MISSING_PRIMARY_KEY');
  }

  const ai = getPrimaryClient(config.primaryKey);
  const payload: {
    model: string;
    input: string | MultimodalContentBlock[];
    system_instruction: string;
    store: boolean;
    tools?: Array<{ type: 'google_search' }>;
    generation_config?: { thinking_level?: 'low' };
  } = {
    model: config.primaryModel,
    input: buildPrimaryInput(prompt, attachments),
    system_instruction: systemInstruction,
    store: false,
  };

  if (useWebSearch) {
    payload.tools = [{ type: 'google_search' }];
  }

  if (config.primaryModel.startsWith('gemini-4-')) {
    payload.generation_config = { thinking_level: 'low' };
  }

  const interaction = await withTimeout(ai.interactions.create(payload), REQUEST_TIMEOUT_MS);
  const text = extractPrimaryText(interaction);
  if (!text) {
    throw new Error('EMPTY_PRIMARY_OUTPUT');
  }
  const sources = useWebSearch ? extractGroundingSources(interaction) : [];
  return { text, sources };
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
      const err = new Error(`UPSTREAM_HTTP_${response.status}`) as Error & { status?: number };
      err.status = response.status;
      throw err;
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
      currentDateContext(),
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
      const merged = await callPrimary(synthInput, config, synthInstruction, false);
      if (merged.text) return sanitizeOutputBranding(merged.text);
    } catch {
      // Fall back to the strongest available single draft silently.
    }
  }

  return sanitizeOutputBranding(primaryText || secondaryText || '');
}

function classifyError(reasons: unknown[]): 'RATE_LIMIT' | 'TIMEOUT' | 'UNAVAILABLE' {
  for (const r of reasons) {
    if (r && typeof r === 'object' && 'status' in r && (r as { status?: unknown }).status === 429) {
      return 'RATE_LIMIT';
    }
    const msg = (r instanceof Error ? r.message : String(r)).toLowerCase();
    if (
      msg.includes('rate_limit') ||
      msg.includes('resource_exhausted') ||
      msg.includes('quota') ||
      msg.includes('429')
    ) {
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

app.use(express.json({ limit: '12mb' }));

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
  const rawWebSearch =
    body && typeof body === 'object' && 'useWebSearch' in body
      ? (body as { useWebSearch?: unknown }).useWebSearch
      : undefined;
  const rawAttachments =
    body && typeof body === 'object' && 'attachments' in body
      ? (body as { attachments?: unknown }).attachments
      : undefined;

  const language: SupportedLanguage = rawLanguage === 'bn' ? 'bn' : 'en';
  const useWebSearch = rawWebSearch === true;

  if (rawPrompt !== undefined && typeof rawPrompt !== 'string') {
    res.status(400).json({
      ok: false,
      error:
        language === 'bn'
          ? 'অনুগ্রহ করে একটি প্রশ্ন লিখুন অথবা ফাইল যুক্ত করুন।'
          : 'Please enter a message or attach a file before sending.',
    });
    return;
  }

  const attachmentResult = sanitizeAttachments(rawAttachments, language);
  if (!attachmentResult.ok) {
    res.status(400).json({
      ok: false,
      error: attachmentResult.error,
    });
    return;
  }
  const attachments = attachmentResult.attachments;
  const hasAttachments = attachments.length > 0;

  const userPrompt = typeof rawPrompt === 'string' ? rawPrompt.trim() : '';
  if (!userPrompt && !hasAttachments) {
    res.status(400).json({
      ok: false,
      error:
        language === 'bn'
          ? 'অনুগ্রহ করে একটি প্রশ্ন লিখুন অথবা ফাইল যুক্ত করুন।'
          : 'Please enter a message or attach a file before sending.',
    });
    return;
  }
  if (userPrompt.length > MAX_PROMPT_LENGTH) {
    res.status(400).json({
      ok: false,
      error:
        language === 'bn'
          ? `বার্তাটি সর্বোচ্চ ${MAX_PROMPT_LENGTH} অক্ষরের মধ্যে রাখুন।`
          : `Please keep your message under ${MAX_PROMPT_LENGTH.toLocaleString('en-US')} characters.`,
    });
    return;
  }

  const prompt =
    userPrompt ||
    (language === 'bn'
      ? 'সংযুক্ত ফাইলটি বিশ্লেষণ করে সহজভাবে সারসংক্ষেপ ও মূল বিষয়গুলো বুঝিয়ে বলো।'
      : 'Please analyze and clearly explain the attached file(s).');

  const config = readConfig();
  const replyLanguage = resolveReplyLanguage(userPrompt || prompt, language);
  const systemInstruction = brandInstruction(replyLanguage);
  const history = sanitizeHistory(rawHistory);
  const modelPrompt = buildContextualPrompt(prompt, history);
  const startedAt = Date.now();
  const allowSecondary = !useWebSearch && !hasAttachments && Boolean(config.secondaryKey);

  const [primarySettled, secondarySettled] = await Promise.allSettled([
    callPrimary(modelPrompt, config, systemInstruction, useWebSearch, attachments),
    allowSecondary
      ? callSecondary(modelPrompt, config, systemInstruction)
      : Promise.reject(new Error('DISABLED')),
  ]);

  const primaryResult = primarySettled.status === 'fulfilled' ? primarySettled.value : null;
  const primaryText = primaryResult ? primaryResult.text : null;
  const groundedSources = primaryResult ? primaryResult.sources : [];
  const secondaryText = secondarySettled.status === 'fulfilled' ? secondarySettled.value : null;

  const bothFailed = !primaryText && !secondaryText;
  if (primarySettled.status === 'rejected' && config.primaryKey) {
    const safe = formatErrorForLog(primarySettled.reason, config.primaryKey);
    const logFn = bothFailed ? console.error : console.warn;
    logFn(
      `[NaBil-AI] Primary engine failed (model=${config.primaryModel}, web=${useWebSearch}, files=${attachments.length}): ${safe}`
    );
  }
  if (allowSecondary && secondarySettled.status === 'rejected' && config.secondaryKey) {
    const safe = formatErrorForLog(secondarySettled.reason, config.secondaryKey);
    const logFn = bothFailed ? console.error : console.warn;
    logFn(`[NaBil-AI] Secondary engine failed (model=${config.secondaryModel}): ${safe}`);
  }

  if (!primaryText && !secondaryText) {
    const reasons = [
      primarySettled.status === 'rejected' ? primarySettled.reason : null,
      allowSecondary && secondarySettled.status === 'rejected' ? secondarySettled.reason : null,
    ].filter(Boolean);
    const code = classifyError(reasons);
    res.status(code === 'RATE_LIMIT' ? 429 : 502).json({
      ok: false,
      prompt: userPrompt,
      language: replyLanguage,
      answer: null,
      sources: [],
      usedWebSearch: useWebSearch,
      error: friendlyErrorMessage(replyLanguage, code, useWebSearch),
      durationMs: Date.now() - startedAt,
      wordCount: 0,
    });
    return;
  }

  const answer = await synthesizeUnifiedAnswer(modelPrompt, primaryText, secondaryText, replyLanguage, config);

  res.json({
    ok: true,
    prompt: userPrompt,
    language: replyLanguage,
    answer,
    sources: groundedSources,
    usedWebSearch: useWebSearch && Boolean(primaryText),
    attachments: attachments.map(({ name, mimeType, size, kind }) => ({
      name,
      mimeType,
      size,
      kind,
    })),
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
  if (err && typeof err === 'object' && 'type' in err) {
    const errType = (err as { type?: string }).type;
    if (errType === 'entity.too.large') {
      res.status(413).json({
        ok: false,
        error: 'Attachments are too large. Keep each file under 4 MB and total under 8 MB.',
      });
      return;
    }
    if (errType === 'entity.parse.failed') {
      res.status(400).json({ ok: false, error: 'Invalid request payload.' });
      return;
    }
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
