import type { Locale } from '@/i18n/translations';

interface BilingualPair {
  no: string;
  en: string;
  aliases?: string[];
}

const COUNTRY_ENTRIES: BilingualPair[] = [
  { no: 'Norge', en: 'Norway', aliases: ['Noreg', 'NO'] },
  { no: 'Sverige', en: 'Sweden', aliases: ['SE'] },
  { no: 'Danmark', en: 'Denmark', aliases: ['DK'] },
  { no: 'Finland', en: 'Finland', aliases: ['FI'] },
  { no: 'Island', en: 'Iceland', aliases: ['IS'] },
  { no: 'Færøyene', en: 'Faroe Islands' },
  { no: 'Grønland', en: 'Greenland' },
  { no: 'Tyskland', en: 'Germany', aliases: ['Deutschland', 'DE'] },
  { no: 'Sveits', en: 'Switzerland', aliases: ['Schweiz', 'Suisse', 'CH'] },
  { no: 'Østerrike', en: 'Austria', aliases: ['Österreich', 'AT'] },
  { no: 'Frankrike', en: 'France', aliases: ['FR'] },
  { no: 'Italia', en: 'Italy', aliases: ['IT'] },
  { no: 'Spania', en: 'Spain', aliases: ['España', 'ES'] },
  { no: 'Portugal', en: 'Portugal', aliases: ['PT'] },
  { no: 'Nederland', en: 'Netherlands', aliases: ['Holland', 'The Netherlands', 'NL'] },
  { no: 'Belgia', en: 'Belgium', aliases: ['België', 'Belgique', 'BE'] },
  { no: 'Luxembourg', en: 'Luxembourg', aliases: ['Luxemburg', 'LU'] },
  { no: 'Storbritannia', en: 'United Kingdom', aliases: ['UK', 'Great Britain', 'GB'] },
  { no: 'England', en: 'England' },
  { no: 'Skottland', en: 'Scotland' },
  { no: 'Wales', en: 'Wales' },
  { no: 'Nord-Irland', en: 'Northern Ireland' },
  { no: 'Irland', en: 'Ireland', aliases: ['IE'] },
  { no: 'Polen', en: 'Poland', aliases: ['Polska', 'PL'] },
  { no: 'Litauen', en: 'Lithuania', aliases: ['Lietuva', 'LT'] },
  { no: 'Latvia', en: 'Latvia', aliases: ['LV'] },
  { no: 'Estland', en: 'Estonia', aliases: ['Eesti', 'EE'] },
  { no: 'Tsjekkia', en: 'Czechia', aliases: ['Czech Republic', 'CZ'] },
  { no: 'Slovakia', en: 'Slovakia', aliases: ['SK'] },
  { no: 'Ungarn', en: 'Hungary', aliases: ['HU'] },
  { no: 'Kroatia', en: 'Croatia', aliases: ['HR'] },
  { no: 'Slovenia', en: 'Slovenia', aliases: ['SI'] },
  { no: 'Serbia', en: 'Serbia', aliases: ['RS'] },
  { no: 'Bosnia-Hercegovina', en: 'Bosnia and Herzegovina' },
  { no: 'Montenegro', en: 'Montenegro' },
  { no: 'Albania', en: 'Albania' },
  { no: 'Romania', en: 'Romania', aliases: ['RO'] },
  { no: 'Bulgaria', en: 'Bulgaria', aliases: ['BG'] },
  { no: 'Hellas', en: 'Greece', aliases: ['GR'] },
  { no: 'Kypros', en: 'Cyprus', aliases: ['CY'] },
  { no: 'Tyrkia', en: 'Turkey', aliases: ['Türkiye', 'TR'] },
  { no: 'Ukraina', en: 'Ukraine', aliases: ['UA'] },
  { no: 'USA', en: 'USA', aliases: ['United States', 'United States of America', 'US'] },
  { no: 'Canada', en: 'Canada', aliases: ['CA'] },
  { no: 'Mexico', en: 'Mexico', aliases: ['MX'] },
  { no: 'Brasil', en: 'Brazil', aliases: ['BR'] },
  { no: 'Japan', en: 'Japan', aliases: ['JP'] },
  { no: 'Kina', en: 'China', aliases: ['CN'] },
  { no: 'Sør-Korea', en: 'South Korea', aliases: ['Korea', 'KR'] },
  { no: 'India', en: 'India', aliases: ['IN'] },
  { no: 'Australia', en: 'Australia', aliases: ['AU'] },
  { no: 'New Zealand', en: 'New Zealand', aliases: ['NZ'] },
  { no: 'Sør-Afrika', en: 'South Africa', aliases: ['ZA'] },
  { no: 'Marokko', en: 'Morocco', aliases: ['MA'] },
  { no: 'Egypt', en: 'Egypt', aliases: ['EG'] },
  { no: 'De forente arabiske emirater', en: 'United Arab Emirates', aliases: ['UAE'] },
];

