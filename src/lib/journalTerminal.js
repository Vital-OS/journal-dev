// Deterministic terminal commands for the universal Journal composer.
// Deliberately separate from the existing +tag extraction: only leading
// +hot/+potential/+door invokes a Door action; normal +tags remain metadata.
const HOT_COMMAND = /^\s*\+(hot|potential|door)(?=\s|$)/i;
const TAG_TOKEN = /(^|\s)\+[a-z0-9][a-z0-9_-]*\b/gi;

/**
 * @returns {null | { command: 'door.potential.add', trigger: string, title: string, invalid: boolean }}
 */
export function parseJournalTerminal(rawText) {
  const input = String(rawText ?? "");
  const matched = HOT_COMMAND.exec(input);
  if (!matched) return null;
  const content = input.slice(matched[0].length).replace(TAG_TOKEN, " ").trim();
  const title = (content.split(/\r?\n/).map((line) => line.trim()).find(Boolean) || "").slice(0, 200);
  return { command: "door.potential.add", trigger: matched[1].toLowerCase(), title, invalid: !title };
}
