/**
 * Environment variable configuration helpers.
 * Treats empty strings and .env.example placeholders as unset so the app can
 * start cleanly without secrets and report accurate "key not set" status.
 */

const PLACEHOLDER_VALUES = new Set([
  'your_sarvam_api_key_here',
  'your_google_client_id_here',
  'your_google_client_secret_here',
  'your_search_api_key_here',
  'your_upstash_redis_rest_url_here',
  'your_upstash_redis_rest_token_here',
  'replace_with_32_char_random_secret',
]);

export function getConfiguredEnv(name: string): string | undefined {
  const raw = process.env[name];
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || PLACEHOLDER_VALUES.has(trimmed)) {
    return undefined;
  }
  return trimmed;
}

export function isEnvConfigured(name: string): boolean {
  return getConfiguredEnv(name) !== undefined;
}

export interface FeatureAvailability {
  googleAuth: boolean;
  sarvamAi: boolean;
  recipientSearch: boolean;
}

export function getFeatureAvailability(): FeatureAvailability {
  return {
    googleAuth: isEnvConfigured('GOOGLE_CLIENT_ID') && isEnvConfigured('GOOGLE_CLIENT_SECRET'),
    sarvamAi: isEnvConfigured('SARVAM_API_KEY'),
    recipientSearch: isEnvConfigured('SEARCH_API_KEY'),
  };
}
