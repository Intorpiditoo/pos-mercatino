import { renderReceiptEscPos } from '../receipt/escpos';
import type { Receipt } from '../receipt/receipt';
import { PrinterError, type ReceiptPrinter } from './ReceiptPrinter';

// Stampante termica Bluetooth Low Energy tramite Web Bluetooth (Chrome su Android e desktop).
// SPERIMENTALE: molte stampanti economiche da 58 mm usano il Bluetooth "classico" (SPP), che i browser
// non supportano; quelle BLE espongono di solito uno dei servizi qui sotto.
// Nell'app Android nativa questa classe diventa BluetoothEscPosPrinter su SPP.

/** Servizi BLE "seriali" usati dalle stampanti termiche più diffuse. */
export const PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000ffe0-0000-1000-8000-00805f9b34fb',
];

/** Byte per scrittura: 20 è il massimo garantito con l'MTU minimo del BLE. */
const CHUNK = 20;

// Tipi minimi di Web Bluetooth (non inclusi nella libreria DOM di TypeScript).
interface BleCharacteristic {
  properties: { write: boolean; writeWithoutResponse: boolean };
  writeValueWithResponse?(value: BufferSource): Promise<void>;
  writeValueWithoutResponse?(value: BufferSource): Promise<void>;
  writeValue(value: BufferSource): Promise<void>;
}
interface BleService {
  getCharacteristics(): Promise<BleCharacteristic[]>;
}
interface BleServer {
  connected: boolean;
  connect(): Promise<BleServer>;
  getPrimaryServices(): Promise<BleService[]>;
}
interface BleDevice extends EventTarget {
  name?: string;
  gatt?: BleServer;
}
interface BleApi {
  requestDevice(options: { acceptAllDevices: boolean; optionalServices: string[] }): Promise<BleDevice>;
}

function bluetoothApi(): BleApi | null {
  const nav = navigator as Navigator & { bluetooth?: BleApi };
  return nav.bluetooth ?? null;
}

export function isWebBluetoothAvailable(): boolean {
  return typeof navigator !== 'undefined' && bluetoothApi() !== null;
}

export class BluetoothPrinter implements ReceiptPrinter {
  readonly kind = 'bluetooth' as const;
  private device: BleDevice | null = null;
  private characteristic: BleCharacteristic | null = null;
  private listeners = new Set<() => void>();

  get label(): string {
    return this.device?.name ? `Bluetooth: ${this.device.name}` : 'Stampante Bluetooth';
  }

  get connected(): boolean {
    return Boolean(this.device?.gatt?.connected && this.characteristic);
  }

  get deviceName(): string | null {
    return this.device?.name ?? null;
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    for (const l of this.listeners) l();
  }

  /** Apre la finestra di scelta del dispositivo: va chiamato da un tocco dell'utente. */
  async connect(): Promise<void> {
    const api = bluetoothApi();
    if (!api) throw new PrinterError('NOT_SUPPORTED', 'Questo browser non supporta il Bluetooth. Usa Chrome su Android o su computer.');
    let device: BleDevice;
    try {
      device = await api.requestDevice({ acceptAllDevices: true, optionalServices: PRINTER_SERVICES });
    } catch {
      throw new PrinterError('CANCELED', 'Nessuna stampante selezionata.');
    }
    this.device = device;
    device.addEventListener('gattserverdisconnected', () => {
      this.characteristic = null;
      this.notify();
    });
    await this.attach();
  }

  private async attach(): Promise<void> {
    const gatt = this.device?.gatt;
    if (!gatt) throw new PrinterError('NOT_CONNECTED', 'Stampante non collegata.');
    try {
      const server = gatt.connected ? gatt : await gatt.connect();
      for (const service of await server.getPrimaryServices()) {
        for (const c of await service.getCharacteristics()) {
          if (c.properties.write || c.properties.writeWithoutResponse) {
            this.characteristic = c;
            this.notify();
            return;
          }
        }
      }
    } catch {
      throw new PrinterError('CONNECTION_FAILED', 'Impossibile collegarsi: controlla che la stampante sia accesa e vicina.');
    }
    throw new PrinterError('CONNECTION_FAILED', 'Questa stampante non espone un canale di stampa riconosciuto.');
  }

  async print(receipt: Receipt): Promise<void> {
    if (!this.device) throw new PrinterError('NOT_CONNECTED', 'Nessuna stampante collegata: collegala da Impostazioni → Stampante.');
    if (!this.connected) await this.attach(); // riconnessione automatica
    const c = this.characteristic;
    if (!c) throw new PrinterError('NOT_CONNECTED', 'Stampante non raggiungibile.');
    const bytes = renderReceiptEscPos(receipt);
    try {
      for (let i = 0; i < bytes.length; i += CHUNK) {
        const chunk = bytes.slice(i, i + CHUNK);
        if (c.properties.writeWithoutResponse && c.writeValueWithoutResponse) await c.writeValueWithoutResponse(chunk);
        else if (c.writeValueWithResponse) await c.writeValueWithResponse(chunk);
        else await c.writeValue(chunk);
      }
    } catch {
      throw new PrinterError('WRITE_FAILED', 'Stampa interrotta: stampante spenta, fuori portata o senza carta. Riprova o invia la ricevuta via email.');
    }
  }
}
