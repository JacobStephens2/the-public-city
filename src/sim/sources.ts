import type { SociologicalLens, SourceEntry } from './types';

export interface LensSourceMapping {
  label: string;
  theorists: string;
  description: string;
  sourceIds: string[];
}

export const LENS_SOURCES: Record<SociologicalLens, LensSourceMapping> = {
  flourishing: {
    label: 'Human Flourishing',
    theorists: 'Sen · Nussbaum · VanderWeele',
    description:
      'Composite Cohort capabilities across material security, health, belonging, dignity, and civic voice.',
    sourceIds: ['sen-nussbaum-vanderweele'],
  },
  material: {
    label: 'Material & Rent',
    theorists: 'Marx · Harvey · Alonso · Forrester',
    description:
      'Land-rent gradients, housing quality aging, and wage-to-rent displacement pressures.',
    sourceIds: ['marx-harvey', 'alonso-forrester-tiebout'],
  },
  cohesion: {
    label: 'Cohesion & Plausibility',
    theorists: 'Durkheim · Berger · Du Bois · Burgess',
    description:
      'Solidarity & Plausibility Structures anchored by Civic Institutions vs. turnover Anomie.',
    sourceIds: [
      'durkheim-division',
      'berger-luckmann',
      'dubois-philly-negro',
      'burgess-city',
    ],
  },
  power: {
    label: 'Power & Closure',
    theorists: 'Weber · Tilly · Memmi · Foucault',
    description:
      'Sovereign/disciplinary/biopolitical modes, status exclusion, and bureaucratic vs. machine power.',
    sourceIds: [
      'weber-city',
      'tilly-inequality',
      'memmi-racism',
      'foucault-biopolitics',
    ],
  },
  sorting: {
    label: 'Contact & Sorting',
    theorists: 'Simmel · Schelling · Axelrod',
    description:
      'Crosscutting Public Spheres vs. neighborhood tipping segregation across Transit Corridors.',
    sourceIds: [
      'simmel-metropolis',
      'schelling-segregation',
      'axelrod-culture',
    ],
  },
};

