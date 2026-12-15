import type { AppLanguage, DateFormatMode } from '../types';

export function formatDateWithEra(
  date: Date | null | undefined,
  mode: DateFormatMode,
  language: AppLanguage
): string {
  if (!date || Number.isNaN(date.getTime())) return '—';
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = mode === 'BE' ? date.getFullYear() + 543 : date.getFullYear();
  if (language === 'th') {
    const prefix = mode === 'BE' ? 'พ.ศ. ' : 'ค.ศ. ';
    return `${day}/${month}/${year} (${prefix.trim()})`;
  }
  return `${day}/${month}/${year} (${mode === 'BE' ? 'B.E.' : 'A.D.'})`;
}
