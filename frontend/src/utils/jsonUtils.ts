/**
 * Helper functions for JSON formatting, validation, and minification.
 */

export function beautifyJson(input: string, indentSpaces: number = 4): string {
  if (!input.trim()) return '';
  const parsed = JSON.parse(input);
  return JSON.stringify(parsed, null, indentSpaces);
}

export function minifyJson(input: string): string {
  if (!input.trim()) return '';
  const parsed = JSON.parse(input);
  return JSON.stringify(parsed);
}

export function validateJson(input: string): { valid: boolean; error?: string } {
  try {
    if (!input.trim()) return { valid: false, error: 'Input is empty' };
    JSON.parse(input);
    return { valid: true };
  } catch (err: any) {
    return { valid: false, error: err.message };
  }
}
