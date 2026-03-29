import "server-only";

import {
  COUNTRY_API_URL,
  COUNTRY_CACHE_FILE,
  COUNTRY_CACHE_TTL_MS
} from "@/lib/constants";
import { readCacheFile, writeCacheFile } from "@/lib/cacheStore";
import { ValidationAppError } from "@/lib/errors";
import { fetchJsonWithTimeout } from "@/lib/network";

type RestCountriesResponse = Array<{
  name?: { common?: string };
  currencies?: Record<string, { name?: string; symbol?: string }>;
}>;

export type CountryWithCurrency = {
  country: string;
  currencyCode: string;
  currencyName: string;
  currencySymbol: string;
};

type CountryCache = {
  expiresAt: number;
  countries: CountryWithCurrency[];
};

let countryCache: CountryCache | null = null;

export async function getCountriesWithCurrencies() {
  const now = Date.now();
  if (countryCache && countryCache.expiresAt > now) {
    return countryCache.countries;
  }

  const diskCache = await readCacheFile<CountryWithCurrency[]>(COUNTRY_CACHE_FILE);
  if (diskCache && diskCache.updatedAt + COUNTRY_CACHE_TTL_MS > now) {
    countryCache = {
      countries: diskCache.data,
      expiresAt: diskCache.updatedAt + COUNTRY_CACHE_TTL_MS
    };
    return diskCache.data;
  }

  try {
    const payload = await fetchJsonWithTimeout<RestCountriesResponse>(COUNTRY_API_URL, {
      next: { revalidate: 60 * 60 * 24 }
    });

    const countries = payload
      .map((entry) => {
        const country = entry.name?.common;
        const currencyEntry = Object.entries(entry.currencies ?? {})[0];
        if (!country || !currencyEntry) {
          return null;
        }

        const [currencyCode, currencyMeta] = currencyEntry;
        return {
          country,
          currencyCode,
          currencyName: currencyMeta.name ?? currencyCode,
          currencySymbol: currencyMeta.symbol ?? currencyCode
        } satisfies CountryWithCurrency;
      })
      .filter((value): value is CountryWithCurrency => Boolean(value))
      .sort((a, b) => a.country.localeCompare(b.country));

    countryCache = {
      countries,
      expiresAt: now + COUNTRY_CACHE_TTL_MS
    };
    await writeCacheFile(COUNTRY_CACHE_FILE, countries);

    return countries;
  } catch {
    if (diskCache?.data.length) {
      countryCache = {
        countries: diskCache.data,
        expiresAt: now + COUNTRY_CACHE_TTL_MS
      };
      return diskCache.data;
    }

    throw new ValidationAppError("Unable to load country and currency data");
  }
}

export async function getCountryCurrency(countryName: string) {
  const countries = await getCountriesWithCurrencies();
  return countries.find((country) => country.country.toLowerCase() === countryName.toLowerCase()) ?? null;
}

export async function getUniqueCurrencies() {
  const countries = await getCountriesWithCurrencies();
  const map = new Map<string, CountryWithCurrency>();

  countries.forEach((country) => {
    if (!map.has(country.currencyCode)) {
      map.set(country.currencyCode, country);
    }
  });

  return Array.from(map.values()).sort((a, b) => a.currencyCode.localeCompare(b.currencyCode));
}
