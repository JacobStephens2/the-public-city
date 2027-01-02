import type { DistrictId, SocialClass } from '../types';
import type { Dice } from './dice';

/** What a trade lets a line of dialogue assume about the speaker's day. */
export type TradeKind = 'mill' | 'dock' | 'house' | 'farm' | 'build' | 'shop' | 'desk' | 'care' | 'iron' | 'cart' | 'food' | 'teach';

interface Trade {
  title: string;
  from: number;
  to: number;
  classes: SocialClass[];
  who: 'm' | 'w' | 'b';
  kind: TradeKind;
  districts?: DistrictId[];
}

const CLASS: Record<string, SocialClass> = {
  R: 'proprietor-merchant', A: 'artisan-yeoman', H: 'wage-laborer', P: 'precarious-poor',
};
const PLACE: Record<string, DistrictId[]> = {
  river: ['old-city', 'southwark', 'kensington', 'northern-liberties'],
  mills: ['manayunk', 'kensington', 'frankford', 'germantown', 'northern-liberties'],
  fields: ['passyunk', 'west-philly', 'manayunk', 'frankford', 'germantown', 'moyamensing'],
  core: ['old-city', 'center-square'],
  shops: ['spring-garden', 'kensington', 'frankford', 'northern-liberties'],
  south: ['southwark', 'moyamensing', 'passyunk'],
  campus: ['west-philly', 'spring-garden', 'center-square'],
};

