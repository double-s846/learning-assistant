import type { DictResult } from '@/types'
import { read, remove, STORAGE_KEYS, write } from './storage.ts'

const MAX_CONTEXT_CACHE_ENTRIES = 200

function isContextCacheEntry(value: unknown): value is [string, DictResult] {
  if (!Array.isArray(value) || typeof value[0] !== 'string' || !value[0] || value[0].length > 5000) {
    return false
  }
  const result = value[1] as Partial<DictResult> | null
  return Boolean(result && result.source === 'qwen-context' &&
    typeof result.word === 'string' && typeof result.lemma === 'string' &&
    typeof result.glossZh === 'string' && typeof result.glossContextZh === 'string' &&
    result.glossContextZh.trim())
}

/** Keeps successful sentence-aware meanings on this device across reloads. */
export class DictContextCache {
  private readonly entries: Map<string, DictResult>
  private readonly limit: number

  constructor(limit = MAX_CONTEXT_CACHE_ENTRIES) {
    this.limit = Math.max(1, Math.floor(limit))
    const stored = read<unknown>(STORAGE_KEYS.dictContextCache, [])
    const entries = Array.isArray(stored) ? stored.filter(isContextCacheEntry) : []
    this.entries = new Map(entries.slice(-this.limit))
  }

  get(key: string): DictResult | undefined {
    return this.entries.get(key)
  }

  set(key: string, result: DictResult): void {
    if (result.source !== 'qwen-context' || !result.glossContextZh?.trim()) return
    this.entries.delete(key)
    this.entries.set(key, result)
    while (this.entries.size > this.limit) {
      this.entries.delete(this.entries.keys().next().value!)
    }
    write(STORAGE_KEYS.dictContextCache, [...this.entries.entries()])
  }

  clear(): void {
    this.entries.clear()
    remove(STORAGE_KEYS.dictContextCache)
  }
}
