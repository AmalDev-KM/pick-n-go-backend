export type TemplateVariables = Record<string, string | number>;

const PLACEHOLDER = /\{\{\s*(\w+)\s*\}\}/g;

const escapeHtml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/**
 * Replaces {{placeholder}} tokens with values. Throws if a placeholder has
 * no value, so a half-filled email is never sent.
 */
export const renderTemplate = (
  template: string,
  variables: TemplateVariables,
  options: { escape: boolean }
): string =>
  template.replace(PLACEHOLDER, (_match, key: string) => {
    if (!(key in variables)) {
      throw new Error(`Missing value for email template placeholder "{{${key}}}"`);
    }
    const value = String(variables[key]);
    return options.escape ? escapeHtml(value) : value;
  });