/** title | first year | last year | classes (R rich, A artisan, H hand, P poor) | m, w or both | kind | places */
const TABLE = `
farmer|1682|1890|A|m|farm|fields
farm hand|1682|1890|HP|m|farm|fields
market gardener|1720|1955|A|b|farm|fields
weaver|1682|1840|A|m|mill|mills
handloom weaver|1810|1870|H|m|mill|mills
shad fisher|1682|1880|AH|m|farm|river
basket and broom maker|1700|1880|P|b|farm|
laundryman|1870|1970|H|m|house|
taxi driver|1915|2045|H|m|cart|
spinner|1682|1815|HPA|w|mill|
tanner|1682|1890|A|m|iron|shops
brickmaker|1682|1900|H|m|build|
bricklayer|1682|2050|A|m|build|
carpenter|1682|2050|A|m|build|
shipwright|1690|1900|A|m|build|river
sailmaker|1690|1870|A|m|dock|river
ropemaker|1690|1870|H|m|dock|river
sailor|1682|1940|H|m|dock|river
stevedore|1682|1970|HP|m|dock|river
porter|1682|1920|P|m|cart|
carter|1682|1915|H|m|cart|
blacksmith|1682|1910|A|m|iron|
cooper|1682|1890|A|m|build|river
baker|1682|2050|A|b|food|
baker's hand|1682|1960|H|m|food|
merchant|1682|1900|R|m|shop|
cloth merchant|1682|1880|R|b|shop|
shipping agent|1760|1950|R|m|desk|river
land surveyor|1682|1880|R|m|desk|
printer|1690|1985|A|m|shop|
bookbinder|1740|1930|A|b|shop|core
shoemaker|1682|1900|AH|m|shop|
tailor|1682|1965|AH|m|shop|
seamstress|1682|1935|HP|w|mill|
mantua maker|1720|1850|A|w|shop|
washerwoman|1682|1925|P|w|house|
housemaid|1682|1945|HP|w|house|
cook in a big house|1682|1945|HP|w|house|
midwife|1682|1920|A|w|care|
tavern keeper|1682|1840|A|b|food|
innkeeper|1682|1860|R|b|food|
dressmaker|1800|1950|A|w|shop|
oysterman|1780|1910|AH|m|food|south
pepper pot seller|1760|1890|P|w|food|
chimney sweep|1720|1870|P|m|house|
wood sawyer|1682|1860|P|m|cart|
butcher|1682|2050|A|m|food|
miller|1682|1870|A|m|food|mills
schoolmaster|1700|1892|A|m|teach|
schoolmistress|1760|1900|A|w|teach|
physician|1740|1896|R|m|care|
attorney|1740|2050|R|m|desk|
clerk|1760|1930|A|m|desk|
shopkeeper|1700|2050|A|b|shop|
canal boatman|1822|1890|H|m|cart|
mill spinner|1815|1935|H|w|mill|mills
power-loom weaver|1835|1955|H|b|mill|mills
dyer|1820|1950|H|m|mill|mills
carpet weaver|1845|1935|HA|b|mill|mills
mill owner|1825|1950|R|m|mill|mills
banker|1790|2010|R|m|desk|core
locomotive builder|1835|1928|A|m|iron|shops
iron molder|1830|1950|H|m|iron|
machinist|1840|1995|A|m|iron|
gas works stoker|1838|1935|H|m|iron|
coal heaver|1825|1945|P|m|cart|
railroad brakeman|1845|1965|H|m|cart|
omnibus driver|1831|1862|H|m|cart|
horsecar driver|1858|1897|H|m|cart|
brewer|1840|1925|A|m|food|shops
cigar maker|1840|1950|HA|b|mill|
caterer|1820|1920|A|b|food|core
barber|1780|2050|A|m|shop|
hod carrier|1845|1955|P|m|build|
ragpicker|1845|1920|P|b|cart|
huckster|1840|1950|P|b|cart|
builder of rowhouses|1850|2050|R|m|build|
department store owner|1870|1960|R|m|shop|core
saleswoman|1876|1990|H|w|shop|core
garment worker|1885|1985|HP|b|mill|
hosiery knitter|1890|1955|H|b|mill|mills
saw maker|1845|1955|A|m|iron|shops
hat factory hand|1870|1965|H|b|mill|kensington
sugar house hand|1870|1981|H|m|food|kensington
street paver|1880|1955|P|m|build|
subway digger|1903|1930|P|m|build|
trolley motorman|1893|1960|H|m|cart|
typist|1895|1975|A|w|desk|
telephone operator|1895|1970|A|w|desk|
nurse|1888|2050|A|w|care|
teacher|1890|2050|A|b|teach|
doctor|1895|2050|R|b|care|
social worker|1905|2050|A|b|care|
postal clerk|1890|2030|AH|b|desk|
shipyard riveter|1895|1965|H|m|iron|river
navy yard welder|1917|1995|A|m|iron|south
arsenal shell packer|1862|1976|H|w|iron|frankford
cannery hand|1895|1965|P|b|food|
chauffeur|1908|1955|H|m|cart|
elevator operator|1895|1970|H|b|desk|
truck driver|1915|2040|H|m|cart|
radio assembler|1925|1965|H|b|iron|
auto body welder|1920|1985|H|m|iron|
bus driver|1925|2050|H|b|cart|
hospital orderly|1910|2050|HP|b|care|
hospital laundry worker|1920|2000|P|b|care|
office cleaner|1935|2050|P|b|house|
insurance salesman|1920|1995|A|m|desk|
city planner|1945|2050|R|b|desk|
accountant|1910|2050|R|b|desk|
bank teller|1945|2025|A|b|desk|
beautician|1925|2050|A|w|shop|
luncheonette cook|1925|1990|H|b|food|
school cafeteria worker|1946|2050|P|w|food|
security guard|1965|2050|P|b|desk|
nurse's aide|1950|2050|P|b|care|
home health aide|1985|2050|P|b|care|
hospital technician|1965|2050|A|b|care|campus
lab researcher|1965|2050|R|b|desk|campus
professor|1945|2050|R|b|teach|campus
line cook|1970|2050|H|b|food|
dishwasher|1965|2045|P|b|food|
restaurant owner|1970|2050|R|b|food|
nail salon worker|1988|2050|H|w|shop|
corner store owner|1975|2050|A|b|shop|
warehouse picker|1998|2045|H|b|cart|
day laborer|1985|2045|P|m|build|
roofer|1870|2050|H|m|build|
software developer|1996|2050|R|b|desk|
web designer|1998|2035|A|b|desk|
delivery rider|2014|2045|P|b|cart|
ride-share driver|2013|2040|P|b|cart|
bartender|1933|2050|H|b|food|
coffee roaster|2005|2050|A|b|food|
childcare worker|1970|2050|HP|w|teach|
heat pump fitter|2024|2050|A|b|iron|
solar roofer|2022|2050|H|b|build|
flood wall mason|2028|2050|A|b|build|river
battery line worker|2028|2050|H|b|iron|
night clinic nurse|2026|2050|A|b|care|
robot minder at the port|2030|2050|H|b|dock|river
street tree keeper|2024|2050|HP|b|farm|
`;

