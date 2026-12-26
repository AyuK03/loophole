// Progress stays on this device. There are no accounts and nothing is sent anywhere.
type Save = { stars: Record<string, number>; cheats: string[]; met: boolean };
const KEY = "loophole-duel";
export const save: Save = { stars: {}, cheats: [], met: false };
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) ?? "{}")); } catch { /* unreadable or blocked: start fresh */ }
export function keep() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* lasts until the tab closes */ } }
