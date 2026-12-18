import { CatalogRepository } from '../data/catalog';
import { PosDatabase } from '../data/db';
import { SalesRepository } from '../data/sales';
import { SettingsRepository } from '../data/settings';
import { BluetoothPrinter } from '../printer/BluetoothPrinter';
import { CashPayment } from '../payment/CashPayment';
import { BrowserPrinter } from './BrowserPrinter';

// Composizione delle dipendenze (il ruolo che Hilt ha nell'app Android):
// un solo punto in cui si decide quali implementazioni usare.

export const db = new PosDatabase();
export const catalog = new CatalogRepository(db);
export const sales = new SalesRepository(db);
export const settings = new SettingsRepository(db);

export const cashPayment = new CashPayment();

export const browserPrinter = new BrowserPrinter();
export const bluetoothPrinter = new BluetoothPrinter();
