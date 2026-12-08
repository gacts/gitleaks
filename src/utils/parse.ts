const TRUE_VALUES = new Set(['true', '1', 'yes', 'on'])

/**
 * Converts a string to a boolean value. Returns true for 'true', '1', 'yes', 'on' (case-insensitive), and false
 * for any other value.
 */
export const stringToBool = (value: string): boolean =>
  TRUE_VALUES.has(
    value
      .trim()
      .replace(/^(['"`])(.*)\1$/, '$2')
      .trim()
      .toLowerCase()
  )
