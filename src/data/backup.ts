import type { PosDatabase } from './db';

// Backup completo del database in un file JSON (e ripristino), per la chiusura di giornata.

export const BACKUP_APP = 'pos-mercatino';
export const BACKUP_VERSION = 1;

const TABLES = ['categories', 'products', 'sales', 'saleItems', 'settings'] as const;
type TableName = (typeof TABLES)[number];

export interface Backup {
  app: typeof BACKUP_APP;
  version: typeof BACKUP_VERSION;
  exportedAt: string;
  tables: Record<TableName, unknown[]>;
}

export async function exportBackup(db: PosDatabase, now = new Date()): Promise<Backup> {
  const tables = {} as Record<TableName, unknown[]>;
  for (const name of TABLES) tables[name] = await db.table(name).toArray();
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), tables };
}

export class BackupError extends Error {}

function validate(data: unknown): Backup {
  const b = data as Partial<Backup> | null;
  if (!b || b.app !== BACKUP_APP) throw new BackupError('Il file non è un backup di POS Mercatino');
  if (b.version !== BACKUP_VERSION) throw new BackupError('Versione del backup non supportata');
  if (!b.tables || TABLES.some((t) => !Array.isArray(b.tables?.[t]))) throw new BackupError('Backup incompleto');
  return b as Backup;
}

/** Sostituisce tutti i dati con quelli del backup, in un'unica transazione (tutto o niente). */
export async function importBackup(db: PosDatabase, json: string): Promise<void> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    throw new BackupError('File non leggibile');
  }
  const backup = validate(parsed);
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const name of TABLES) {
      await db.table(name).clear();
      await db.table(name).bulkAdd(backup.tables[name]);
    }
  });
}
