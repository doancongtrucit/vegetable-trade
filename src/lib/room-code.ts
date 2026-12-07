/** "4821", "rau-4821", "RAU 4821" -> "RAU-4821"; anything else -> null. */
export function normalizeRoomCode(input: string): string | null {
  const m = /^(?:RAU-?)?(\d{4})$/.exec(input.replace(/\s+/g, '').toUpperCase())
  return m ? `RAU-${m[1]}` : null
}