const PLACE_ENTRIES: BilingualPair[] = [
  { no: 'Köln', en: 'Cologne', aliases: ['Køln', 'Koeln'] },
  { no: 'München', en: 'Munich', aliases: ['Muenchen'] },
  { no: 'Nürnberg', en: 'Nuremberg', aliases: ['Nuernberg'] },
  { no: 'Wien', en: 'Vienna' },
  { no: 'København', en: 'Copenhagen', aliases: ['Kobenhavn'] },
  { no: 'Gøteborg', en: 'Gothenburg', aliases: ['Göteborg'] },
  { no: 'Malmø', en: 'Malmö', aliases: ['Malmo'] },
  { no: 'Helsingfors', en: 'Helsinki' },
  { no: 'Åbo', en: 'Turku' },
  { no: 'Zürich', en: 'Zurich' },
  { no: 'Genève', en: 'Geneva', aliases: ['Geneve'] },
  { no: 'Brussel', en: 'Brussels', aliases: ['Bruxelles'] },
  { no: 'Antwerpen', en: 'Antwerp' },
  { no: 'Brugge', en: 'Bruges' },
  { no: 'Gent', en: 'Ghent' },
  { no: 'Haag', en: 'The Hague', aliases: ['Den Haag'] },
  { no: 'Praha', en: 'Prague' },
  { no: 'Warszawa', en: 'Warsaw' },
  { no: 'Roma', en: 'Rome' },
  { no: 'Milano', en: 'Milan' },
  { no: 'Firenze', en: 'Florence' },
  { no: 'Venezia', en: 'Venice' },
  { no: 'Napoli', en: 'Naples' },
  { no: 'Torino', en: 'Turin' },
  { no: 'Genova', en: 'Genoa' },
  { no: 'Lissabon', en: 'Lisbon', aliases: ['Lisboa'] },
  { no: 'Aten', en: 'Athens', aliases: ['Athen'] },
  { no: 'Beograd', en: 'Belgrade' },
  { no: 'Bukarest', en: 'Bucharest', aliases: ['București', 'Bucuresti'] },
  { no: 'Moskva', en: 'Moscow' },
  { no: 'St. Petersburg', en: 'Saint Petersburg', aliases: ['Sankt Petersburg'] },
  { no: 'Kairo', en: 'Cairo' },
  { no: 'Nordkapp', en: 'North Cape' },
  { no: 'Korsika', en: 'Corsica' },
  { no: 'Sicilia', en: 'Sicily' },
  { no: 'Kreta', en: 'Crete' },
  { no: 'Mallorca', en: 'Mallorca', aliases: ['Majorca'] },
];

function buildLookupMap(entries: BilingualPair[]): Map<string, { no: string; en: string }> {
  const map = new Map<string, { no: string; en: string }>();
  for (const entry of entries) {
    const pair = { no: entry.no, en: entry.en };
    map.set(entry.no.toLowerCase(), pair);
    map.set(entry.en.toLowerCase(), pair);
    if (entry.aliases) {
      for (const alias of entry.aliases) {
        map.set(alias.toLowerCase(), pair);
      }
    }
  }
  return map;
}

const countryLookup = buildLookupMap(COUNTRY_ENTRIES);
const placeLookup = buildLookupMap([...PLACE_ENTRIES, ...COUNTRY_ENTRIES]);

export function isKnownCountry(value?: string | null): boolean {
  if (!value) return false;
  return countryLookup.has(value.trim().toLowerCase());
}

export function translateCountry(country: string | undefined | null, locale: Locale): string {
  if (!country) return '';
  const trimmed = country.trim();
  if (!trimmed) return '';
  const match = countryLookup.get(trimmed.toLowerCase());
  if (!match) return trimmed;
  return locale === 'en' ? match.en : match.no;
}

export function translatePlaceSegment(segment: string | undefined | null, locale: Locale): string {
  if (!segment) return '';
  const trimmed = segment.trim();
  if (!trimmed) return '';
  const match = placeLookup.get(trimmed.toLowerCase());
  if (!match) return trimmed;
  return locale === 'en' ? match.en : match.no;
}

/**
 * Oversetter stedsnavn (f.eks. «Köln» → «Cologne») uten å legge til land.
 */
export function translateLocationName(location: string | undefined | null, locale: Locale): string {
  if (!location) return '';
  const parts = location
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return '';
  return parts.map((part) => translatePlaceSegment(part, locale)).join(', ');
}

/**
 * Formaterer og oversetter samlet sted + land (f.eks. «Geilo, Norge» / «Geilo, Norway»,
 * «Köln, Tyskland» / «Cologne, Germany»). Unngår duplisering hvis stedsnavnet allerede
 * inneholder et land i siste ledd (f.eks. «Vilnius, Litauen»).
 */
export function formatProjectLocation(
  location: string | undefined | null,
  country: string | undefined | null,
  locale: Locale
): string {
  const rawParts = (location || '')
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  const translatedParts = rawParts.map((part) => translatePlaceSegment(part, locale));
  const lastRawPart = rawParts.length > 0 ? rawParts[rawParts.length - 1] : '';
  const alreadyHasCountry = isKnownCountry(lastRawPart);

  const translatedCountry = translateCountry(country, locale);
  if (translatedCountry && !alreadyHasCountry) {
    translatedParts.push(translatedCountry);
  }

  return translatedParts.join(', ');
}
