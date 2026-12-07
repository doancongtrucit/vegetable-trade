// 'cabbage' is the stored id of Súp lơ (broccoli): the id lives in the database
// (jsonb keys, column defaults), so only the display name changed.
export type VegId = 'tomato' | 'carrot' | 'cabbage' | 'corn' | 'eggplant'

/** Display order: same order as the price cards on the table. */
export const VEG_IDS: readonly VegId[] = ['corn', 'eggplant', 'carrot', 'tomato', 'cabbage']

export type VegRecord = Record<VegId, number>

/** Names and card colours as printed on the game's vegetable cards. */
export const VEGETABLES: Record<VegId, { name: string; color: string }> = {
  corn: { name: 'Ngô', color: '#f2b705' },
  eggplant: { name: 'Cà tím', color: '#7b3fa0' },
  carrot: { name: 'Cà rốt', color: '#ec6a2c' },
  tomato: { name: 'Cà chua', color: '#dc2a2f' },
  cabbage: { name: 'Súp lơ', color: '#3f9a3c' },
}

export function zeroRecord(): VegRecord {
  return { tomato: 0, carrot: 0, cabbage: 0, corn: 0, eggplant: 0 }
}
