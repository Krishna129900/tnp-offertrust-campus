// ============================================================
// TNP OfferTrust on Campus — Server-Side OpenRouter Gemma 4 Client
// ============================================================
// Strictly server-only! Never import from client components.
// ============================================================

import type { ChatMessage } from './types';

const FALLBACK_MODELS = [
  'google/gemma-4-31b-it:free',
  'google/gemma-4-26b-a4b-it:free',
  'google/gemma-4-31b-it',
  'google/gemma-3-27b-it:free',
  'google/gemma-3-27b-it',
];

export interface OpenRouterResponse {
  content: string;
  model: string;
  fallback: boolean;
}

export async function callGemmaViaOpenRouter(
  messages: { role: 'system' | 'user' | 'assistant'; content: string }[],
  options?: { temperature?: number; maxTokens?: number }
): Promise<OpenRouterResponse | null> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const baseUrl = (process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1').replace(/\/$/, '');
  const configuredModel = process.env.OPENROUTER_MODEL || 'google/gemma-4-31b-it:free';

  if (!apiKey || apiKey === 'your_key_here') {
    return null;
  }

  // Deduplicate models preserving priority
  const modelsToTry = Array.from(new Set([configuredModel, ...FALLBACK_MODELS]));

  for (const model of modelsToTry) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 14000);

      // Some Gemma variants prefer system instructions prepended into first user turn if strict role issues arise,
      // though OpenRouter normalizes system prompts. We pass standard OpenAI-compatible payload first.
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          'HTTP-Referer': 'https://tnp-offertrust.vercel.app',
          'X-Title': 'TNP OfferTrust on Campus',
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: options?.temperature ?? 0.4,
          max_tokens: options?.maxTokens ?? 700,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeout);

      if (!response.ok) {
        // If 400 because system prompt unsupported on a specific provider route, retry by folding system into user message
        if (response.status === 400 && messages[0]?.role === 'system') {
          const systemText = messages[0].content;
          const folded: ChatMessage[] = messages.slice(1).map((m, idx) =>
            idx === 0 && m.role === 'user'
              ? { role: 'user', content: `[Instructions]\n${systemText}\n\n[User Query]\n${m.content}` }
              : (m as ChatMessage)
          );
          const retry = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${apiKey}`,
              'HTTP-Referer': 'https://tnp-offertrust.vercel.app',
              'X-Title': 'TNP OfferTrust on Campus',
            },
            body: JSON.stringify({
              model,
              messages: folded,
              temperature: options?.temperature ?? 0.4,
              max_tokens: options?.maxTokens ?? 700,
            }),
          });
          if (retry.ok) {
            const retryData = await retry.json();
            const text = retryData?.choices?.[0]?.message?.content?.trim();
            if (text) {
              return { content: text, model, fallback: false };
            }
          }
        }
        continue;
      }

      const data = await response.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (text) {
        return { content: text, model, fallback: false };
      }
    } catch {
      // Try next fallback model
      continue;
    }
  }

  return null;
}
