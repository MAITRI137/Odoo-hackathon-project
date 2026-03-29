import "server-only";

import { EXTERNAL_FETCH_TIMEOUT_MS } from "@/lib/constants";

export async function fetchJsonWithTimeout<T>(
  input: string,
  init?: RequestInit,
  timeoutMs = EXTERNAL_FETCH_TIMEOUT_MS
) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(input, {
      ...init,
      signal: controller.signal
    });

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    return (await response.json()) as T;
  } finally {
    clearTimeout(timeout);
  }
}
