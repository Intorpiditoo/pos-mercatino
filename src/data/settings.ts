import {
  DEFAULT_LAYOUT,
  DEFAULT_STORE,
  parseLayout,
  serializeLayout,
  type ReceiptLayoutConfig,
  type StoreInfo,
} from '../receipt/layout';
import { parseTheme, type ThemeId } from '../domain/theme';
import type { StoredBitmap } from '../receipt/monochrome';
import type { PrinterKind } from '../printer/ReceiptPrinter';
import type { PinRecord } from '../security/pin';
import type { PosDatabase } from './db';

export class SettingsRepository {
  private readonly db: PosDatabase;

  constructor(db: PosDatabase) {
    this.db = db;
  }

  private async read<T>(key: string): Promise<T | undefined> {
    return (await this.db.settings.get(key))?.value as T | undefined;
  }

  private async write(key: string, value: unknown): Promise<void> {
    await this.db.settings.put({ key, value });
  }

  async getStore(): Promise<StoreInfo> {
    return { ...DEFAULT_STORE, ...(await this.read<Partial<StoreInfo>>('store')) };
  }

  saveStore(store: StoreInfo): Promise<void> {
    return this.write('store', store);
  }

  /** Il layout è salvato come JSON e riletto sempre attraverso parseLayout (schema bloccato). */
  async getLayout(): Promise<ReceiptLayoutConfig> {
    const json = await this.read<string>('receiptLayout');
    return json ? parseLayout(json) : structuredClone(DEFAULT_LAYOUT);
  }

  saveLayout(layout: ReceiptLayoutConfig): Promise<void> {
    return this.write('receiptLayout', serializeLayout(layout));
  }

  async getLogo(): Promise<StoredBitmap | null> {
    return (await this.read<StoredBitmap | null>('logo')) ?? null;
  }

  saveLogo(logo: StoredBitmap | null): Promise<void> {
    return this.write('logo', logo);
  }

  async getPin(): Promise<PinRecord | null> {
    return (await this.read<PinRecord>('pin')) ?? null;
  }

  savePin(record: PinRecord): Promise<void> {
    return this.write('pin', record);
  }

  async getTheme(): Promise<ThemeId> {
    return parseTheme(await this.read('theme'));
  }

  saveTheme(theme: ThemeId): Promise<void> {
    return this.write('theme', theme);
  }

  async getPrinterKind(): Promise<PrinterKind> {
    return (await this.read<PrinterKind>('printer')) ?? 'browser';
  }

  savePrinterKind(kind: PrinterKind): Promise<void> {
    return this.write('printer', kind);
  }
}
