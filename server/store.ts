import fs from 'node:fs';
import path from 'node:path';
import type { OperationLog, SavedDesignRecord, ServerBlueprint } from '../src/types/discord';
import { DEV_AI_TEMPLATE, GAMING_TEMPLATE, STORE_TEMPLATE } from '../src/lib/templates';
import { createId } from '../src/lib/blueprint';

interface StoreSchema {
  designs: SavedDesignRecord[];
  logs: OperationLog[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_FILE = path.join(DATA_DIR, 'store.json');

function buildInitialStore(): StoreSchema {
  const now = new Date().toISOString();
  return {
    designs: [
      {
        id: 'des-seed-gaming',
        blueprint: { ...GAMING_TEMPLATE, id: 'des-seed-gaming', updatedAt: now },
        version: 2,
      },
      {
        id: 'des-seed-store',
        blueprint: { ...STORE_TEMPLATE, id: 'des-seed-store', updatedAt: now },
        version: 1,
      },
      {
        id: 'des-seed-dev',
        blueprint: { ...DEV_AI_TEMPLATE, id: 'des-seed-dev', updatedAt: now },
        version: 1,
      },
    ],
    logs: [
      {
        id: 'log-seed-1',
        timestamp: now,
        action: 'design_save',
        status: 'info',
        title: 'تهيئة مكتبة القوالب الأساسية',
        details: 'تم تجهيز قوالب الألعاب والمتجر ومجتمع المطورين للبدء السريع والتخصيص.',
      },
    ],
  };
}

let cachedStore: StoreSchema | null = null;

function ensureStore(): StoreSchema {
  if (cachedStore) return cachedStore;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as StoreSchema;
      if (Array.isArray(parsed.designs) && Array.isArray(parsed.logs)) {
        cachedStore = parsed;
        return cachedStore;
      }
    }
  } catch (err) {
    console.warn('Could not read data/store.json, initializing fresh store:', err);
  }
  cachedStore = buildInitialStore();
  persistStore();
  return cachedStore;
}

function persistStore(): void {
  if (!cachedStore) return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(STORE_FILE, JSON.stringify(cachedStore, null, 2), 'utf8');
  } catch (err) {
    console.warn('Could not persist data/store.json:', err);
  }
}

export function listDesigns(): SavedDesignRecord[] {
  return [...ensureStore().designs].sort((a, b) =>
    b.blueprint.updatedAt.localeCompare(a.blueprint.updatedAt),
  );
}

export function saveDesign(blueprint: ServerBlueprint, existingId?: string): SavedDesignRecord {
  const store = ensureStore();
  const targetId = existingId || blueprint.id || createId('des');
  const idx = store.designs.findIndex((d) => d.id === targetId);
  const now = new Date().toISOString();

  if (idx >= 0) {
    const updated: SavedDesignRecord = {
      ...store.designs[idx],
      blueprint: { ...blueprint, id: targetId, updatedAt: now },
      version: store.designs[idx].version + 1,
    };
    store.designs[idx] = updated;
    persistStore();
    return updated;
  }

  const created: SavedDesignRecord = {
    id: targetId,
    blueprint: { ...blueprint, id: targetId, createdAt: now, updatedAt: now },
    version: 1,
  };
  store.designs.unshift(created);
  if (store.designs.length > 50) {
    store.designs = store.designs.slice(0, 50);
  }
  persistStore();
  return created;
}

export function markDesignApplied(designId: string, guildId: string, guildName: string): void {
  const store = ensureStore();
  const found = store.designs.find((d) => d.id === designId);
  if (found) {
    found.lastAppliedGuildId = guildId;
    found.lastAppliedGuildName = guildName;
    found.lastAppliedAt = new Date().toISOString();
    persistStore();
  }
}

export function deleteDesign(id: string): boolean {
  const store = ensureStore();
  const beforeLen = store.designs.length;
  store.designs = store.designs.filter((d) => d.id !== id);
  if (store.designs.length !== beforeLen) {
    persistStore();
    return true;
  }
  return false;
}

export function listLogs(): OperationLog[] {
  return [...ensureStore().logs].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

export function addLog(entry: Omit<OperationLog, 'id' | 'timestamp'>): OperationLog {
  const store = ensureStore();
  const log: OperationLog = {
    id: createId('log'),
    timestamp: new Date().toISOString(),
    ...entry,
  };
  store.logs.unshift(log);
  if (store.logs.length > 150) {
    store.logs = store.logs.slice(0, 150);
  }
  persistStore();
  return log;
}
