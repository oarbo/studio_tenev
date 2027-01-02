export interface RelatedProjectCandidate {
  _id: string;
  slug?: string;
  category?: string;
  team?: string[] | string;
  client?: string;
  contractor?: string;
  use?: string | string[];
  type?: string | string[];
  coverImage?: string;
  hasProjectPage?: boolean;
  hideProjectPage?: boolean;
}

const GENERIC_CLIENT_NAMES = new Set([
  'privat',
  'private',
  'privat oppdragsgiver',
  'private client',
  'privatperson',
  'egen',
  'eigen',
  'intern',
  'internal',
]);

function normalizeToken(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

function parseNameSet(
  value?: string | string[],
  options?: { excludeGenericClients?: boolean }
): Set<string> {
  const result = new Set<string>();
  if (!value) return result;

  const entries = Array.isArray(value) ? value : [value];
  for (const entry of entries) {
    if (typeof entry !== 'string') continue;
    // Støtter både kommaseparerte felt (MultiNameTagsInput) og eldre «A & B»-strenger
    for (const part of entry.split(/[,;&]|\bog\b/i)) {
      const normalized = normalizeToken(part);
      if (!normalized) continue;
      if (options?.excludeGenericClients && GENERIC_CLIENT_NAMES.has(normalized)) {
        continue;
      }
      result.add(normalized);
    }
  }
  return result;
}

function parseTagSet(use?: string | string[], type?: string | string[]): Set<string> {
  const result = new Set<string>();
  const raw = [
    ...(Array.isArray(use) ? use : use ? [use] : []),
    ...(Array.isArray(type) ? type : type ? [type] : []),
  ];
  for (const entry of raw) {
    if (typeof entry !== 'string') continue;
    for (const part of entry.split(',')) {
      const normalized = normalizeToken(part);
      if (normalized) result.add(normalized);
    }
  }
  return result;
}

function countIntersection(a: Set<string>, b: Set<string>): number {
  let count = 0;
  for (const item of a) {
    if (b.has(item)) count++;
  }
  return count;
}

/**
 * Velger relaterte prosjekter basert på felles:
 * 1. Utbygger / oppdragsgiver (client) og entreprenør (contractor)
 * 2. Team (samarbeidspartnere og ansatte — studio-ledere som står på nesten alle
 *    prosjekter vektes ikke alene slik at urelaterte prosjekter ikke trekkes inn)
 * 3. Hovedkategori (category: bolig / naering / destinasjonsutvikling)
 *
 * Ved lik poengsum brukes overlappende type/formål som tie-breaker.
 */
export function selectRelatedProjects<T extends RelatedProjectCandidate>(
  current: RelatedProjectCandidate,
  candidates: T[],
  limit = 6
): T[] {
  const otherProjects = candidates.filter(
    (p) =>
      p._id !== current._id &&
      Boolean(p.slug) &&
      p.slug !== current.slug &&
      Boolean(p.coverImage) &&
      p.hasProjectPage !== false &&
      p.hideProjectPage !== true
  );

  if (otherProjects.length === 0) return [];

  // Finn ut om noen teammedlemmer står på nesten samtlige prosjekter (f.eks. grunnlegger),
  // slik at de ikke alene skaper støy mellom helt ulike prosjekter.
  const allWithTeam = [current, ...otherProjects]
    .map((p) => parseNameSet(p.team))
    .filter((set) => set.size > 0);
  const memberFrequency = new Map<string, number>();
  for (const set of allWithTeam) {
    for (const member of set) {
      memberFrequency.set(member, (memberFrequency.get(member) || 0) + 1);
    }
  }
  const universalTeamMembers = new Set<string>();
  if (allWithTeam.length >= 4) {
    for (const [member, freq] of memberFrequency.entries()) {
      if (freq / allWithTeam.length > 0.7) {
        universalTeamMembers.add(member);
      }
    }
  }

  const currentCategory = current.category ? normalizeToken(current.category) : '';
  const currentClients = parseNameSet(current.client, { excludeGenericClients: true });
  const currentContractors = parseNameSet(current.contractor, { excludeGenericClients: true });
  const currentTeam = new Set(
    Array.from(parseNameSet(current.team)).filter((m) => !universalTeamMembers.has(m))
  );
  const currentTags = parseTagSet(current.use, current.type);

  const scored = otherProjects.map((candidate, index) => {
    const candCategory = candidate.category ? normalizeToken(candidate.category) : '';
    const candClients = parseNameSet(candidate.client, { excludeGenericClients: true });
    const candContractors = parseNameSet(candidate.contractor, { excludeGenericClients: true });
    const candTeam = new Set(
      Array.from(parseNameSet(candidate.team)).filter((m) => !universalTeamMembers.has(m))
    );
    const candTags = parseTagSet(candidate.use, candidate.type);

    const sharedClients = countIntersection(currentClients, candClients);
    const sharedContractors = countIntersection(currentContractors, candContractors);
    const sharedTeam = countIntersection(currentTeam, candTeam);
    const sameCategory = Boolean(currentCategory && candCategory && currentCategory === candCategory);
    const sharedTags = countIntersection(currentTags, candTags);

    let primaryScore = 0;
    if (sharedClients > 0) primaryScore += 6 * sharedClients;
    if (sharedContractors > 0) primaryScore += 4 * sharedContractors;
    if (sharedTeam > 0) primaryScore += 4 * sharedTeam;
    if (sameCategory) primaryScore += 5;

    const tieBreaker = Math.min(sharedTags, 3) * 0.5;

    return {
      candidate,
      primaryScore,
      totalScore: primaryScore + tieBreaker,
      sharedTags,
      index,
    };
  });

  const matched = scored
    .filter((entry) => entry.primaryScore > 0)
    .sort((a, b) => b.totalScore - a.totalScore || a.index - b.index);

  if (matched.length > 0) {
    return matched.slice(0, limit).map((entry) => entry.candidate);
  }

  // Fallback dersom ingen prosjekter matcher på team, utbygger eller hovedkategori
  const tagFallback = scored
    .filter((entry) => entry.sharedTags > 0)
    .sort((a, b) => b.sharedTags - a.sharedTags || a.index - b.index);

  if (tagFallback.length > 0) {
    return tagFallback.slice(0, limit).map((entry) => entry.candidate);
  }

  return otherProjects.slice(0, limit);
}
