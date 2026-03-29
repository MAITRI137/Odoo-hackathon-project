import "server-only";

import path from "path";
import { mkdir, readFile, writeFile } from "fs/promises";

import { LOCAL_CACHE_DIR } from "@/lib/constants";

type CacheEnvelope<T> = {
  updatedAt: number;
  data: T;
};

function getCachePath(fileName: string) {
  return path.resolve(process.cwd(), LOCAL_CACHE_DIR, fileName);
}

export async function readCacheFile<T>(fileName: string) {
  try {
    const raw = await readFile(getCachePath(fileName), "utf-8");
    return JSON.parse(raw) as CacheEnvelope<T>;
  } catch {
    return null;
  }
}

export async function writeCacheFile<T>(fileName: string, data: T) {
  const cachePath = getCachePath(fileName);
  await mkdir(path.dirname(cachePath), { recursive: true });
  await writeFile(
    cachePath,
    JSON.stringify(
      {
        updatedAt: Date.now(),
        data
      } satisfies CacheEnvelope<T>,
      null,
      2
    ),
    "utf-8"
  );
}