const TRADES: readonly Trade[] = TABLE.trim().split('\n').map((row) => {
  const [title, from, to, classes, who, kind, place] = row.split('|');
  return {
    title,
    from: Number(from),
    to: Number(to),
    classes: [...classes].map((c) => CLASS[c]),
    who: who as Trade['who'],
    kind: kind as TradeKind,
    districts: place ? (PLACE[place] ?? [place as DistrictId]) : undefined,
  };
});

const BY_TITLE = new Map(TRADES.map((t) => [t.title, t]));

export const KEEPS_HOUSE = 'keeps house';
export const RETIRED = 'no longer works';

export function tradeKind(work: string): TradeKind | undefined {
  return BY_TITLE.get(work.replace(/^(enslaved|bound|learning to be an?) /, ''))?.kind;
}

/** True while the city still has this job. Unlisted ones (keeping house, school) never end. */
export function tradeAlive(work: string, year: number): boolean {
  const trade = BY_TITLE.get(work.replace(/^(enslaved|bound|learning to be an?) /, ''));
  return !trade || year <= trade.to;
}

/** The same work under a later name. */
const RENAMED: Record<string, string> = {
  physician: 'doctor', schoolmaster: 'teacher', schoolmistress: 'teacher', 'mantua maker': 'dressmaker', 'ride-share driver': 'taxi driver',
};
export const laterName = (work: string): string | undefined => RENAMED[work];

/** Doors that were shut to women are open by law or custom after this year. */
const WOMEN_IN_ANY_TRADE = 1973;

/** Work follows class, District, year and which doors are open. Origin is never asked. */
export function findWork(
  a: { year: number; district: DistrictId; standing: SocialClass; woman: boolean; doorsOpen: number; parentWork?: string },
  d: Dice,
): string {
  // A closed door pushes people a class below the one they were raised in.
  const order: SocialClass[] = ['proprietor-merchant', 'artisan-yeoman', 'wage-laborer', 'precarious-poor'];
  let standing = a.standing;
  if (standing !== 'precarious-poor' && !d.chance(a.doorsOpen)) standing = order[order.indexOf(standing) + 1];
  const open = (t: Trade) =>
    a.year >= t.from && (a.year < t.to - 4 || t.to >= 2050) &&
    t.classes.includes(standing) &&
    (t.who === 'b' || t.who === (a.woman ? 'w' : 'm') || a.year >= WOMEN_IN_ANY_TRADE) &&
    (!t.districts || t.districts.includes(a.district));
  const choices = TRADES.filter(open);
  const inherited = a.parentWork && choices.find((t) => t.title === a.parentWork);
  if (inherited && d.chance(a.year < 1900 ? 0.5 : 0.15)) return inherited.title;
  const found = d.weighted(choices, (t) => (t.districts ? 2.2 : 1) * (a.year - t.from < 40 ? 1.4 : 1));
  if (found) return found.title;
  return a.woman && a.year < WOMEN_IN_ANY_TRADE ? KEEPS_HOUSE : 'day laborer';
}
