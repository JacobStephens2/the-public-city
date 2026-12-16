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
      'Separates economic Class from Status closure (Stände) and tracks municipal tension between patrimonial ward patronage and rational-legal civil service. The game uses Steward Legitimacy to represent the public mandate at stake in urgent petitions.',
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
      'Informs the game’s five domains of Human Flourishing and the Cohort Equity Floor. Urgent petitions draw on the lowest local health, belonging and civic voice values. The thresholds and deadlines are gameplay choices.',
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
    id: 'dubois-study-1898',
    title: 'The Study of the Negro Problems',
    author: 'W.E.B. Du Bois',
    year: '1898',
    category: 'sociology',
    citation:
      'Du Bois, "The Study of the Negro Problems," Annals of the AAPSS 11 (Jan. 1898), pp. 1–23.',
    identifier: 'JSTOR: 1009474',
    url: 'https://www.jstor.org/stable/1009474',
    provenance: '[JSTOR-full-text]',
    howUsedInSim:
      'Anchors Du Bois’s Era 2 framing ("a plexus of social problems") linking wages, housing closure, and ward politics.',
  },
  {
    id: 'catto-streetcars-1867-1871',
    title: '1867 Streetcar Desegregation Act & 1871 Election Day Riot',
    author: 'Philip S. Foner & Andrew Diemer',
    year: '1867 / 1871',
    category: 'philadelphia-history',
    citation:
      'Foner, "The Battle to End Discrimination Against Negroes on Philadelphia Streetcars" (PA History 1973); Diemer, "Reconstructing Philadelphia" (PMHB 2009).',
    identifier: 'JSTOR: 27772152 | JSTOR: 40543520',
    url: 'https://www.jstor.org/stable/27772152',
    provenance: '[JSTOR-full-text]',
    howUsedInSim:
      'Grounds Era 2 streetcar civil rights (Caroline Le Count & Octavius Catto, 1867) and the 1871 4th/5th/7th Ward Election Day violence.',
  },
  {
    id: 'warner-private-city-1968',
    title: 'The Private City: Philadelphia in Three Periods of Its Growth',
    author: 'Sam Bass Warner Jr.',
    year: '1968',
    category: 'philadelphia-history',
    citation:
      'Warner, The Private City: Philadelphia in Three Periods of Its Growth (Univ. of Pennsylvania Press, 1968), pp. 3–4, 50, 109, 216–219.',
    identifier: 'IA: privatecityphila00warn',
    url: 'https://archive.org/details/privatecityphila00warn',
    provenance: '[Archive-search-verified]',
    howUsedInSim:
      'Models American "privatism," Baldwin/Kensington manufacturing districts, business civic withdrawal, and the Vare brothers’ South Philly contractor machine.',
  },
  {
    id: 'alexander-migrant-families-1921',
    title: 'The Standard of Living Among One Hundred Negro Migrant Families in Philadelphia',
    author: 'Sadie Tanner Mossell [Alexander]',
    year: '1921',
    category: 'economics',
    citation:
      'Mossell, Annals of the AAPSS 98 (Nov. 1921), pp. 173–218; Banks, Journal of Economic Perspectives 36(4), 2022.',
    identifier: 'JSTOR: 1015062 | JSTOR: 27171137',
    url: 'https://www.jstor.org/stable/1015062',
    provenance: '[JSTOR-full-text]',
    howUsedInSim:
      'Grounds Era 3 starting migration wage/rent gaps ("depreciated significance" of money income under housing closure) and Sadie Alexander’s Guide analysis.',
  },
  {
    id: 'holc-philadelphia-1937',
    title: '1937 HOLC Residential Security Map & Area Descriptions of Philadelphia',
    author: 'Home Owners’ Loan Corporation / Mapping Inequality',
    year: '1937',
    category: 'philadelphia-history',
    citation:
      'HOLC Philadelphia Survey (June 1937), University of Richmond Digital Scholarship Lab Mapping Inequality dataset.',
    identifier: 'Mapping Inequality: PA/Philadelphia',
    url: 'https://dsl.richmond.edu/panorama/redlining/map/PA/Philadelphia/areas',
    provenance: '[Open-primary-archive]',
    howUsedInSim:
      'Calibrates Era 3 initial district housing quality, rent segregation, and credit exclusion across Philadelphia’s 12 simulated wards (Grades A–D).',
  },
  {
    id: 'charter-1951-countryman',
    title: '1951 Home Rule Charter, Commission on Human Relations & Up South',
    author: 'Matthew J. Countryman',
    year: '2006',
    category: 'philadelphia-history',
    citation:
      'Countryman, Up South: Civil Rights and Black Power in Philadelphia (Univ. of Pennsylvania Press, 2006), pp. 13, 45–49; Bauman (1981, JSTOR 27772706).',
    identifier: 'IA: upsouthcivilrigh0000matt | JSTOR: 27772706',
    url: 'https://archive.org/details/upsouthcivilrigh0000matt',
    provenance: '[Archive-search-verified / JSTOR-full-text]',
    howUsedInSim:
      'Models Sadie Alexander’s 1951 Charter non-discrimination drafting, civil service reform, Selective Patronage, and Cecil Moore’s 1963 protests.',
  },
  {
    id: 'bacon-crosstown-hodos',
    title: 'Society Hill Urban Renewal & The Crosstown Expressway Coalition',
    author: 'John F. Bauman, Jerome Hodos & Thomas Fitzgerald',
    year: '1981–2025',
    category: 'philadelphia-history',
    citation:
      'Bauman (PA History 1981); Hodos, Drexel Law Review 3(1) (2010); Fitzgerald, Philadelphia Inquirer (May 21, 2025).',
    identifier: 'JSTOR: 27772706 | GALE|A347003366 | GALE|A840706455',
    url: 'https://www.jstor.org/stable/27772706',
    provenance: '[JSTOR-full-text / Gale-full-text]',
    howUsedInSim:
      'Grounds Era 3 urban renewal displacement in Society Hill and the multiracial Hawthorne/South Street revolt that defeated I-695.',
  },
  {
    id: 'mckee-problem-of-jobs',
    title: 'The Problem of Jobs: Liberalism, Race, and Deindustrialization in Philadelphia',
    author: 'Guian A. McKee',
    year: '2008',
    category: 'economics',
    citation:
      'McKee, The Problem of Jobs (Univ. of Chicago Press, 2008), pp. 4–16; Simon & Alnutt, PMHB 131(4) (2007), p. 400.',
    identifier: 'IA: problemofjobslib0000mcke | JSTOR: 20093970',
    url: 'https://archive.org/details/problemofjobslib0000mcke',
    provenance: '[Archive-search-verified / JSTOR-full-text]',
    howUsedInSim:
      'Models post-1950 Philadelphia manufacturing job collapse (350K to <31K), PIDC vs. OIC policy bifurcation, and spatial mismatch.',
  },
  {
    id: 'anderson-cosmopolitan-canopy',
    title: 'The Cosmopolitan Canopy, Streetwise & Code of the Street',
    author: 'Elijah Anderson',
    year: '1990–2011',
    category: 'sociology',
    citation:
      'Anderson, "The Cosmopolitan Canopy," Annals 595 (2004), pp. 14–31; Streetwise (1990); Code of the Street (1999).',
    identifier: 'JSTOR: 4127607 | DOI: 10.1177/0002716204266833',
    url: 'https://www.jstor.org/stable/4127607',
    provenance: '[JSTOR-full-text / Archive-search-verified]',
    howUsedInSim:
      'Shapes Era 4 Public Sphere canopies (Reading Terminal Market vs. segregated corridors) and West Philly/Germantown Avenue sorting boundaries.',
  },
  {
    id: 'move-commission-1985',
    title: '1985 Osage Avenue MOVE Crisis & Special Investigation Commission',
    author: 'Roger D. Simon, Brian Alnutt & Philadelphia Special Investigation Commission',
    year: '1986 / 2007',
    category: 'philadelphia-history',
    citation:
      'Simon & Alnutt, "Philadelphia, 1982–2007," PMHB 131(4) (2007), pp. 407–410; Violence in America (Gale, 1999).',
    identifier: 'JSTOR: 20093970 | GALE|BT2350011259',
    url: 'https://www.jstor.org/stable/20093970',
    provenance: '[JSTOR-full-text / Gale-full-text]',
    howUsedInSim:
      'Grounds Era 4’s opening municipal legitimacy & disciplinary policing shock in West Philadelphia (1985).',
  },
  {
    id: 'eds-meds-pilot-abatement',
    title: 'Eds & Meds Anchor Economy, PILOTs, Tax Abatement & 2014 LOOP',
    author: 'Maria Di Miceli, Jason Laughlin & Claudia Vargas',
    year: '1994–2019',
    category: 'economics',
    citation:
      'Di Miceli, Tax Lawyer 66(4) (2013); Vargas, Phila. Inquirer (Feb. 18, 2014); Laughlin, Phila. Inquirer (Dec. 23, 2019).',
    identifier: 'GALE|A360118767 | GALE|A358876340 | GALE|A609540035',
    url: 'https://philadelphiaencyclopedia.org/essays/hospitals-economic-development/',
    provenance: '[Gale-full-text]',
    howUsedInSim:
      'Models Era 4 anchor-institution tax-exemption (PILOT) tension, 10-year tax-abatement Point Breeze/Grad Hospital surge, and LOOP homeowner protection.',
  },
  {
    id: 'philly-heat-septa-commons',
    title: 'Philadelphia Urban Canopy Inequality, Heat Stress & SEPTA Regional Funding',
    author: 'Michelle C. Kondo et al., Samantha Seiden et al. & Keith Barrow',
    year: '2014–2026',
    category: 'philadelphia-history',
    citation:
      'Kondo et al., Lancet Planetary Health (2020); Seiden et al., Environments 13(4) (2026); Barrow, International Railway Journal (2014).',
    identifier: 'DOI: 10.3390/environments13040214 | GALE|A627903946 | GALE|A376392528',
    url: 'https://www.phila.gov/programs/philly-tree-plan/',
    provenance: '[Gale-full-text / Open-primary-archive]',
    howUsedInSim:
      'Drives Era 4 biopolitical tree-canopy cooling differentials (5–6% Hunting Park/Point Breeze vs. 20% city mean) and SEPTA fiscal-cliff transit corridors.',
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
