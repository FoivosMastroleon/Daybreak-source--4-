// What the buttons are called. Every text may contain {jump}, {use}... and it's shown as the button of whatever is in your hands:
// an Xbox controller (also before anybody has touched anything), or the keyboard as soon as somebody plays on it.
import { pads } from './core';

/** [Xbox controller, keyboard] */
export const NAMES: Record<string, [string, string]> = {
  move: ['the left stick', 'the arrows'], jump: ['A', 'F'], run: ['B', 'X'], hit: ['X', 'C'], use: ['Y', 'Y'], ok: ['A', 'Z'], back: ['B', 'X'], menu: ['Start', 'Enter'], map: ['Select', 'Tab'],
  items: ['LB', 'I'], shape: ['RT', 'T'], goal: ['Click the right stick', 'O'], emote: ['hold Select', 'hold Tab'], EMOTE: ['HOLD SELECT', 'HOLD TAB'], grab: ['RB', 'G'], lock: ['Click the right stick', 'R'], crew: ['Y', 'V'], eat: ['Click the left stick', 'V'], board: ['Hold the left stick in', 'H'], art1: ['LT', '1'], art2: ['hold LT', '2'],
  brake: ['B', 'X'], horn: ['X', 'C'], drop: ['Y', 'V'], light: ['B', 'X'], music: ['Menu > Settings', 'M'] };
export const key = (k: string) => NAMES[k] ? NAMES[k][pads.used ? 0 : 1] : k;
/** puts the names in */
export const keyed = (t: string) => t.indexOf('{') < 0 ? t : t.replace(/\{(\w+)\}/g, (m, k) => NAMES[k] ? key(k) : m);
