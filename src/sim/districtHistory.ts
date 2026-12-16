import type { DistrictId } from './types';

export interface DistrictTimelineEvent {
  year: string;
  numericYear?: number;
  title: string;
  detail: string;
}

export interface DistrictPrimaryFact {
  title: string;
  text: string;
  citation: string;
  url: string;
}

export interface DistrictCitation {
  label: string;
  provenance: string;
  url: string;
}

export interface DistrictHistoryProfile {
  id: DistrictId;
  displayName: string;
  lenapeOrOriginName: string;
  charterBadge: string;
  overview: string;
  sociologicalArc: string;
  timeline: DistrictTimelineEvent[];
  primaryFacts: DistrictPrimaryFact[];
  citations: DistrictCitation[];
  codexSourceIds: string[];
}

export const DISTRICT_HISTORIES: Record<DistrictId, DistrictHistoryProfile> = {
  frankford: {
    id: 'frankford',
    displayName: 'Frankford',
    lenapeOrOriginName:
      'Wingohocking Creek (“fine land for planting, favourite spot”) & Tacony / Tekonay Creek · Manor of Frank',
    charterBadge: 'Borough of Frankford · Incorporated March 7, 1800',
    overview:
      'Rooted along a Lenape trail that became the King’s Highway (Frankford Avenue) and powered early by a 1660s Swedish grain mill on Frankford Creek, Frankford took its name via the Frankfurt Land Company’s creek outlet and Penn’s Manor of Frank. From Henry Waddy’s 1682 Quaker homestead and 1683 provincial post office, it grew into a major stagecoach turnpike town and one of America’s earliest specialized textile, dye-house, and chemical corridors—anchored by the Frankford Arsenal (1816) and Friends Asylum before joining consolidated Philadelphia in 1854.',
    sociologicalArc:
      'Exemplifies Weberian craft-to-factory specialization alongside fierce municipal autonomy (culminating in its 1853 navigation lawsuit against Tacony Chemical Works). Frankford paired early Quaker abolitionist testimony and a durable free African American civic enclave along Foulkrod Street and Frankford A.M.E. Church with James Horrocks’s rare opening of skilled dye-works posts to Black craftsmen.',
    timeline: [
      {
        year: 'Pre-1682',
        numericYear: 1665,
        title: 'Lenape Wingohocking Trail & 1660s Swedes’ Mill',
        detail:
          'Lenape cultivated the fertile Wingohocking meadows and traveled the Tekonay path; in the 1660s Swedish settlers built a water-powered mill (“Swedes’ Mill,” later Duffield’s) on Frankford Creek before William Penn’s arrival.',
      },
      {
        year: '1682–1684',
        numericYear: 1682,
        title: 'Waddy’s Grange, First Post Office & Frankford Friends Meeting',
        detail:
          'Thomas Holme surveyed 305 acres for Henry Waddy on June 12, 1682. In July 1683 Penn authorized Waddy to run Pennsylvania’s first weekly post office at Tekonay; Frankford Friends Meeting opened its Waln St. burial ground in Dec. 1683 and meetinghouse in 1684.',
      },
      {
        year: '1696 / 1768',
        numericYear: 1768,
        title: 'King’s Highway & The Jolly Post Inn',
        detail:
          'Ordered north toward Bristol in Nov. 1696 as the King’s Highway, the road anchored colonial mail and travel at the Jolly Post hostelry north of Orthodox St. (advertised in the Pennsylvania Chronicle, March 14, 1768).',
      },
      {
        year: 'Mar 7, 1800',
        numericYear: 1800,
        title: 'Borough Incorporation & Frankford–Bristol Turnpike (1803)',
        detail:
          'Incorporated by Act of Assembly on March 7, 1800 as the Borough of Frankford; the 1803 turnpike paved its avenue into the primary Philadelphia–New York coaching and freight artery.',
      },
      {
        year: '1813–1844',
        numericYear: 1816,
        title: 'Frankford Arsenal (1816) & Dye / Calico / Chemical Corridor',
        detail:
          'The U.S. Army established Frankford Arsenal on May 27, 1816 at the creek mouth; Friends Asylum opened nearby; and Whitaker (1816), Pilling (1820), Horrocks (1821 first Phila. dye house), Lennig’s Tacony Chemical Works (1831), and Tackawanna Print Works turned Frankford Creek into a dense mill zone.',
      },
      {
        year: 'Feb 2, 1854',
        numericYear: 1854,
        title: 'Free Black Civic Enclave & 1854 Consolidation',
        detail:
          'Residents along Foulkrod St. & Bowser’s Lane sustained Frankford A.M.E. Church and mutual societies ahead of the Feb. 2, 1854 Act merging Frankford Borough and Oxford Township into Philadelphia.',
      },
    ],
    primaryFacts: [
      {
        title: '1708 Creek Bridge Petition & 1715 Marsh Survey',
        text: 'County justices petitioned in 1708 to bridge Frankford Creek because “people now sometimes passed in Danger of their Lives… Tho’ upon one of the greatest and most principal Roads in the province”; in 1715 Jonathan Dickinson noted Delaware tides overflowed its marshes while moonlight rafters raided ship timber.',
        citation: 'John F. Watson, Annals of Philadelphia Vol. 2 (1850) & Scharf & Westcott Vol. 3',
        url: 'https://archive.org/details/annalsofphiladel02wats',
      },
      {
        title: 'Borough of Frankford et al. v. Lennig (Feb. 1853)',
        text: 'One year before Consolidation, Frankford Borough won a landmark Common Pleas ruling stopping chemical industrialist Nicholas Lennig’s wharf encroachments, affirming Philadelphia’s Port Wardens held no jurisdiction inside Frankford Creek.',
        citation: 'The American Law Register, Vol. 1, No. 6 (Apr. 1853), pp. 357–367',
        url: 'https://www.jstor.org/stable/3302408',
      },
      {
        title: 'Foulkrod Street Households (1830s–1850s)',
        text: 'Dr. Richard C. Allen (1906) recorded Peter Marks (freed upon President James Monroe’s death in 1831) and Virginia Marks (born at Monticello) settling on Foulkrod Street, anchoring Frankford’s Black community.',
        citation: 'Papers Read Before the Historical Society of Frankford, Vol. 1, No. 1 (1906)',
        url: 'https://archive.org/details/papersreadbefore11hist',
      },
    ],
    citations: [
      {
        label: 'Matthew Smalarz, “Northeast Philadelphia,” Encyclopedia of Greater Philadelphia',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/northeast-philadelphia-essay/',
      },
      {
        label: 'Jean-Pierre Beugoms, “Arsenals,” Encyclopedia of Greater Philadelphia',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/arsenals/',
      },
      {
        label: 'Eleanor E. Wright & Dr. W. B. Dixon, Pamphlet of the Historical Society of Frankford (1911/1912)',
        provenance: '[Primary-archival]',
        url: 'https://archive.org/details/pamphletofhistor23hist',
      },
      {
        label: 'Borough of Frankford v. Lennig (1853), American Law Register',
        provenance: '[JSTOR-full-text]',
        url: 'https://www.jstor.org/stable/3302408',
      },
    ],
    codexSourceIds: ['penn-holme-1683', 'marx-harvey', 'weber-city'],
  },

  'old-city': {
    id: 'old-city',
    displayName: 'Old City (Dock Ward)',
    lenapeOrOriginName: 'Lenape Coaquannock / Kuequenaku (“tall pines”) · Colonial Port Core',
    charterBadge: 'City of Philadelphia Proper · Planned 1682, Chartered 1691 / 1701',
    overview:
      'Surveyor-General Thomas Holme plotted Philadelphia’s Delaware waterfront grid in 1682–1683 between Vine and Cedar Streets. Despite William Penn’s dream of a spacious “greene country towne,” Atlantic commerce crowded merchants, printers, Mariners, and master artisans within four blocks of the riverfront, filling Dock Creek and threading interior alleys like Elfreth’s Alley (1706).',
    sociologicalArc:
      'Showcases intense Jacobs diversity and public-sphere institution building (Christ Church 1695, Great Meetinghouse, London Coffeehouse, and 51 printing shops by 1785) gradually giving way by the 1840s to high bid-rents, warehousing conversions, and crowded court tenements.',
    timeline: [
      {
        year: '1682–1691',
        numericYear: 1682,
        title: 'Penn’s Landing at Blue Anchor & Budd’s Row',
        detail:
          'William Penn landed at Dock Creek’s Blue Anchor Inn in 1682 while Holme drafted the city plan; commercial congestion quickly bred attached speculator housing like Budd’s Row (~1691).',
      },
      {
        year: '1695–1755',
        numericYear: 1706,
        title: 'Elfreth’s Alley, Christ Church & High Street Market',
        detail:
          'Christ Church formed in 1695, artisans opened Elfreth’s Alley in 1706, Courthouse (1707) and High Street stalls (1745) anchored trade, and Quakers built the Great Meetinghouse (1755).',
      },
      {
        year: '1763–1785',
        numericYear: 1784,
        title: 'Print Capital & Vaulting of Dock Creek',
        detail:
          'Philadelphia’s printers expanded from 9 in 1740 to 51 by 1785; pollution from butchers and tanneries forced Dock Creek to be vaulted over into a storm sewer by 1784.',
      },
      {
        year: '1820–1854',
        numericYear: 1840,
        title: 'Warehousing Conversion & Alley Tenements',
        detail:
          'High Second and Third Street land rents displaced wealthier townhomes westward toward Broad Street while alleys absorbed dense immigrant wage labor.',
      },
    ],
    primaryFacts: [
      {
        title: 'Elfreth’s Alley Master Artisans & Widows',
        text: 'Address #112 housed a carver, boat builder, baker, and joiner in succession while colonial widows (#116, #119, #124) boarded mariners and apprentices—demonstrating close spatial mixing of craft and domestic labor.',
        citation: 'Joanne Danifo, “Elfreth’s Alley,” Encyclopedia of Greater Philadelphia',
        url: 'https://philadelphiaencyclopedia.org/essays/elfreths-alley/',
      },
      {
        title: '1729 Portrait of High Street Commerce',
        text: 'Franklin’s Junto member Joseph Breintnall immortalized Market Street’s mercantile life in his 1729 poem “A plain description of one single street in this city.”',
        citation: 'Stephen Nepa, “Market Street,” Encyclopedia of Greater Philadelphia',
        url: 'https://philadelphiaencyclopedia.org/essays/market-street/',
      },
    ],
    citations: [
      {
        label: 'Stephanie Grauman Wolf, “Founding of Pennsylvania,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/pennsylvania-founding/',
      },
      {
        label: 'Stephen Nepa, “Market Street” & “Pollution,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/market-street/',
      },
      {
        label: 'James J. Wyatt, “Printing and Publishing,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/printing-and-publishing/',
      },
    ],
    codexSourceIds: ['penn-holme-1683', 'marx-harvey', 'berger-luckmann'],
  },

  'center-square': {
    id: 'center-square',
    displayName: 'Center Square',
    lenapeOrOriginName: 'Broad & High Streets Civic Commons · Later Penn Square',
    charterBadge: 'Central Square of Holme’s 1682 City Plan',
    overview:
      'Positioned squarely at Broad and Market as the ceremonial heart of Penn and Holme’s five-square plan, Center Square remained semi-rural commons through the 1700s after a 1685 Quaker brick meetinghouse proved too distant from Delaware wharves. After the 1793 Yellow Fever crisis, Benjamin Henry Latrobe erected America’s first steam municipal Water Works here in 1801, inaugurating the city’s long westward shift.',
    sociologicalArc:
      'Illustrates Foucauldian biopolitics: the 1793 epidemic catalyzed municipal water engineering at Centre Square to govern urban health and fire protection before commercial gravity finally caught up to Broad Street around 1854.',
    timeline: [
      {
        year: '1682–1685',
        numericYear: 1685,
        title: 'Holme’s Central Square & First Brick Meeting Foundation',
        detail:
          'Holme reserved Center Square for public buildings; Quakers laid a 60×40-foot brick meetinghouse foundation in 1685, though settlement stayed anchored near Front Street.',
      },
      {
        year: '1799–1801',
        numericYear: 1801,
        title: 'Latrobe’s Centre Square Steam Water Works',
        detail:
          'Prompted by 1793 Yellow Fever and Franklin’s water bequest, Latrobe’s neoclassical pumping station lifted Schuylkill water through bored-log pipes beginning in 1801.',
      },
      {
        year: '1815–1854',
        numericYear: 1829,
        title: 'Public Commons, Watchmen Post & Westward Axis',
        detail:
          'Replaced for pumping by Fairmount in 1815, Penn Square became a verdant civic landmark as rail depots and Broad St. residences pulled Philadelphia’s core inland.',
      },
    ],
    primaryFacts: [
      {
        title: 'Robert Turner’s 1685 Letter to William Penn',
        text: '“We are now laying the foundation of a large plain brick building for a meeting-house in the Centre, sixty feet long by forty feet broad… there being many hearts and hands at work that will do it.”',
        citation: 'John F. Watson, Annals of Philadelphia Vol. 1',
        url: 'https://archive.org/details/annalsofphiladel01wats_0',
      },
      {
        title: 'Centre Square Fire-Alarm Watchmen (1814)',
        text: 'City watchmen earned an extra two dollars annually to sprint west to Centre Square on fire alarms until City Councils stationed dedicated watchmen at the engine-house in 1814.',
        citation: 'Scharf & Westcott, History of Philadelphia Vol. 1 (1884)',
        url: 'https://archive.org/details/historyofphilade01scha',
      },
    ],
    citations: [
      {
        label: 'Lynn Miller, “Fairmount Water Works,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/fairmount-water-works/',
      },
      {
        label: 'Howard Gillette Jr., “City Hall (Philadelphia),” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/city-hall-philadelphia/',
      },
    ],
    codexSourceIds: ['penn-holme-1683', 'foucault-biopolitics', 'yellow-fever-1793'],
  },

  southwark: {
    id: 'southwark',
    displayName: 'Southwark',
    lenapeOrOriginName: 'Lenape Wicaco · New Sweden Blockhouse Settlement (pre-1682)',
    charterBadge: 'District of Southwark · Erected May 1762 (First Outside City Proper)',
    overview:
      'Settled before Penn by New Sweden colonists at Wicaco—where a 1677 fortified blockhouse preceded brick Gloria Dei (Old Swedes’) Church in 1700—Southwark became Philadelphia’s maritime shipyard suburb south of Cedar Street. Erected as Pennsylvania’s first suburban district in May 1762, it hosted the U.S. Navy Yard (1801) and adjoined Mother Bethel A.M.E. Church and a vital Black civic corridor.',
    sociologicalArc:
      'Highlights Du Bois’s mediating mutual-aid institutions (Free African Society 1787, Mother Bethel 1794/1816) alongside Tilly/Memmi status exclusion on the docks and ethnic flashpoints culminating in the July 1844 Southwark Nativist Riots.',
    timeline: [
      {
        year: '1669–1700',
        numericYear: 1700,
        title: 'Wicaco Blockhouse & Gloria Dei (Old Swedes’) Church',
        detail:
          'Swedish Lutherans fortified a church-blockhouse in 1677 and dedicated the enduring brick Gloria Dei Church on July 2, 1700 along the Delaware.',
      },
      {
        year: '1762 / 1794',
        numericYear: 1762,
        title: 'First Suburban District Charter (May 1762 & Apr. 18, 1794)',
        detail:
          'Because Southwark lay south of Cedar St. outside Quaker-pacifist city limits, non-Quakers built the 1747–48 river battery there; the Assembly created Southwark District in 1762 and expanded commissioner rule in 1794.',
      },
      {
        year: '1801–1837',
        numericYear: 1801,
        title: 'Philadelphia Navy Yard & Mother Bethel Corridor',
        detail:
          'The Navy Yard launched the 74-gun Franklin (1815) and 136-gun Pennsylvania (1837), while nearby 6th & Lombard anchored Mother Bethel A.M.E. and free Black maritime carters.',
      },
      {
        year: 'July 1844',
        numericYear: 1844,
        title: 'July Nativist Riots Outside St. Philip Neri',
        detail:
          'Following Kensington’s May riots, nativist crowds besieged St. Philip Neri Catholic Church in Southwark, forcing state militia artillery into the streets and spurring Consolidation.',
      },
    ],
    primaryFacts: [
      {
        title: '1762 Provincial Assembly District Bounds',
        text: 'The May 1762 statute defined Southwark from Cedar Street along Passyunk and Moyamensing Roads to Greenwich Road and the Delaware, authorizing annual ward elections of surveyors and assessors.',
        citation: 'Scharf & Westcott, History of Philadelphia Vol. 1 (1884)',
        url: 'https://archive.org/details/historyofphilade01scha',
      },
      {
        title: '1787 Free African Society Preamble',
        text: '“We, the free Africans and their descendants, of the City of Philadelphia…”—Allen and Jones’s mutual-aid charter modeled democratic constitutional self-governance in Southwark and Seventh Ward neighborhoods.',
        citation: 'Ricardo Howell, “Mother Bethel AME Church,” Encyclopedia of Greater Philadelphia',
        url: 'https://philadelphiaencyclopedia.org/essays/mother-bethel-ame-church-congregation-and-community-2/',
      },
    ],
    citations: [
      {
        label: 'Mary Rizzo, “South Philadelphia,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/south-philadelphia-essay/',
      },
      {
        label: 'Jeffery M. Dorwart, “Shipbuilding and Shipyards” & Jim Saksa, “Navy Yard,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/philadelphia-navy-yard/',
      },
      {
        label: 'Zachary M. Schrag, “Nativist Riots of 1844,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/nativist-riots-of-1844/',
      },
    ],
    codexSourceIds: ['dubois-philly-negro', 'yellow-fever-1793', 'nativist-1844-consolidation-1854'],
  },

  moyamensing: {
    id: 'moyamensing',
    displayName: 'Moyamensing',
    lenapeOrOriginName: 'Lenape Place-Name Moyamensing · Inland Southern Township',
    charterBadge: 'District of Moyamensing · Chartered March 24, 1812',
    overview:
      'Lying south of Cedar Street west of Southwark, Moyamensing evolved from Swedish farms into an incorporated district in March 1812 packed with modest rowhouses, unpaved alleys, and Moyamensing County Prison (1835). By 1830–1850, its affordable back streets housed large Irish Catholic immigrant laboring families alongside a 24% free African American population.',
    sociologicalArc:
      'Demonstrates Burgess’s katabolic social metabolism and Durkheimian anomie when crowded tenement growth outstrips municipal infrastructure, policing fragmentation pits rival volunteer fire companies against each other, and elites isolate carceral institutions outside city proper.',
    timeline: [
      {
        year: '1682–1812',
        numericYear: 1812,
        title: 'From Rural Township to Incorporated District (Mar. 24, 1812)',
        detail:
          'Long an agricultural township bordering Passyunk, Moyamensing received a five-ward District commission charter from the Legislature on March 24, 1812.',
      },
      {
        year: '1830–1835',
        numericYear: 1835,
        title: 'Mixed Black & Irish Commons + Moyamensing Prison (1835)',
        detail:
          'Black Philadelphians formed 24% of Moyamensing’s 1830 population; in 1835 Philadelphia County opened its solitary-confinement County Prison at 10th & East Passyunk Ave.',
      },
      {
        year: '1838–1854',
        numericYear: 1849,
        title: 'Volunteer Fire-Company Turf Wars & Consolidation Drive',
        detail:
          'Jurisdictional borders hindered constables while street gangs and rival fire companies battled across South St. and Passyunk, hastening the 1854 Consolidation Act.',
      },
    ],
    primaryFacts: [
      {
        title: 'Day-Long Moyamensing Street Battle',
        text: 'Scharf & Westcott Vol. 1 records Sunday battles “fought with bricks, stones, and fire-arms in the public streets, ranging from Eighth to Eleventh, and from Christian,” with decoy alarms used to ambush rival volunteer hose companies.',
        citation: 'Scharf & Westcott, History of Philadelphia Vol. 1 (1884)',
        url: 'https://archive.org/details/historyofphilade01scha',
      },
      {
        title: 'Antebellum Press Stigmatization',
        text: 'Outsider commentators like the New York Tribune cast Southwark and Moyamensing as ungovernable margins, illustrating Berger/Tilly spatial stigma prior to Consolidation.',
        citation: 'Mary Rizzo, “South Philadelphia,” Encyclopedia of Greater Philadelphia',
        url: 'https://philadelphiaencyclopedia.org/essays/south-philadelphia-essay/',
      },
    ],
    citations: [
      {
        label: 'Mary Rizzo, “South Philadelphia,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/south-philadelphia-essay/',
      },
      {
        label: 'Annie Anderson, “Prisons and Jails,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/prisons-and-jails/',
      },
      {
        label: 'Paul A. Jargowsky, “Poverty,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/poverty/',
      },
    ],
    codexSourceIds: ['burgess-city', 'durkheim-division', 'nativist-1844-consolidation-1854'],
  },

  'northern-liberties': {
    id: 'northern-liberties',
    displayName: 'Northern Liberties',
    lenapeOrOriginName: 'Penn’s 1681–1682 “Liberty Lands” · Pegg’s Run / Cohocksink (“pine lands”)',
    charterBadge: 'District of Northern Liberties · Incorporated March 28, 1803',
    overview:
      'Born as the bonus suburban “liberty lands” Penn granted First Purchasers north of Vine Street, Northern Liberties avoided Old City’s guild and nuisance ordinances. Incorporated in March 1803 along Pegg’s Run and the Delaware, its breweries, tanneries, saw works, and Globe textile mills propelled it into the 11th largest urban settlement in the United States by 1850.',
    sociologicalArc:
      'A classic Alonso edge-of-core manufacturing zone where lower land rent and weaker municipal regulation drew noxious but vital trades, fostering dense German-English artisan solidarity alongside fierce Whig-city vs. working-class-suburb politics.',
    timeline: [
      {
        year: '1681–1682',
        numericYear: 1682,
        title: 'Penn’s Bonus “Liberty Lands” Concession',
        detail:
          'Under Penn’s July 1681 Conditions, rural land buyers received 10 extra acres per 500 purchased north of Vine Street for orchards, tan-yards, and country workshops.',
      },
      {
        year: 'Mar 28, 1803',
        numericYear: 1803,
        title: 'Incorporation & Delaware / Pegg’s Run Industrial Surge',
        detail:
          'Incorporated March 28, 1803; tanneries, breweries, iron foundries, and cotton mills crowded around Germantown Road and Cohocksink Creek.',
      },
      {
        year: '1830–1850',
        numericYear: 1850,
        title: 'Globe Mills, Gasworks (1838) & 11th Largest U.S. City',
        detail:
          'Boasting 3,200-spindle Globe Mills, the Northern Liberties Gas Co. (1838), and Henry Disston’s saw works, the district ranked 11th nationally in the 1850 Census before joining Philadelphia in 1854.',
      },
    ],
    primaryFacts: [
      {
        title: 'Saturday-Night Border Brawls at Pegg’s Run',
        text: 'Watson recorded “almost every Saturday night” saw “rough and tumble fighting, between the ship-carpenters from Kensington, and the butchers from Spring Garden—the public authority not even attempting to hinder them, as it was deemed an affair out of town.”',
        citation: 'John F. Watson, Annals of Philadelphia Vol. 1',
        url: 'https://archive.org/details/annalsofphiladel01wats_0',
      },
      {
        title: 'Globe Mills Mechanical Scale (1830s)',
        text: 'Scharf & Westcott Vol. 3 tallied 3,200 spindles and ~300 hands spinning 5,400 lbs of cotton weekly into ginghams and sheetings in Northern Liberties.',
        citation: 'Scharf & Westcott, History of Philadelphia Vol. 3 (1884)',
        url: 'https://archive.org/details/historyofphilade03scha',
      },
    ],
    citations: [
      {
        label: 'David Amott, “North Philadelphia,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/north-philadelphia-essay/',
      },
      {
        label: 'Matthew A. Zimmerman, “First Purchasers of Pennsylvania,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/first-purchasers-of-pennsylvania/',
      },
      {
        label: 'Andrew Heath, “Consolidation Act of 1854,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/consolidation-act-of-1854/',
      },
    ],
    codexSourceIds: ['alonso-forrester-tiebout', 'weber-city', 'nativist-1844-consolidation-1854'],
  },

  kensington: {
    id: 'kensington',
    displayName: 'Kensington (Shackamaxon)',
    lenapeOrOriginName: 'Lenape Schachameksink (“place of eels”) · Treaty Elm Council Ground',
    charterBadge: 'Kensington District · Incorporated March 6, 1820',
    overview:
      'Long a Lenape fishing and diplomatic council ground—remembered for William Penn’s 1682–1683 Great Treaty with Tamanend—Kensington was platted in the 1730s by Anthony Palmer for shipwrights migrating up the Delaware. Incorporated in March 1820, its shipyards (including Cramp’s, 1830) and Irish/English handloom weavers tripled population to 22,000 by 1840 before the tragic May 1844 Nativist Riots.',
    sociologicalArc:
      'Reveals both Indigenous covenant stewardship (and post-1737 displacement) and classic Durkheimian/Schelling rupture: rapid textile immigration collided with displaced handloom craftsmen and fragmented ward policing in May 1844.',
    timeline: [
      {
        year: 'Pre-1683',
        numericYear: 1683,
        title: 'Lenape Shackamaxon & Penn’s Treaty Elm',
        detail:
          'Swedish deeds dated to 1664 alongside Lenape Shackamaxon; Penn negotiated a June 1683 deed/treaty with Tamanend celebrated later with the Penn Society obelisk (1827).',
      },
      {
        year: '1730s',
        numericYear: 1735,
        title: 'Anthony Palmer’s Shipbuilding Village',
        detail:
          'Provincial councillor Anthony Palmer laid out Kensington lots from Fairman’s estate in the 1730s, selling affordable plots to Delaware River shipwrights.',
      },
      {
        year: '1820–1840',
        numericYear: 1820,
        title: 'District Incorporation (Mar. 6, 1820) & Handloom Boom',
        detail:
          'Chartered as Kensington District in 1820; Cramp Shipyards (1830) and English/Irish handloom & cotton weavers pushed Kensington into America’s 12th largest urban settlement by 1850.',
      },
      {
        year: 'May 1844',
        numericYear: 1844,
        title: 'Kensington Bible & Nativist Riots (May 3–8, 1844)',
        detail:
          'School-Bible disputes flared into gunfire on May 6 and the burning of Irish Catholic homes, St. Michael’s Church, and a seminary on May 8 when County Sheriff forces failed to contain ward violence.',
      },
    ],
    primaryFacts: [
      {
        title: 'Handloom Weavers vs. Power Looms (1830s)',
        text: 'Kensington’s proud independent handloom weavers fiercely resisted factory mechanization—in the 1830s a group even attempted to burn a Manayunk mill over labor-saving machinery.',
        citation: 'Jack McCarthy, “Textile Manufacturing and Textile Workers,” EGP',
        url: 'https://philadelphiaencyclopedia.org/essays/textile-manufacturing-and-textile-workers/',
      },
      {
        title: 'Voltaire on the Treaty of Shackamaxon',
        text: 'Voltaire hailed the Shackamaxon covenant as “the only treaty between those people [the Indians] and the Christians that was not ratified by an oath, and was never infring’d.”',
        citation: 'Andrew Newman, “Treaty of Shackamaxon,” EGP',
        url: 'https://philadelphiaencyclopedia.org/essays/treaty-of-shackamaxon-2/',
      },
    ],
    citations: [
      {
        label: 'Andrew Newman, “Treaty of Shackamaxon,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/treaty-of-shackamaxon-2/',
      },
      {
        label: 'Zachary M. Schrag, “Nativist Riots of 1844,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/nativist-riots-of-1844/',
      },
      {
        label: 'Charlene Mires & Jacob Downs, “Industrial Neighborhoods,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/industrial-neighborhoods/',
      },
    ],
    codexSourceIds: ['walking-purchase-lenape', 'nativist-1844-consolidation-1854', 'schelling-segregation'],
  },

  'spring-garden': {
    id: 'spring-garden',
    displayName: 'Spring Garden',
    lenapeOrOriginName: 'Penn Township · Fairmount Heights & Vine Street Corridor',
    charterBadge: 'District of Spring Garden · Incorporated March 22, 1813',
    overview:
      'Crossing former Revolutionary fortifications and 1793 Bush Hill hospital lands, Spring Garden incorporated on March 22, 1813 and quickly became America’s nineteenth-century engineering showpiece. Anchored by Frederick Graff’s water-powered Fairmount Water Works (1811–1822), John Haviland’s radial Eastern State Penitentiary (1829), and Matthias Baldwin’s locomotive works (1832), it ranked 9th largest in the U.S. by 1850.',
    sociologicalArc:
      'Captures the tension between grand municipal biopolitics (clean Schuylkill water, penitentiary reform) and jurisdictional fragmentation: Spring Garden’s 50% water-rate surcharge triggered a decades-long legal revolt against the old city core.',
    timeline: [
      {
        year: '1811–1822',
        numericYear: 1813,
        title: 'Fairmount Dam & District Incorporation (Mar. 22, 1813)',
        detail:
          'Incorporated in 1813; Frederick Graff replaced costly wood-fired steam pumps with a 2,008-ft Schuylkill spillway dam in 1819–1822, pumping 5.3 million gallons/day by 1844.',
      },
      {
        year: '1821–1829',
        numericYear: 1829,
        title: 'Eastern State Penitentiary Opens on Fairmount Hill',
        detail:
          'Appropriated in 1821 and designed by John Haviland, the radial stone prison opened in 1829 as the global model of solitary reformative labor.',
      },
      {
        year: '1831–1850',
        numericYear: 1832,
        title: 'Baldwin & Norris Locomotive Capital (9th U.S. Settlement)',
        detail:
          'Matthias Baldwin (1831–32) and Richard Norris (1834) filled Pennsylvania Ave. with world-exporting locomotive shops, vaulting Spring Garden to 9th nationally by 1850.',
      },
    ],
    primaryFacts: [
      {
        title: 'Spring Garden’s Water-Rent Revolt (1826–1840s)',
        text: 'Forced to pay a 50% surcharge above City Proper rates for Fairmount water under an 1826 contract, Spring Garden commissioners won a landmark PA Supreme Court victory permitting northern districts to erect independent waterworks.',
        citation: 'Scharf & Westcott, History of Philadelphia Vol. 1 (1884)',
        url: 'https://archive.org/details/historyofphilade01scha',
      },
      {
        title: 'Fairmount Fuel Arithmetic (1819)',
        text: 'Graff calculated that Fairmount’s two original steam engines cost nearly $31,000/year and consumed 3,650 cords of wood—driving the epochal shift to clean Schuylkill waterwheels.',
        citation: 'Lynn Miller, “Fairmount Water Works,” EGP',
        url: 'https://philadelphiaencyclopedia.org/essays/fairmount-water-works/',
      },
    ],
    citations: [
      {
        label: 'Lynn Miller, “Fairmount Water Works,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/fairmount-water-works/',
      },
      {
        label: 'Jennifer Lawrence Janofsky, “Eastern State Penitentiary,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/eastern-state-penitentiary/',
      },
      {
        label: 'John Hepp, “Locomotive Manufacturing,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/locomotive-manufacturing/',
      },
    ],
    codexSourceIds: ['foucault-biopolitics', 'alonso-forrester-tiebout', 'weber-city'],
  },

  germantown: {
    id: 'germantown',
    displayName: 'Germantown',
    lenapeOrOriginName: 'German Township (1683) · Krefeld Linen & Pietist Ridge',
    charterBadge: 'First German Settlement in N. America · 1689 Borough / Rechartered 1844',
    overview:
      'Founded in 1683 by Francis Daniel Pastorius and thirteen Quaker and Mennonite families from Krefeld on 5,700 acres northwest of Philadelphia, Germantown issued North America’s first public antislavery protest in 1688 and grew famed for fine linen and hosiery weaving. Site of the 1777 Revolutionary Battle and Washington’s 1793 Yellow Fever refuge, it became Philadelphia’s first railroad suburb in 1832.',
    sociologicalArc:
      'Models Berger’s tight-knit plausibility structures anchored in confessional houses (Mennonite & Quaker meetings) that nourished moral witness against slavery, while elevation and rail turnpikes later turned the ridge into an affluent healthy retreat.',
    timeline: [
      {
        year: '1683–1689',
        numericYear: 1683,
        title: 'Pastorius, 13 Krefeld Families & 1688 Abolition Protest',
        detail:
          'Settled Oct. 1683; four Germantown Quakers issued North America’s first formal protest against “the traffick of men-Body” in 1688, followed by Penn’s Aug. 12, 1689 borough charter.',
      },
      {
        year: '1691–1775',
        numericYear: 1691,
        title: 'Renowned Linen Craft & Anthony Benezet’s Abolitionism',
        detail:
          'William Penn praised Germantown’s “very good German linen” in 1691; educator Anthony Benezet organized America’s first abolitionist society in 1775.',
      },
      {
        year: '1777 / 1793',
        numericYear: 1793,
        title: 'Battle of Germantown (1777) & 1793 Epidemic Capital',
        detail:
          'Fought around Cliveden in Oct. 1777; at 336 ft altitude, Germantown sheltered President Washington and merchants fleeing 1793 Yellow Fever.',
      },
      {
        year: '1832–1854',
        numericYear: 1832,
        title: 'First Railroad Suburb (1832) & Recharter (1844)',
        detail:
          'The Philadelphia, Germantown, & Norristown Railroad connected in 1832; Germantown re-incorporated as a borough in 1844 prior to the 1854 Consolidation.',
      },
    ],
    primaryFacts: [
      {
        title: '1689 Pastorius Borough Court',
        text: 'Penn’s 1689 charter appointed scholar Francis Daniel Pastorius first bailiff alongside Dirk and Herman op den Graeff and Jacob Telner to convene a monthly German township court.',
        citation: 'John F. Watson, Annals of Philadelphia Vol. 2 (1850), p. 18',
        url: 'https://archive.org/details/annalsofphiladel02wats',
      },
      {
        title: 'Penn’s 1691 Textile Praise',
        text: 'Within eight years of Krefeld weavers raising their looms along Germantown Avenue, William Penn singled out “very good German linen” among the young colony’s proudest manufactures.',
        citation: 'David W. Young, “Historic Germantown” & Jack McCarthy, “Textile Manufacturing,” EGP',
        url: 'https://philadelphiaencyclopedia.org/essays/historic-germantown-new-knowledge-in-a-very-old-neighborhood-2/',
      },
    ],
    citations: [
      {
        label: 'David W. Young, “Historic Germantown,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/historic-germantown-new-knowledge-in-a-very-old-neighborhood-2/',
      },
      {
        label: 'Abigail Perkiss, “Northwest Philadelphia” & Simon Finger, “Yellow Fever,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/northwest-philadelphia-essay/',
      },
    ],
    codexSourceIds: ['berger-luckmann', 'memmi-racism', 'yellow-fever-1793'],
  },

  manayunk: {
    id: 'manayunk',
    displayName: 'Manayunk',
    lenapeOrOriginName: 'Lenape Meneiunk (“where we go to drink”) · Flat Rock Hamlet',
    charterBadge: 'Borough of Manayunk · Incorporated 1840',
    overview:
      'Known in Roxborough Township as the tiny sixty-person toll crossing of Flat Rock until the Schuylkill Navigation Company completed Flat Rock Dam and its two-mile canal lock in 1819, Manayunk exploded overnight into the “Manchester of America.” Fueled by canal waterpower and anthracite coal barges from 1824 onward, textile and paper mills lined the steep gorge while owners lived atop Roxborough’s ridge.',
    sociologicalArc:
      'Pure industrial Marxian–Alonso geography: canal locks turned a rural gorge into high-intensity wage labor (12–14 hour mill shifts), etched steep vertical segregation between smoky canal rowhouses and ridge-top villas, and strained river sanitation.',
    timeline: [
      {
        year: 'Pre-1819',
        numericYear: 1817,
        title: 'Lenape River Crossing & Flat Rock Bridge',
        detail:
          'Named from the Lenape word for the Schuylkill (“our place of drinking”), the riverside hamlet held roughly sixty people and a toll bridge before 1819.',
      },
      {
        year: '1819–1828',
        numericYear: 1824,
        title: 'Schuylkill Navigation Canal & 10 Textile Mills',
        detail:
          'Flat Rock Dam (1819), Philadelphia–Reading canal opening (1824), and coal trade (1828) sparked Joseph Ripka and ten textile mills along the canal drop.',
      },
      {
        year: '1840–1854',
        numericYear: 1840,
        title: 'Borough of Manayunk (1840) & Mill-Worker Suburb',
        detail:
          'Rail connection (1830s) and rapid Irish, English, Scottish, and German mill labor led to Manayunk’s 1840 borough incorporation before joining Philadelphia in 1854.',
      },
    ],
    primaryFacts: [
      {
        title: 'Stephen Girard’s 1823 Canal Mortgage',
        text: 'When the private Schuylkill Navigation Company ran low on capital in 1823, financier Stephen Girard advanced a $230,850 mortgage, backing the inaugural 1824 canal barges that unlocked Manayunk’s boom.',
        citation: 'Brenna O’Rourke Holland, “Schuylkill Navigation Company,” EGP',
        url: 'https://philadelphiaencyclopedia.org/essays/schuylkill-navigation-company/',
      },
      {
        title: 'Mill Pollution & Steep Class Division',
        text: 'By 1859 local editors protested crowded canal worker tenements, and the 1866 engineer’s report warned: “Below Manayunk, the river assumes a dark, dirty, milky appearance… covered with soiled waste and shreds from shoddy mills.”',
        citation: 'Howard Gillette Jr., “Schuylkill River” & “Industrial Neighborhoods,” EGP',
        url: 'https://philadelphiaencyclopedia.org/essays/schuylkill-river/',
      },
    ],
    citations: [
      {
        label: 'Abigail Perkiss, “Northwest Philadelphia,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/northwest-philadelphia-essay/',
      },
      {
        label: 'Brenna O’Rourke Holland, “Schuylkill Navigation Company,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/schuylkill-navigation-company/',
      },
    ],
    codexSourceIds: ['marx-harvey', 'alonso-forrester-tiebout'],
  },

  'west-philly': {
    id: 'west-philly',
    displayName: 'West Philadelphia (Blockley)',
    lenapeOrOriginName: 'Blockley Township · Western Liberties & Schuylkill West Bank',
    charterBadge: 'Borough of West Philadelphia · Chartered February 17, 1844',
    overview:
      'Crossed by rope ferries (Middle Ferry 1685, Gray’s Ferry 1744) and long dominated by country estates (The Woodlands, Bartram’s Garden) and Blockley farms, the Schuylkill’s west bank was opened to urban expansion by the 1805 Permanent Bridge at Market Street. Subdivision villages (Hamiltonville 1804, Mantua 1809, Powelton) mixed with the 1835 Blockley Almshouse and Abraham Brower’s 1831 horse omnibus commute.',
    sociologicalArc:
      'Illustrates transit-driven bid-rent expansion alongside institutional exile: before late-1850s streetcars doubled its population, the city placed stockyards and the massive Blockley Almshouse across the Schuylkill as a spatial boundary separating wealth from indigent poverty.',
    timeline: [
      {
        year: '1685–1795',
        numericYear: 1685,
        title: 'Schuylkill Rope Ferries, Estates & Lancaster Turnpike',
        detail:
          'Philip England’s 1685 ferry, Gray’s Ferry (1744), and the 1795 Lancaster Turnpike tied western estates like The Woodlands to Philadelphia.',
      },
      {
        year: '1804–1809',
        numericYear: 1805,
        title: 'Permanent Bridge (1805) & Planned Villages',
        detail:
          'Opened in 1805 at Market Street, the Permanent Bridge sparked William Hamilton’s Hamiltonville (1804), Richard Peters’s Mantua (1809), and Schuylkill-bank yards.',
      },
      {
        year: '1831–1844',
        numericYear: 1844,
        title: 'Omnibus Commuting (1831), Blockley Almshouse (1835) & Borough Charter (1844)',
        detail:
          'Horse omnibuses connected daily commuters in 1831; the sprawling Blockley Almshouse opened in 1835; and the Legislature incorporated the Borough of West Philadelphia on Feb. 17, 1844.',
      },
    ],
    primaryFacts: [
      {
        title: '1844 Legislative Charter Rescue',
        text: 'After the PA Supreme Court voided West Philadelphia’s 1840 county incorporation, the Legislature enacted the February 17, 1844 Borough Charter uniting Hamiltonville, Mantua, and Powelton.',
        citation: 'Scharf & Westcott, History of Philadelphia Vol. 1 (1884)',
        url: 'https://archive.org/details/historyofphilade01scha',
      },
      {
        title: '1850 Walking-City Commute Baseline',
        text: 'Before horse-drawn streetcars turned West Philadelphia into an 1850s–60s commuter boomtown, the average Philadelphian in 1850 still lived within six-tenths of a mile of work.',
        citation: 'Jake Blumgart, “West Philadelphia” & Dylan Gottlieb, “Streetcar Suburbs,” EGP',
        url: 'https://philadelphiaencyclopedia.org/essays/west-philadelphia-essay/',
      },
    ],
    citations: [
      {
        label: 'Jake Blumgart, “West Philadelphia,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/west-philadelphia-essay/',
      },
      {
        label: 'Mara Kaktins, “Almshouses (Poorhouses)” & Andrew Slemmon, “Bridges,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/bridges/',
      },
    ],
    codexSourceIds: ['simmel-metropolis', 'alonso-forrester-tiebout'],
  },

  passyunk: {
    id: 'passyunk',
    displayName: 'Passyunk (The Neck)',
    lenapeOrOriginName: 'Lenape Passaiung (“in the valley” / level place) · The Neck Peninsula',
    charterBadge: 'Passyunk Township · Unincorporated Rural Meadowland Until 1854 Consolidation',
    overview:
      'Known as “The Neck” where the Delaware and “hidden” Schuylkill Rivers met around League Island, Passyunk hosted Dutch Fort Beversreede (1633) and Swedish Fort Korsholm before Dutch and Swedish farmers drained its tidal marshes with sluices and dikes. Throughout 1682–1854 it remained lush market-garden truck farms feeding High Street stalls, bordered at its northwest edge by the U.S. Schuylkill Arsenal (1794/1806).',
    sociologicalArc:
      'Contrasts agrarian-ecological mutualism (shared ditch and dike upkeep) with urban extraction at its edge: thousands of women seamstresses sewing uniforms for the Schuylkill Arsenal organized one of Philadelphia’s earliest labor protests in 1835.',
    timeline: [
      {
        year: '1628–1682',
        numericYear: 1633,
        title: 'Lenape Passaiung, Dutch Fort Beversreede & Swedish Dikes',
        detail:
          'Arendt Corrsen mapped the confluence in 1628 and built Fort Beversreede (1633); Swedish settlers erected Fort Korsholm and diked the alluvial meadows.',
      },
      {
        year: '1742–1806',
        numericYear: 1794,
        title: 'Penrose’s Ferry & Schuylkill Uniform Arsenal',
        detail:
          'Penrose’s Ferry (1742) crossed to Province Island quarantine grounds, while Congress authorized the Schuylkill Arsenal (1794; built 1802–06), which outfitted Lewis & Clark in 1803.',
      },
      {
        year: '1835–1854',
        numericYear: 1854,
        title: 'Female Improvement Society (1835) & 1854 Consolidation',
        detail:
          'Low piece-rates at the Schuylkill Arsenal sparked the 1835 seamstresses’ Female Improvement Society; Passyunk’s rural truck farms entered consolidated Philadelphia in 1854 (ahead of League Island’s 1862–68 Navy Yard offer).',
      },
    ],
    primaryFacts: [
      {
        title: 'Schuylkill Arsenal Seamstresses (1833–1835)',
        text: 'Philadelphia economist Mathew Carey exposed the starvation piece-rates paid to Schuylkill Arsenal contract seamstresses in 1833, helping ignite the 1835 Female Improvement Society labor mobilization.',
        citation: 'Jean-Pierre Beugoms, “Arsenals,” Encyclopedia of Greater Philadelphia',
        url: 'https://philadelphiaencyclopedia.org/essays/arsenals/',
      },
      {
        title: '1793 Citizen Genet & Bastille Day Toast',
        text: 'Scharf & Westcott Vol. 1 notes Passyunk farmers and militia officers gathering along the Neck and Weed’s Ferry in 1793 to toast the French Republic during Citizen Genet’s visit.',
        citation: 'Scharf & Westcott, History of Philadelphia Vol. 1 (1884)',
        url: 'https://archive.org/details/historyofphilade01scha',
      },
    ],
    citations: [
      {
        label: 'Mary Rizzo, “South Philadelphia” & Anne E. Krulikowski, “Southwest Philadelphia,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/southwest-philadelphia-essay/',
      },
      {
        label: 'Jean-Pierre Beugoms, “Arsenals,” EGP',
        provenance: '[Encyclopedia-of-Greater-Philadelphia]',
        url: 'https://philadelphiaencyclopedia.org/essays/arsenals/',
      },
    ],
    codexSourceIds: ['marx-harvey', 'tilly-inequality'],
  },
};

export function getDistrictHistory(id: DistrictId): DistrictHistoryProfile {
  return DISTRICT_HISTORIES[id];
}
