// Where saves live. In a browser: its own storage. In the Windows program (app/): real files, one for each name, written by app/main.cjs.
export interface Desk { get(k: string): string | null; set(k: string, v: string): void; del(k: string): void; keys(): string[]; folder(): void; update(): void; quit(): void; restart?(): void; full(on: boolean): void; onFull?(f: (on: boolean) => void): void; log?(line: string): void; logs?(): void }
export const desk = (window as any).desk as Desk | undefined;
/** get never throws. set throws when it couldn't be written: a save that isn't on the disk must not be called saved */
export const disk = {
  get(k: string): string | null { try { return desk ? desk.get(k) : localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { if (desk) desk.set(k, v); else localStorage.setItem(k, v); },
  del(k: string) { try { if (desk) desk.del(k); else localStorage.removeItem(k); } catch { /* it wasn't there */ } },
  keys(): string[] { try { return desk ? desk.keys() : Object.keys(localStorage); } catch { return []; } },
};
