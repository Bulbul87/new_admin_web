/**
 * Equivalence groups for Transportation sub-services (S4A, S4B Local Errands).
 * Keep in sync with seniorbackend/src/utils/transportationServiceNameAliases.js
 */

import { PROVIDER_SPEC_SEP } from '../utils/providerSpecializations';

/** first entry is canonical servId */
const EQUIVALENCE_GROUPS: string[][] = [
  ['S4A', 'doctor visit', 'doctor visit transportation', 'doctor visit accompaniment'],
  [
    'S4B',
    'S4C',
    'local errands',
    'grocery shopping',
    'grocery shopping transport and assistance',
    'grocery shopping transport assistance',
    'grocery shopping transport & assistance',
    'grocery shopping transportation and assistance',
    'pharmacy shopping',
    'pharmacy shopping transport and assistance',
    'pharmacy shopping transport assistance',
    'pharmacy shopping transport & assistance',
    'pharmacy shopping transportation and assistance',
  ],
];

export function normTransportServiceKey(name: string): string {
  return String(name || '')
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const GROUP_BY_KEY: Map<string, string> = (() => {
  const map = new Map<string, string>();
  for (const group of EQUIVALENCE_GROUPS) {
    const groupId = group[0];
    for (const entry of group) {
      map.set(normTransportServiceKey(entry), groupId);
    }
  }
  return map;
})();

export function transportGroupId(nameOrServId: string): string | null {
  const key = normTransportServiceKey(nameOrServId);
  if (!key) return null;
  return GROUP_BY_KEY.get(key) ?? null;
}

export function transportSubNamesEquivalent(a: string, b: string): boolean {
  const ga = transportGroupId(a);
  const gb = transportGroupId(b);
  if (!ga || !gb) {
    return normTransportServiceKey(a) === normTransportServiceKey(b);
  }
  return ga === gb;
}

export function parseQualifiedServiceLabel(
  label: string,
  specSep: string = PROVIDER_SPEC_SEP,
): { parent: string | null; child: string | null; raw: string } {
  const raw = String(label || '').trim();
  if (!raw) {
    return { parent: null, child: null, raw: '' };
  }
  const idx = raw.indexOf(specSep);
  if (idx === -1) {
    return { parent: null, child: normTransportServiceKey(raw), raw };
  }
  return {
    parent: normTransportServiceKey(raw.slice(0, idx)),
    child: normTransportServiceKey(raw.slice(idx + specSep.length)),
    raw,
  };
}

export function transportationServiceLabelsEquivalent(
  a: string,
  b: string,
  specSep: string = PROVIDER_SPEC_SEP,
): boolean {
  const left = parseQualifiedServiceLabel(a, specSep);
  const right = parseQualifiedServiceLabel(b, specSep);
  if (!left.raw || !right.raw) return false;

  if (normTransportServiceKey(left.raw) === normTransportServiceKey(right.raw)) {
    return true;
  }

  const leftChild = left.child;
  const rightChild = right.child;
  if (!leftChild || !rightChild) {
    if (leftChild && !rightChild) {
      return transportSubNamesEquivalent(leftChild, right.raw);
    }
    if (rightChild && !leftChild) {
      return transportSubNamesEquivalent(right.raw, rightChild);
    }
    return false;
  }

  if (left.parent && right.parent && left.parent !== right.parent) {
    return false;
  }

  return transportSubNamesEquivalent(leftChild, rightChild);
}
