import "server-only";

import {
  EXCHANGE_RATE_API_BASE,
  FX_CACHE_FILE_PREFIX,
  FX_CACHE_TTL_MS
} from "@/lib/constants";
import { readCacheFile, writeCacheFile } from "@/lib/cacheStore";
import { fetchJsonWithTimeout } from "@/lib/network";

export type FxRatesPayload = {
  base: string;
  date: string;
  rates: Record<string, number>;
};

type FxCacheValue = {
  expiresAt: number;
  payload: FxRatesPayload;
};

const fxCache = new Map<string, FxCacheValue>();

async function fetchRates(baseCurrency: string) {
  const payload = await fetchJsonWithTimeout<FxRatesPayload>(`${EXCHANGE_RATE_API_BASE}/${baseCurrency}`, {
    next: { revalidate: 60 * 60 }
  });
  fxCache.set(baseCurrency, {
    payload,
    expiresAt: Date.now() + FX_CACHE_TTL_MS
  });
  await writeCacheFile(`${FX_CACHE_FILE_PREFIX}${baseCurrency}.json`, payload);

  return payload;
}

export async function getExchangeRates(baseCurrency: string) {
  const normalizedBase = baseCurrency.toUpperCase();
  const cached = fxCache.get(normalizedBase);
  const diskCache = await readCacheFile<FxRatesPayload>(`${FX_CACHE_FILE_PREFIX}${normalizedBase}.json`);

  if (cached && cached.expiresAt > Date.now()) {
    return {
      payload: cached.payload,
      source: "cache" as const
    };
  }

  if (diskCache && diskCache.updatedAt + FX_CACHE_TTL_MS > Date.now()) {
    fxCache.set(normalizedBase, {
      payload: diskCache.data,
      expiresAt: diskCache.updatedAt + FX_CACHE_TTL_MS
    });

    return {
      payload: diskCache.data,
      source: "cache" as const
    };
  }

  try {
    const payload = await fetchRates(normalizedBase);
    return {
      payload,
      source: "live" as const
    };
  } catch (error) {
    if (cached) {
      return {
        payload: cached.payload,
        source: "stale-cache" as const
      };
    }
    if (diskCache) {
      fxCache.set(normalizedBase, {
        payload: diskCache.data,
        expiresAt: Date.now() + FX_CACHE_TTL_MS
      });
      return {
        payload: diskCache.data,
        source: "stale-cache" as const
      };
    }
    throw error;
  }
}

export async function convertAmountToCompanyCurrency(
  amount: number,
  fromCurrency: string,
  baseCurrency: string
) {
  const normalizedFrom = fromCurrency.toUpperCase();
  const normalizedBase = baseCurrency.toUpperCase();

  if (normalizedFrom === normalizedBase) {
    return {
      convertedAmount: amount,
      exchangeRate: 1,
      source: "identity" as const,
      warning: null as string | null
    };
  }

  try {
    const { payload, source } = await getExchangeRates(normalizedBase);
    const rateFromBase = payload.rates[normalizedFrom];

    if (!rateFromBase) {
      return {
        convertedAmount: amount,
        exchangeRate: 1,
        source,
        warning: `No exchange rate available for ${normalizedFrom}`
      };
    }

    const exchangeRate = 1 / rateFromBase;
    return {
      convertedAmount: Number((amount * exchangeRate).toFixed(2)),
      exchangeRate: Number(exchangeRate.toFixed(6)),
      source,
      warning: null as string | null
    };
  } catch {
    return {
      convertedAmount: amount,
      exchangeRate: 1,
      source: "fallback" as const,
      warning: "Live exchange rates are currently unavailable. The submitted amount was saved without conversion."
    };
  }
}