export const SOURCES_CODEX: SourceEntry[] = [
  {
    id: 'berger-luckmann',
    title: 'Invitation to Sociology & The Social Construction of Reality',
    author: 'Peter L. Berger & Thomas Luckmann',
    year: '1963 / 1966',
    category: 'sociology',
    citation:
      'Berger, Invitation to Sociology (1963); Berger & Luckmann, The Social Construction of Reality (1966).',
    identifier: 'DOI: 10.2307/3319670 | 10.4324/9781003320609-11',
    url: 'https://doi.org/10.2307/3319670',
    provenance: '[Crossref-verified]',
    howUsedInSim:
      'Drives District Plausibility Structures: Civic Institutions stabilize shared reality; rapid demographic or economic shocks fracture plausibility unless institutions adapt.',
  },
  {
    id: 'durkheim-division',
    title: 'The Division of Labor in Society & Suicide',
    author: 'Émile Durkheim',
    year: '1893 / 1897',
    category: 'sociology',
    citation: 'Durkheim, The Division of Labor in Society (1893); Suicide (1897).',
    identifier: 'IEP: emile-durkheim',
    url: 'https://iep.utm.edu/emile-durkheim/',
    provenance: '[IEP-verified]',
    howUsedInSim:
      'Models Solidarity vs. Anomie: rapid growth or economic shock outpacing Civic Institutions spikes Anomie and civic withdrawal.',
  },
  {
    id: 'weber-city',
    title: 'The City & Economy and Society',
    author: 'Max Weber',
    year: '1921 / 1922',
    category: 'sociology',
    citation: 'Weber, Economy and Society (1922); The City [Die Stadt] (1921).',
    identifier: 'SEP: weber',
    url: 'https://plato.stanford.edu/entries/weber/',
    provenance: '[SEP-verified]',
    howUsedInSim:
      'Separates economic Class from Status closure (Stände) and tracks municipal tension between patrimonial ward patronage and rational-legal civil service.',
  },
  {
    id: 'marx-harvey',
    title: 'Capital, Social Justice and the City, & The Right to the City',
    author: 'Karl Marx & David Harvey',
    year: '1867 / 1973 / 2008',
    category: 'sociology',
    citation:
      'Marx, Capital Vol. 1 (1867); Harvey, Social Justice and the City (1973) & "The Right to the City", New Left Review II/53 (2008).',
    identifier: 'DOI: 10.64590/fmh',
    url: 'https://doi.org/10.64590/fmh',
    provenance: '[Crossref-verified]',
    howUsedInSim:
      'Models surplus-extraction between productive employers and speculative land rent, driving rent burden and displacement.',
  },
  {
    id: 'foucault-biopolitics',
    title: 'Discipline and Punish & Security, Territory, Population',
    author: 'Michel Foucault',
    year: '1975 / 1977–1978',
    category: 'sociology',
    citation:
      'Foucault, Discipline and Punish (1975); Security, Territory, Population (1977–1978).',
    identifier: 'SEP: foucault',
    url: 'https://plato.stanford.edu/entries/foucault/',
    provenance: '[SEP-verified]',
    howUsedInSim:
      'Governs Sovereign, Disciplinary, and Biopolitical policing/health modes plus institutional inertia—the apparatus resists abrupt Steward decrees.',
  },
  {
    id: 'simmel-metropolis',
    title: 'The Metropolis and Mental Life & Crosscutting Social Circles',
    author: 'Georg Simmel',
    year: '1903 / 1908',
    category: 'sociology',
    citation:
      'Simmel, "The Metropolis and Mental Life" [1903], in Sennett (1969), pp. 47–60; Soziologie Ch. 6 (1908).',
    identifier: 'IA: classicessaysonc0000senn',
    url: 'https://archive.org/details/classicessaysonc0000senn',
    provenance: '[Archive-search-verified]',
    howUsedInSim:
      'Transit Corridors and inclusive Civic Institutions build crosscutting circles that bridge groups and temper sectarian polarization.',
  },
  {
    id: 'tilly-inequality',
    title: 'Durable Inequality & Contentious Politics',
    author: 'Charles Tilly',
    year: '1998',
    category: 'sociology',
    citation: 'Tilly, Durable Inequality (Univ. of California Press, 1998).',
    identifier: 'DOI: 10.1525/9780520924222',
    url: 'https://doi.org/10.1525/9780520924222',
    provenance: '[Crossref-verified]',
    howUsedInSim:
      'Models opportunity hoarding and categorical exclusion attached to District job niches and Faction patronage.',
  },
  {
    id: 'memmi-racism',
    title: 'Racism (Non-Essentialist Theory of Difference)',
    author: 'Albert Memmi',
    year: '1982 / 2000',
    category: 'sociology',
    citation:
      'Memmi, Racism, trans. Steve Martinot (Univ. of Minnesota Press, 2000 [orig. 1982]), pp. 100–121, 169–180.',
    identifier: 'DOI: 10.5749/9781452943756 | IA: racism0000memm',
    url: 'https://archive.org/details/racism0000memm',
    provenance: '[Archive-search-verified / Crossref-verified]',
    howUsedInSim:
      'Ensures Cohorts carry zero innate essentialist traits; statusExclusion captures generalized valuation of real/imaginary difference used to justify privilege.',
  },
  {
    id: 'dubois-philly-negro',
    title: 'The Philadelphia Negro: A Social Study',
    author: 'W.E.B. Du Bois',
    year: '1899',
    category: 'sociology',
    citation:
      'Du Bois, The Philadelphia Negro (Univ. of Pennsylvania, 1899), Ch. XI–XV & Map II.',
    identifier: 'IA: philadelphianegr00dubo',
    url: 'https://archive.org/details/philadelphianegr00dubo',
    provenance: '[Archive-search-verified]',
    howUsedInSim:
      'Grounds composite Cohorts (intersecting class grades within groups) and the buffering role of churches and mutual-aid beneficial societies.',
  },
  {
    id: 'burgess-city',
    title: 'The Growth of the City (Concentric Zones & Social Metabolism)',
    author: 'Ernest W. Burgess',
    year: '1925',
    category: 'sociology',
    citation:
      'Burgess, in Park, Burgess & McKenzie, The City (Univ. of Chicago Press, 1925), pp. 47–62.',
    identifier: 'IA: city0000park',
    url: 'https://archive.org/details/city0000park',
    provenance: '[Archive-search-verified]',
    howUsedInSim:
      'Models rapid migration turnover as katabolic metabolic stress buffered by local communal institutions.',
  },
  {
    id: 'schelling-segregation',
    title: 'Models of Segregation (Tipping Thresholds)',
    author: 'Thomas C. Schelling',
    year: '1969',
    category: 'economics',
    citation:
      'Schelling, "Models of Segregation," American Economic Review 59(2), May 1969, pp. 488–493.',
    identifier: 'DOI: 10.2307/1823701',
    url: 'https://www.jstor.org/stable/1823701',
    provenance: '[JSTOR-full-text]',
    howUsedInSim:
      'Drives composition-sensitive inter-District migration tipping unless tempered by crosscutting institutions and mixed-income housing.',
  },
  {
    id: 'axelrod-culture',
    title: 'The Dissemination of Culture (Homophily & Polarization)',
    author: 'Robert Axelrod',
    year: '1997',
    category: 'economics',
    citation:
      'Axelrod, "The Dissemination of Culture," Journal of Conflict Resolution 41(2), Apr. 1997, pp. 203–226.',
    identifier: 'DOI: 10.2307/174371',
    url: 'https://www.jstor.org/stable/174371',
    provenance: '[JSTOR-full-text]',
    howUsedInSim:
      'Governs 4-feature Cohort CulturalVector convergence across connected Transit Corridors vs. enclave polarization.',
  },
  {
    id: 'alonso-forrester-tiebout',
    title: 'Bid-Rent Land Use, Urban Aging Chains & Tiebout Sorting',
    author: 'William Alonso, Jay W. Forrester & Charles Tiebout',
    year: '1956–1969',
    category: 'economics',
    citation:
      'Tiebout (1956, doi:10.1086/257839); Alonso (1964, doi:10.4159/harvard.9780674730854); Forrester, Urban Dynamics (1969).',
    identifier: 'DOI: 10.1086/257839 | IA: urbandynamics0000forr',
    url: 'https://doi.org/10.1086/257839',
    provenance: '[Crossref-verified]',
    howUsedInSim:
      'Drives District landRent gradients, housingQuality aging chains, MAR vs. Jacobs externalities, and pre-1854 jurisdictional fragmentation.',
  },
  {
    id: 'sen-nussbaum-vanderweele',
    title: 'Capabilities Approach & Empirical Human Flourishing',
    author: 'Amartya Sen, Martha Nussbaum, Julianne Holt-Lunstad & Tyler VanderWeele',
    year: '1999–2025',
    category: 'flourishing',
    citation:
      'Sen (1999); Nussbaum (2011, doi:10.4159/harvard.9780674061200); Holt-Lunstad et al. (2010, PMC2910600); VanderWeele (2017, doi:10.1073/pnas.1702996114; 2025, PMC12165845).',
    identifier: 'DOI: 10.1073/pnas.1702996114 | PMC2910600',
    url: 'https://doi.org/10.1073/pnas.1702996114',
    provenance: '[PMC-full-text / Crossref-verified]',
    howUsedInSim:
      'Defines the 5-domain Human Flourishing index (material security, bodily health, belonging, dignity, civic voice) and Cohort Equity Floor.',
  },
  {
    id: 'penn-holme-1683',
    title: 'Charter for Pennsylvania (1681) & Holme Portraiture (1683)',
    author: 'William Penn & Thomas Holme',
    year: '1681–1683',
    category: 'philadelphia-history',
    citation:
      'Charter for the Province of Pennsylvania (1681, Avalon); Thomas Holme, A Portraiture of the City of Philadelphia (1683).',
    identifier: 'purl.stanford.edu/jj125yt6481',
    url: 'https://purl.stanford.edu/jj125yt6481',
    provenance: '[Primary-archival]',
    howUsedInSim:
      'Anchors 1682 starting geography: two-river grid between Delaware and Schuylkill, Old City riverfront vs. Center Square, and Lenape Shackamaxon.',
  },
  {
    id: 'walking-purchase-lenape',
    title: 'Lenapehoking, Shackamaxon & the 1737 Walking Purchase',
    author: 'Francis Jennings, Steven C. Harper & Encyclopedia of Greater Philadelphia',
    year: '1682–1737',
    category: 'philadelphia-history',
    citation:
      'Jennings, "Scandalous Indian Policy" (PA History 1970); Harper, "Making History: Documenting the 1737 Walking Purchase" (PA History 2010).',
    identifier: 'JSTOR: 27771833 | 10.5325/pennhistory.77.2.0217 | GALE|A176911558',
    url: 'https://www.jstor.org/stable/27771833',
    provenance: '[JSTOR-full-text / Gale-full-text]',
    howUsedInSim:
      'Grounds Era 1 starting Lenape presence in Shackamaxon/Kensington and the 1737 land-treaty Inflection Point.',
  },
  {
    id: 'yellow-fever-1793',
    title: '1793 Yellow Fever: Narrative of the Black People & Short Account',
    author: 'Absalom Jones, Richard Allen & Mathew Carey',
    year: '1793–1794',
    category: 'philadelphia-history',
    citation:
      'Jones & Allen, A Narrative of the Proceedings of the Black People (1794); Carey, A Short Account of the Malignant Fever (4th ed., 1794).',
    identifier: 'IA: b32886561 | IA: b22389611',
    url: 'https://archive.org/details/b32886561',
    provenance: '[Archive-search-verified]',
    howUsedInSim:
      'Anchors the 1791 Free African Society and 1793 Yellow Fever Inflection Point on biopolitical sanitation vs. mutual-aid partnership.',
  },
  {
    id: 'nativist-1844-consolidation-1854',
    title: '1844 Nativist Riots & PA Act No. 16 (1854 Consolidation)',
    author: 'Pennsylvania General Assembly & Encyclopedia of Greater Philadelphia',
    year: '1844 / 1854',
    category: 'philadelphia-history',
    citation:
      'PA Act No. 16 of 1854 (P.L. 21, Feb. 2, 1854); Encyclopedia of Greater Philadelphia, "Nativist Riots of 1844" & "Consolidation Act of 1854".',
    identifier: 'PA Act No. 16 (1854)',
    url: 'https://www.palegis.us/statutes/unconsolidated/law-information?sessYr=1854&sessInd=0&actNum=16',
    provenance: '[Statutory-primary]',
    howUsedInSim:
      'Models fragmented district policing failure in Kensington & Southwark (1844) and the 28-municipality merger into consolidated Philadelphia (1854).',
  },
  {
    id: 'victoria3-frostpunk-hegemony',
    title: 'Cohort & Faction Systems in Victoria 3, Frostpunk 2, Hegemony, & Tammany Hall',
    author: 'Paradox, 11 bit studios, Hegemonic Project, Doug Eckhart',
    year: '2007–2024',
    category: 'game-design',
    citation:
      'Victoria 3 Dev Diaries (#1, #6, #13, #17); Frostpunk 2 City Unbound (#2–4); Hegemony Rulebook v1.1; Tammany Hall Rules.',
    identifier: 'Steam News API / Official Rulebooks',
    url: 'https://hegemonicproject.com/wp-content/uploads/2023/04/Hegemony-English-Rulebook-v1.1.pdf',
    provenance: '[Primary-design-docs]',
    howUsedInSim:
      'Informs District-scale Cohort separation from Factions, asymmetric class mechanics, and ward-level patronage vs. reform.',
  },
];

export function getSourceById(id: string): SourceEntry | undefined {
  return SOURCES_CODEX.find((s) => s.id === id);
}
