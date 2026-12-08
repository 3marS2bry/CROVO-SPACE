import fs from 'node:fs';
import path from 'node:path';
import type { EmergencyStoreAdapter } from './functions/_lib/emergencyConfig.ts';

const STORE_DIR = path.resolve(process.cwd(), '.crovo-data');
const STORE_FILE = path.join(STORE_DIR, 'emergency-state.json');

export class NodeFileEmergencyStore implements EmergencyStoreAdapter {
  private cache: Record<string, string> = {};
  private readonly storeFile: string;
  private readonly storeDir: string;

  constructor(storeFile: string = STORE_FILE) {
    this.storeFile = storeFile;
    this.storeDir = path.dirname(storeFile);
    this.ensureLoaded();
  }

  private ensureLoaded() {
    try {
      if (!fs.existsSync(this.storeDir)) {
        fs.mkdirSync(this.storeDir, { recursive: true });
      }
      if (fs.existsSync(this.storeFile)) {
        const raw = fs.readFileSync(this.storeFile, 'utf-8');
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === 'object') {
          this.cache = parsed;
        }
      }
    } catch {
      // Ignore read errors
    }
  }

  private flush() {
    try {
      if (!fs.existsSync(this.storeDir)) {
        fs.mkdirSync(this.storeDir, { recursive: true });
      }
      const tmpFile = `${this.storeFile}.${Date.now()}.tmp`;
      fs.writeFileSync(tmpFile, JSON.stringify(this.cache, null, 2), 'utf-8');
      fs.renameSync(tmpFile, this.storeFile);
    } catch {
      // Ignore write errors
    }
  }

  async get(key: string): Promise<string | null> {
    this.ensureLoaded();
    return Object.prototype.hasOwnProperty.call(this.cache, key) ? this.cache[key] : null;
  }

  async put(key: string, value: string): Promise<void> {
    this.ensureLoaded();
    this.cache[key] = value;
    this.flush();
  }
}
