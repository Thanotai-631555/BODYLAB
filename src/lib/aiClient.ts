import OpenAI from 'openai';

/**
 * Bangkok University closed-system AI client foundation.
 * Configured strictly via Vite environment variables (AI Studio Secrets).
 * Never hardcode API keys or log credentials/raw errors in console or UI.
 */

export const BU_AI_BASE_URL: string =
  (import.meta.env.VITE_BU_BASE_URL as string | undefined)?.trim() ||
  'https://model.bu.ac.th/v1';

export const BU_AI_MODEL: string =
  (import.meta.env.VITE_BU_MODEL as string | undefined)?.trim() ||
  'bu-nai/gemma-4-31b-it';

function getConfiguredApiKey(): string {
  const raw = import.meta.env.VITE_BU_API_KEY as string | undefined;
  return typeof raw === 'string' ? raw.trim() : '';
}

let cachedClient: OpenAI | null = null;
let cachedKeyFingerprint = '';

/**
 * Returns true when VITE_BU_API_KEY is configured in the environment.
 * Does not expose or validate the key value against the network.
 */
export function isAIConfigured(): boolean {
  return getConfiguredApiKey().length > 0;
}

/**
 * Lazily returns an OpenAI SDK client pointing at the Bangkok University
 * private endpoint, or null if VITE_BU_API_KEY is not configured.
 */
export function getAIClient(): OpenAI | null {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    cachedClient = null;
    cachedKeyFingerprint = '';
    return null;
  }

  const fingerprint = `${apiKey.length}:${BU_AI_BASE_URL}`;
  if (!cachedClient || cachedKeyFingerprint !== fingerprint) {
    cachedClient = new OpenAI({
      apiKey,
      baseURL: BU_AI_BASE_URL,
      dangerouslyAllowBrowser: true,
    });
    cachedKeyFingerprint = fingerprint;
  }

  return cachedClient;
}
