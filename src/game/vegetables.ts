export type VegId = 'tomato' | 'carrot' | 'cabbage' | 'corn' | 'eggplant'

export const VEG_IDS: readonly VegId[] = ['tomato', 'carrot', 'cabbage', 'corn', 'eggplant']

export type VegRecord = Record<VegId, number>

// Placeholder display names/colors: edit here only.
export const VEGETABLES: Record<VegId, { name: string; color: string; emoji: string }> = {
  tomato: { name: 'Cà chua', color: '#ef4444', emoji: '🍅' },
  carrot: { name: 'Cà rốt', color: '#f97316', emoji: '🥕' },
  cabbage: { name: 'Bắp cải', color: '#22c55e', emoji: '🥬' },
  corn: { name: 'Bắp', color: '#eab308', emoji: '🌽' },
  eggplant: { name: 'Cà tím', color: '#a855f7', emoji: '🍆' },
}

export function zeroRecord(): VegRecord {
  return { tomato: 0, carrot: 0, cabbage: 0, corn: 0, eggplant: 0 }
}
