/** Must match provider ServicesScopeScreen / backend broadcast encoding */
export const PROVIDER_SPEC_SEP = ': ';

export type GroupedSpecialization = {
  category: string;
  subServices: string[];
};

export function parseSpecializationLine(line: string): { category: string; subService: string } {
  const trimmed = line.trim();
  const idx = trimmed.indexOf(PROVIDER_SPEC_SEP);
  if (idx === -1) {
    return { category: trimmed, subService: '' };
  }
  return {
    category: trimmed.slice(0, idx),
    subService: trimmed.slice(idx + PROVIDER_SPEC_SEP.length).trim(),
  };
}

/** Groups duplicate categories so one bullet can list multiple sub-services. */
export function groupProviderSpecializations(lines: string[]): GroupedSpecialization[] {
  const map = new Map<string, string[]>();

  for (const line of lines) {
    const { category, subService } = parseSpecializationLine(String(line));
    if (!category) continue;

    const existing = map.get(category) ?? [];
    if (subService && !existing.includes(subService)) {
      existing.push(subService);
    }
    map.set(category, existing);
  }

  return Array.from(map.entries()).map(([category, subServices]) => ({
    category,
    subServices,
  }));
}
