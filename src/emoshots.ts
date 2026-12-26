// The pictures on the emote wheel: Mars himself, in what he's wearing, doing each one.
import type { Game } from './game';
const ORDER = ['wave', 'finger', 'point', 'laugh', 'clap', 'shrug', 'facepalm', 'salute', 'twostep', 'robot', 'cheer', 'bow', 'flex', 'pushup', 'sit', 'lotus', 'tree', 'warrior'];
export function still(g: Game, id: string): HTMLCanvasElement | null { const r = (g as any).r3d; if (!r || !r.emoteShots) return null; return r.emoteShots(g.playerLook(), ORDER)[ORDER.indexOf(id)] || null; }
