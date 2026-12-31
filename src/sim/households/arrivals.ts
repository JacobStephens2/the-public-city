import type { DistrictId, SocialClass } from '../types';
import type { Naming } from './names';
import type { Memory } from './types';

/**
 * The kinds of family that came to Philadelphia, and when. The movements of people are real
 * (docs/research/philadelphia-12-districts-history.md and the Encyclopedia of Greater Philadelphia's
 * essays on migration). Every family, name and sentence here is FICTION.
 */
export interface Arrival {
  id: string;
  /** Reads after the surname: 'Linen weavers from Krefeld, on the Rhine'. */
  from: string;
  years: [number, number];
  districts: DistrictId[];
  surnames: string[];
  naming: Naming;
  standing: SocialClass;
  /** Came from outside the country, so a law barring newcomers stops them. */
  abroad: boolean;
  /** Outside the faith the city's laws were written around. */
  minorityFaith?: boolean;
  /** Shut out by color or origin in the city's own law and custom. */
  barred?: boolean;
  bound?: 'enslaved' | 'indentured';
  owns?: boolean;
  weight?: number;
  /** What the first of them did for a living, if it is not left to chance. */
  trade?: string;
  /** How they felt about arriving. Hopeful unless said. */
  feeling?: Memory['feeling'];
  /** What the first of them says about arriving. */
  first: string[];
}

const NORTH: DistrictId[] = ['kensington', 'northern-liberties', 'spring-garden', 'frankford', 'germantown', 'manayunk'];
const SOUTH: DistrictId[] = ['southwark', 'moyamensing', 'passyunk'];

/** The twelve who are here when the game begins in 1682. */
export const FOUNDERS: Record<DistrictId, Arrival & { arrived: number }> = {
  'old-city': {
    id: 'bristol-merchants', trade: 'cloth merchant', feeling: 'worn', arrived: 1682, years: [1682, 1682], districts: ['old-city'],
    from: 'Quaker cloth merchants from Bristol, England', surnames: ['Thornbury'], naming: 'quaker',
    standing: 'proprietor-merchant', abroad: true, owns: true,
    first: ['We slept the first winter in a cave dug in the river bank, with eleven bolts of good Bristol cloth stacked dry at the back. The cloth had the better place.'],
  },
  'center-square': {
    id: 'barbados-captives', trade: 'cook in a big house', feeling: 'grieving', arrived: 1682, years: [1682, 1682], districts: ['center-square'],
    from: 'Carried from the Gold Coast to Barbados, then sold north to a Philadelphia merchant', surnames: ['Cuffee'], naming: 'enslaved',
    standing: 'precarious-poor', abroad: true, bound: 'enslaved', barred: true,
    first: ['They wrote us in the ship\'s book between the sugar and the rum. My mother gave me another name, and I have told it to my children and to nobody else.'],
  },
  southwark: {
    id: 'wicaco-swedes', trade: 'farmer', feeling: 'glad', arrived: 1648, years: [1648, 1648], districts: ['southwark'],
    from: 'Swedish farmers and boatmen, at Wicaco since before there was a Pennsylvania', surnames: ['Larsson'], naming: 'swedish',
    standing: 'artisan-yeoman', abroad: true, minorityFaith: true, owns: true,
    first: ['I was born in this house when the river was Swedish. Then it was Dutch, then English. The river did not seem to notice, and we went on salting shad.'],
  },
  moyamensing: {
    id: 'cork-servants', trade: 'farm hand', feeling: 'worn', arrived: 1682, years: [1682, 1682], districts: ['moyamensing'],
    from: 'Bound servants from County Cork, owing four years for the crossing', surnames: ['Devane'], naming: 'irish',
    standing: 'precarious-poor', abroad: true, minorityFaith: true, bound: 'indentured',
    first: ['I put my mark on a paper in Cork and it said four years. I count them on the door post with a nail. The master thinks it is the weather I am counting.'],
  },
  'northern-liberties': {
    id: 'cheshire-tanners', trade: 'tanner', feeling: 'glad', arrived: 1682, years: [1682, 1682], districts: ['northern-liberties'],
    from: 'Tanners from Cheshire, England', surnames: ['Garside'], naming: 'quaker',
    standing: 'artisan-yeoman', abroad: true, owns: true,
    first: ['We dug the tan pits before we dug the cellar. My wife said if I put one more thing before a roof she would sleep in the hides, and that week she did.'],
  },
  kensington: {
    id: 'shackamaxon-lenape', trade: 'shad fisher', feeling: 'worn', arrived: 1600, years: [1600, 1600], districts: ['kensington'],
    from: 'Lenape, at Shackamaxon longer than anyone has counted', surnames: ['Bird'], naming: 'lenape',
    standing: 'artisan-yeoman', abroad: false, minorityFaith: true, barred: true, owns: true,
    first: ['The clerk asked what my mother\'s name meant, and I told him, and he wrote down Bird. He was pleased. He thought he had given us something.'],
  },
  'spring-garden': {
    id: 'london-bricklayers', trade: 'bricklayer', feeling: 'hopeful', arrived: 1682, years: [1682, 1682], districts: ['spring-garden'],
    from: 'Bricklayers from Southwark, across the Thames from London', surnames: ['Pettibone'], naming: 'english',
    standing: 'artisan-yeoman', abroad: true, owns: true,
    first: ['I laid brick in London for sixteen years after the Fire and never one course for myself. Here I marked out a room with four pegs and stood inside it till dark.'],
  },
  germantown: {
    id: 'krefeld-weavers', trade: 'weaver', feeling: 'proud', arrived: 1683, years: [1683, 1683], districts: ['germantown'],
    from: 'Linen weavers from Krefeld, on the Rhine', surnames: ['Haverkamp'], naming: 'german',
    standing: 'artisan-yeoman', abroad: true, minorityFaith: true, owns: true,
    first: ['We carried the loom from the landing in pieces, six miles through trees. The children had the shuttle. They had been told it was gold, and they did not drop it once.'],
  },
  frankford: {
    id: 'tacony-farmers', trade: 'farmer', feeling: 'proud', arrived: 1682, years: [1682, 1682], districts: ['frankford'],
    from: 'Quaker farmers from Yorkshire, on Tacony Creek', surnames: ['Ashcombe'], naming: 'quaker',
    standing: 'artisan-yeoman', abroad: true, owns: true,
    first: ['In Yorkshire they took our cow for not paying the priest\'s tithe. The first thing we bought here was a cow. My father led it past everybody\'s door.'],
  },
  manayunk: {
    id: 'merioneth-welsh', trade: 'farmer', feeling: 'hopeful', arrived: 1682, years: [1682, 1682], districts: ['manayunk'],
    from: 'Welsh hill farmers from Merioneth', surnames: ['Gethin'], naming: 'welsh',
    standing: 'artisan-yeoman', abroad: true, minorityFaith: true, owns: true,
    first: ['The hills above the Schuylkill are the wrong way round, but they are hills. My mother said the word for them in Welsh, and after that we could live here.'],
  },
  'west-philly': {
    id: 'blockley-farmers', trade: 'farmer', feeling: 'hopeful', arrived: 1682, years: [1682, 1682], districts: ['west-philly'],
    from: 'English farmers, west of the Schuylkill ferry', surnames: ['Hollin'], naming: 'english',
    standing: 'artisan-yeoman', abroad: true, owns: true,
    first: ['The ferryman asked if we were sure, since there was nothing over there. My husband said that was why we were going.'],
  },
  passyunk: {
    id: 'neck-dutch', trade: 'farmer', feeling: 'proud', arrived: 1661, years: [1661, 1661], districts: ['passyunk'],
    from: 'Dutch farmers who banked and drained the marsh at Passyunk', surnames: ['Van Dorn'], naming: 'dutch',
    standing: 'artisan-yeoman', abroad: true, minorityFaith: true, owns: true,
    first: ['My father took this field away from the river with a spade. Every spring the river asks for it back, and we go out with spades and tell it no.'],
  },
};

const a = (
  id: string, from: string, years: [number, number], districts: DistrictId[], surnames: string, naming: Naming,
  standing: SocialClass, flags: Partial<Arrival>, first: string[],
): Arrival => ({ id, from, years, districts, surnames: surnames.split(','), naming, standing, abroad: true, ...flags, first });

const ART = 'artisan-yeoman' as const;
const HAND = 'wage-laborer' as const;
const POOR = 'precarious-poor' as const;
const RICH = 'proprietor-merchant' as const;

/** Everyone who came after. */
export const ARRIVALS: readonly Arrival[] = [
  a('palatine', 'Farmers from the Palatinate, on the upper Rhine', [1709, 1775], ['germantown', 'northern-liberties', 'frankford', 'manayunk', 'kensington'], 'Schaublin,Hoffner,Ziegenfuss,Lauterbach,Dietz', 'german', ART, { trade: 'farmer', feeling: 'worn', minorityFaith: true }, [
    'At the courthouse they had us swear loyalty to a king whose language none of us spoke. We all said yes very loudly.',
    'I brought plum stones from home sewn in my hem. Four came up. I will not tell you how I cried over a plum tree.',
  ]),
  a('redemptioners', 'German redemptioners, bound out to pay for the crossing', [1727, 1775], ['northern-liberties', 'spring-garden', 'kensington', 'germantown'], 'Kleinhans,Rauch,Bechtold,Meissner', 'german', POOR, { trade: "baker's hand", feeling: 'grieving', minorityFaith: true, bound: 'indentured' }, [
    'They sold our time on the deck. My brother went to a farmer in Lancaster and I went to a baker on Second Street. We waved with our hats until the wagon turned.',
    'We could not pay for the ship, so the ship sold us. I was nine pounds and four years. My wife was more. She has not let me forget it.',
  ]),
  a('ulster', 'Linen people from Ulster', [1717, 1775], ['southwark', 'west-philly', 'northern-liberties', 'spring-garden', 'frankford', 'moyamensing'], 'McIlhenny,Dunwoody,Gilfillan,Carswell', 'ulster', HAND, { trade: 'weaver', feeling: 'worn' }, [
    'The rent at home went up three times in my father\'s life. The third time he sold the cow, and here we are, and he still talks about the cow.',
    'I brought the flax wheel, and the ship brought us the fever, and I have only the wheel to show for it, and three children, thank God, out of four.',
  ]),
  a('irish-servants', 'Bound servants from Dublin and Cork', [1720, 1790], ['moyamensing', 'southwark', 'old-city', 'center-square'], 'Kinsella,Hanratty,Tierney,Scanlon', 'irish', POOR, { feeling: 'angry', minorityFaith: true, bound: 'indentured' }, [
    'The captain walked us up High Street two by two so people could look at our teeth.',
    'They said it would be a farm. They said a good deal on the quay at Dublin. It is a brickyard. I have not yet met the cow.',
  ]),
  a('captives', 'Captives from the Gold Coast, sold at the London Coffee House', [1700, 1766], ['old-city', 'center-square', 'southwark', 'germantown'], 'Mingo,Juba,Quash', 'enslaved', POOR, { feeling: 'grieving', bound: 'enslaved', barred: true, weight: 1.4 }, [
    'They stood us on a board at Front and High Streets. There was a man eating an apple. I looked at the apple the whole time so I would not have to look at him.',
    'I do not know what year it was. I know the river had ice in it and that I had never seen ice, and I thought the water had died.',
  ]),
  a('chester-farmers', 'A farm family from Chester County', [1690, 1930], [...NORTH, 'west-philly', 'passyunk', 'center-square'], 'Pennock,Marlow,Seal,Hoopes,Darlington,Entriken', 'american', ART, { abroad: false, weight: 0.7 }, [
    'There were six of us and one farm, and my brother got the farm. I got my father\'s saw and a ride to town.',
    'My mother drove us in with the butter, and we sold the butter, and then the wagon, and then we were from Philadelphia.',
    'I can tell what the sky will do tomorrow. Nobody on this street has asked me. They look at their feet and get wet.',
    'Two dry summers, and my father sold the cows by name. I came to town the week after. I could not stand the quiet at milking time.',
    'The country was all right. There was only so much of it to look at, and I had looked at it.',
  ]),
  a('london-craftsmen', 'Craftsmen from London, come out on their savings', [1683, 1760], ['old-city', 'center-square', 'southwark', 'spring-garden', 'northern-liberties', 'west-philly', 'frankford', 'passyunk', 'moyamensing', 'manayunk'], 'Tapsell,Lovegrove,Brindley,Cutbush', 'english', ART, {}, [
    'I asked the first man I met on the wharf where the town was. He said I was standing in the middle of it.',
    'In London there were forty in my trade on one street. Here I put my sign up, and a man came in off the road and shook my hand and cried.',
    'My wife was sick from Gravesend to the Capes. When she got down off the ship she lay flat on the wharf and told it that she would never leave it.',
  ]),
  a('jewish-merchants', 'Jewish traders from Amsterdam and London', [1740, 1800], ['old-city', 'northern-liberties'], 'Navarro,Pereira,Lopez Dias', 'sephardic', RICH, { trade: 'merchant', feeling: 'hopeful', minorityFaith: true, weight: 0.6 }, [
    'We were ten men by the autumn, enough to say the prayers aloud. We said them in a rented room on Sterling Alley with the shutters closed, from habit. Then somebody opened the shutters.',
  ]),
  a('free-black-delaware', 'A free Black family from Delaware', [1780, 1850], ['southwark', 'moyamensing', 'center-square', 'frankford', 'old-city'], 'Freeland,Minton,Trusty,Gibbs,Cornish', 'freeblack', HAND, { feeling: 'proud', abroad: false, barred: true, minorityFaith: true, weight: 2 }, [
    'I walked in over the bridge with my paper in my shoe. I have walked on that paper so long you can see my heel in it.',
    'First Sunday here I counted four hundred of us coming out of church in good hats, and nobody told us to hurry. I stood there and counted again.',
  ]),
  a('fugitives', 'Runaways from Maryland, traveling at night', [1820, 1860], ['moyamensing', 'southwark', 'center-square', 'spring-garden'], 'Tilghman,Bayard,Winder,Dorsey', 'freeblack', POOR, { feeling: 'worn', abroad: false, barred: true, minorityFaith: true, weight: 1.2 }, [
    'I will tell you we came from Maryland. I will not tell you the road, or who fed us, or whose cellar it was. Somebody else may need it.',
    'We came the last nine miles in the bottom of a hay wagon. My son sneezed. The driver sneezed too, right after, very loud, and went on sneezing for a mile.',
  ]),
  a('saint-domingue', 'Refugees from the fire at Cap-Français, in Saint-Domingue', [1793, 1810], ['old-city', 'southwark'], 'Delmas,Bouvard,Lacroix', 'french', ART, { trade: 'mantua maker', feeling: 'worn', minorityFaith: true, weight: 0.7 }, [
    'I left with my hair pins and one shoe. A lady on Third Street gave me two shoes, not the same size, and I made her a hat.',
  ]),
  a('lancashire', 'Mill hands from Lancashire, England', [1815, 1865], ['manayunk', 'kensington', 'frankford', 'germantown'], 'Entwistle,Ogden,Hargreave,Clegg', 'english', HAND, { trade: 'mill spinner|power-loom weaver', feeling: 'worn', weight: 1.3 }, [
    'The loom here is the same loom. Same noise, same maker\'s plate, Bolton. I crossed an ocean and stood at the same loom.',
    'The mill was shut at home for want of cotton, and the children had begun to be very good. It is a bad sign when they are good. So we came.',
  ]),
  a('famine-irish', 'A family from Mayo, after the potatoes went black', [1846, 1857], ['kensington', 'southwark', 'moyamensing', 'manayunk', 'spring-garden'], 'Gallaher,Mulderrig,Heraty,Loftus,Durkan', 'irish', POOR, { feeling: 'grieving', minorityFaith: true, weight: 3 }, [
    'We were seven going on the ship. I do not count the ones who got off it. I say we were seven.',
    'There was meat in a window on Front Street and nobody guarding it. I stood so long the butcher came out, and he gave me a bone, and I ran as if I had stolen it.',
  ]),
  a('irish-later', 'A family from Donegal, following a cousin', [1858, 1915], ['kensington', 'southwark', 'west-philly', 'manayunk', 'germantown', 'passyunk'], 'McGettigan,Boyce,Sweeney,Harkin', 'irish', HAND, { feeling: 'hopeful', minorityFaith: true }, [
    'My cousin met the boat in a hat with a feather and said there was work for anyone who could stand up. I stood up very straight.',
    'I had an address in Kensington, sewn in my skirt. The house was gone. The woman next door looked at me, and at the address, and moved her own children over in the bed.',
  ]),
  a('german-brewers', 'Brewers and machinists from Baden', [1848, 1890], ['northern-liberties', 'kensington', 'spring-garden', 'frankford', 'germantown'], 'Oberholt,Weisbrod,Fenstermacher,Riehl', 'german', ART, { trade: 'brewer|machinist', feeling: 'glad', weight: 1.5 }, [
    'We had a singing society before we had a stove. On the coldest nights that was the same thing.',
    'I came with my father\'s trade and a box of books. They looked through the books at the pier and asked me what I was planning. Beer, I said.',
  ]),
  a('toishan', 'Laundry workers from Toishan, by way of California', [1870, 1905], ['center-square'], 'Moy,Eng,Chin', 'chinese', HAND, { trade: 'laundryman', feeling: 'worn', barred: true, minorityFaith: true, weight: 2 }, [
    'In California they broke the windows, so I came where nobody knew us. On Race Street a boy asked to touch my sleeve. I let him. Then I washed his father\'s shirts for nineteen years.',
    'My father sent me with a paper that had another man\'s name on it. I have answered to it for so long that when someone calls me by my own I do not turn round.',
  ]),
  a('abruzzi', 'Stonecutters and farmers from the Abruzzi', [1880, 1924], [...SOUTH, 'germantown', 'manayunk'], 'Di Lullo,Pantalone,Cercone,Marinucci,D\'Orazio', 'italian', HAND, { trade: 'street paver', feeling: 'worn', minorityFaith: true, weight: 3 }, [
    'My uncle wrote that the streets needed paving, and he meant it kindly, as good news. I have now met those streets one stone at a time.',
    'We brought the fig tree as a stick wrapped in wet cloth. Every November my husband buries it like a dead man, and every April he digs it up alive.',
    'I got off the boat with a cheese. They wanted to take it from me at the desk. So my wife and I stood there and we ate it, all of it, looking at him.',
  ]),
  a('shtetl', 'A Jewish family from near Kiev, after the soldiers came', [1882, 1924], ['southwark', 'northern-liberties', 'old-city', 'moyamensing', 'spring-garden'], 'Lipschutz,Zaslavsky,Perlstein,Budnick', 'yiddish', HAND, { trade: 'garment worker', feeling: 'hopeful', minorityFaith: true, weight: 3 }, [
    'My mother carried the candlesticks and I carried the baby. Halfway across she asked if I wanted to trade.',
    'The man at the pier wrote our name wrong, and my father said leave it. They were looking for the other spelling.',
  ]),
  a('galician-poles', 'A Polish family from Galicia', [1885, 1924], ['kensington', 'manayunk', 'frankford'], 'Wojtas,Krawiecki,Nowicki,Sobczak', 'polish', HAND, { trade: 'sugar house hand', feeling: 'hopeful', minorityFaith: true, weight: 2.6 }, [
    'I could say three things in English: yes, boss, and tomorrow. It was enough for the sugar house.',
    'We had a goose feather quilt and no bed. My brother said that at home we had had the bed, too, and look how that went.',
    'The priest at home said the streets here would be the end of us. I wrote to tell him they have a church on every one, and that ours has the best bells.',
  ]),
  a('lithuanians', 'A Lithuanian family from Suwałki', [1890, 1914], ['kensington', 'southwark'], 'Balčiūnas,Žukas', 'lithuanian', HAND, { minorityFaith: true, weight: 0.6 }, [
    'At home it was a crime to print a book in our language. Here a man sold them off a cart, next to the pickles. I bought one before I bought pickles.',
  ]),
  a('ukrainians', 'A Ukrainian family from Lemko country', [1890, 1924], ['northern-liberties', 'manayunk', 'spring-garden'], 'Hrynko,Dubyk', 'ukrainian', HAND, { feeling: 'proud', minorityFaith: true, weight: 0.8 }, [
    'We put our pennies together, forty families, and bought a church with a leaking roof. I have been rained on by my own church, and I was proud.',
  ]),
  a('virginia', 'A Black family from Tidewater Virginia', [1885, 1915], ['center-square', 'southwark', 'moyamensing', 'west-philly', 'germantown'], 'Braxton,Fauntleroy,Tynes,Peebles', 'blackamerican', HAND, { feeling: 'proud', abroad: false, barred: true, minorityFaith: true, weight: 2 }, [
    'My mother packed a whole ham for the boat from Norfolk, so we would not have to ask anybody for a thing. We ate ham until Thursday.',
    'I had been the best cook in Richmond, and I came up to be the best cook here, and I had a letter that said so. The lady read it and asked me if I did floors.',
  ]),
  a('great-migration', 'A Black family from South Carolina, up on the train', [1916, 1965], ['spring-garden', 'west-philly', 'germantown', 'northern-liberties', 'moyamensing', 'center-square', 'southwark'], 'Gadsden,Pinckney,Wigfall,Bellinger,Frasier', 'blackamerican', HAND, { abroad: false, barred: true, minorityFaith: true, weight: 4 }, [
    'When the train crossed into Pennsylvania my father got up and sat down in a different seat, just to do it. Nobody said a word. He sat there with his hands on his knees and his eyes wet.',
    'We came up with a trunk, a skillet and somebody\'s address. The address was good. Eleven people already lived there, and they moved over.',
    'I left Georgia on a Sunday night, in my work clothes, so that no one would see I was leaving. My good dress was on underneath.',
    'A man at the station in Virginia asked my father where he thought he was going. My father said, to a funeral. He told me later that he had meant it, in a way.',
    'My aunt wrote that you could sit anywhere up here. You could. It was only that nobody would then sit by you. But I had the window.',
  ]),
  a('greeks', 'A Greek family from the Peloponnese', [1905, 1924], ['center-square', 'old-city'], 'Karras,Lambrakis', 'greek', HAND, { trade: 'luncheonette cook|baker', feeling: 'glad', minorityFaith: true, weight: 0.6 }, [
    'My brother and I had one good coat. He wore it mornings to look for work and I wore it afternoons. We were both hired, by the same man, who thought we were one fellow.',
  ]),
  a('armenians', 'Armenians from Harput, who lived', [1915, 1926], ['west-philly', 'germantown'], 'Tavitian,Boyajian', 'armenian', HAND, { trade: 'tailor', feeling: 'grieving', minorityFaith: true, weight: 0.8 }, [
    'People ask what we brought. My aunt brought a key. There is no door for it now, and she keeps it with the spoons.',
  ]),
  a('barbadians', 'A family from Bridgetown, Barbados', [1905, 1930], ['west-philly', 'center-square', 'germantown'], 'Alleyne,Brathwaite,Clarke-Best', 'westindian', ART, { trade: 'elevator operator', feeling: 'worn', barred: true, weight: 0.8 }, [
    'I was a schoolmaster at home. Here I ran an elevator, and corrected the spelling on the notices when nobody was looking.',
  ]),
  a('coal-region', 'A miner\'s family from the coal towns upstate', [1922, 1958], ['kensington', 'frankford', 'manayunk', 'passyunk'], 'Yurick,Brennan-Hale,Matusek,Kostick', 'american', HAND, { trade: 'coal heaver', feeling: 'worn', abroad: false }, [
    'My father breathed coal for thirty years so I would not have to. First week in Philadelphia I got hired to shovel it.',
    'The mine shut, and then the store shut, and then the priest left. We locked the door of the house, and then my mother went back and unlocked it. She said, somebody might be cold.',
  ]),
  a('puerto-rico', 'A family from Salinas, Puerto Rico', [1946, 1975], ['spring-garden', 'northern-liberties', 'kensington'], 'Colón Vega,Santiago,Maldonado,Ortega', 'puertorican', HAND, { feeling: 'hopeful', abroad: false, barred: true, minorityFaith: true, weight: 4 }, [
    'They flew us up for the tomatoes and said we would go home in October. In October I had a coat, a cousin on Mount Vernon Street and a girl who laughed at the coat. So.',
    'The super told my mother no Spanish in the halls. She sang on the stairs instead. He never did work out if singing counted.',
    'It was snowing, and my sister ran out in it in her sandals with a cup, to get some for our grandmother. She wanted to mail it.',
  ]),
  a('chinatown-later', 'A Cantonese family, by way of Hong Kong', [1948, 1985], ['center-square', 'old-city'], 'Lau,Szeto,Yuen', 'chinese', HAND, { feeling: 'worn', barred: true, minorityFaith: true, weight: 1.6 }, [
    'My husband had been here eleven years when the law let him send for us. A man in an apron came running down the platform, and my son got behind my coat, because he did not know him.',
  ]),
  a('greek-later', 'A family from Kalavryta, Greece', [1955, 1978], ['west-philly', 'passyunk', 'frankford'], 'Stathakis,Anagnos', 'greek', ART, { trade: 'luncheonette cook', feeling: 'glad', weight: 0.5 }, [
    'We bought a lunch counter from a man named Bob, so I was Bob. My wife still calls me Bob when I am in trouble.',
  ]),
  a('koreans', 'A shopkeeping family from Seoul', [1972, 1998], ['germantown', 'west-philly', 'spring-garden', 'frankford'], 'Hahn,Seo,Yoon', 'korean', ART, { trade: 'corner store owner', feeling: 'worn', barred: true, weight: 1.2 }, [
    'I taught chemistry in Seoul. Here I learned the price of every soup on Fifty-second Street. A soup is also chemistry, I told my son, and he rolled his eyes in English.',
    'We had eleven thousand dollars, from nine cousins, in a rice bag. We put it down on the counter for the shop, and the man counted it, and there was rice in it.',
  ]),
  a('kerala', 'Nurses from Kerala, India', [1970, 2015], ['west-philly', 'frankford', 'center-square'], 'Kurian,Varghese,Chacko', 'indian', ART, { trade: 'nurse', feeling: 'worn', minorityFaith: true, weight: 1.2 }, [
    'The hospital sent for me and I sent for everybody else. For two years my husband kept house in a country where he could not find the right rice.',
    'I had seen snow in films. In the films nobody has to walk to the bus in it, on night shift, in the shoes I had brought.',
  ]),
  a('saigon', 'A Vietnamese family, out by boat', [1976, 1995], ['southwark', 'passyunk', 'west-philly', 'moyamensing'], 'Truong,Dang,Huynh,Luu', 'vietnamese', HAND, { feeling: 'worn', barred: true, minorityFaith: true, weight: 4 }, [
    'Church ladies met us at the airport with coats. It was August. I did not know the word for winter yet, so I thought it was a custom, and I put mine on.',
    'I was a captain, then I was nobody, then I was in a field in New Jersey picking blueberries. They were very small. I thought, all right, I will begin with this.',
  ]),
  a('khmer', 'A Cambodian family, from a camp on the Thai border', [1981, 1993], ['southwark', 'moyamensing', 'west-philly'], 'Chhim,Keo,Prak', 'cambodian', POOR, { feeling: 'grieving', barred: true, minorityFaith: true, weight: 1.6 }, [
    'The form had a line for each child. I asked the lady if I should write the ones who died. She put her pen down, and then she got me another sheet.',
  ]),
  a('soviet-jews', 'A Jewish family from Odessa', [1976, 1996], ['frankford', 'germantown'], 'Feldstein,Rabinovsky', 'russian', ART, { feeling: 'glad', minorityFaith: true, weight: 1.3 }, [
    'In the supermarket my mother saw the cheese and started to cry. My son was so ashamed. I said, let her, it is a lot of cheese.',
  ]),
  a('eritreans', 'A family from Asmara, through Sudan', [1983, 2012], ['west-philly'], 'Tewolde,Ghebre', 'ethiopian', HAND, { trade: 'taxi driver', feeling: 'worn', barred: true, minorityFaith: true, weight: 1.2 }, [
    'I drove a taxi nine years with a folded map of Asmara over the visor. If a passenger asked, the ride took longer.',
  ]),
  a('liberians', 'A Liberian family, after the war came to Monrovia', [1991, 2012], ['west-philly', 'passyunk'], 'Kollie,Togbah,Weah-Dennis', 'liberian', HAND, { barred: true, weight: 1.2 }, [
    'My girl asked when we could stop being ready to leave. So we bought a big heavy sofa. You cannot run with a sofa.',
  ]),
  a('dominicans', 'A family from Santiago, in the Dominican Republic', [1990, 2035], ['kensington', 'frankford', 'northern-liberties'], 'Peralta,Almonte,Tavárez', 'puertorican', HAND, { trade: 'corner store owner', feeling: 'glad', barred: true, minorityFaith: true, weight: 1.6 }, [
    'We bought the corner store with the last owner\'s cat in it. The cat would not leave, so now there is a Dominican cat named Phillip.',
  ]),
  a('puebla', 'A family from San Mateo Ozolco, in Puebla, Mexico', [1998, 2025], [...SOUTH], 'Tecuapa,Xochitl,Cuatlal,Morales Paz', 'mexican', HAND, { trade: 'line cook', feeling: 'glad', barred: true, minorityFaith: true, weight: 3 }, [
    'Half my town is on Ninth Street. The volcano is not, so my husband painted it on the garage. It is a little fat, but it is ours.',
    'I told my mother that it would be for one year. I have told her that nine times. She has started to say it along with me.',
  ]),
  a('two-years', 'College friends turned neighbors, from all over', [1996, 2035], ['northern-liberties', 'spring-garden', 'kensington', 'old-city', 'center-square', 'manayunk'], 'Whitlock,Baranski,Ferris,Nakamura-Cole', 'american', ART, { abroad: false, weight: 2.2 }, [
    'We came for two years. There was a stoop, and a dog on the next stoop, and by the time I looked up it was nine.',
    'The rent in New York was a joke, so we came down here, where it was only a funny story. That was two rents ago.',
    'I took the job because they had a desk by a window. The window looks at a wall. But at four o\'clock the wall goes gold.',
  ]),
  a('bangladeshis', 'A family from Sylhet, Bangladesh', [2000, 2038], ['west-philly', 'frankford'], 'Chowdhury,Miah,Talukdar', 'bangladeshi', HAND, { barred: true, minorityFaith: true, weight: 1.6 }, [
    'On the first night of Ramadan I looked for the moon and there was a tall building in front of it. A lady on her porch said come up to my roof, hon. So we came up.',
  ]),
  a('haitians', 'A Haitian family, after the earthquake', [2010, 2036], ['germantown', 'frankford', 'west-philly'], 'Desrosiers,Pierre-Louis,Exantus', 'haitian', HAND, { feeling: 'grieving', barred: true, minorityFaith: true, weight: 1.4 }, [
    'Trucks go by and the cups shake, and I am standing in the doorway before I know I got up. My children do not remember, thank God. They only ask why I like doorways.',
  ]),
  a('homs', 'A Syrian family from Homs', [2015, 2032], ['frankford', 'passyunk', 'west-philly'], 'Al-Najjar,Haddad-Saleh', 'syrian', ART, { trade: 'baker', feeling: 'grieving', barred: true, minorityFaith: true, weight: 0.9 }, [
    'My pastry shop in Homs had a blue door. I painted this one blue. A man stopped and said nice color, and I had to go and stand in the back.',
  ]),
  a('brazilians', 'A family from Minas Gerais, Brazil', [2016, 2040], ['frankford', 'kensington'], 'Teixeira,Moura', 'brazilian', HAND, { trade: 'office cleaner', feeling: 'proud', barred: true, minorityFaith: true, weight: 1.2 }, [
    'I had been an accountant. Here I was handed a mop, and I will tell you those were the best-balanced floors in Frankford.',
  ]),
  a('lenape-return', 'A Lenape family, home from Oklahoma', [1978, 2048], ['kensington', 'manayunk', 'germantown', 'spring-garden'], 'Swannock,Longbone-Hill,Whitefeather', 'american', ART, { feeling: 'proud', abroad: false, barred: true, minorityFaith: true, weight: 0.9 }, [
    'My grandmother in Oklahoma had a word for this river, and I had never seen the river. I went down to the edge at Penn Treaty Park and said it. I felt silly. Then I did not.',
  ]),
  a('flooded-coast', 'A family from the Jersey shore, after the third flood', [2030, 2050], ['west-philly', 'germantown', 'frankford', 'manayunk', 'spring-garden', 'passyunk'], 'Applegate,Conover,Rios-Bell', 'american', HAND, { feeling: 'worn', abroad: false, weight: 3 }, [
    'First flood you clean up. Second flood you clean up mad. Third flood my wife just picked up the dog and the photographs and got in the car.',
    'The house is still there. You can see it at low tide. My daughter has shown it to her friends, on the map, that small blue square.',
  ]),
  a('from-upstate', 'A family from a small town upstate, where the plant had closed', [1965, 2050], [...NORTH, ...SOUTH, 'west-philly', 'center-square', 'old-city'], 'Hostetter,Rudisill,Kepner,Zook-Miller,Bressler', 'american', HAND, { feeling: 'hopeful', abroad: false, weight: 0.8 }, [
    'Where I come from there is one light, and it blinks. I sat up my whole first night here, looking out at the lights. My wife asked me what I was waiting for.',
    'The plant shut, and the diner lasted a year after that. I was the last one to leave who had been in the band. I brought the drum.',
    'My mother said nobody here would say hello. A man on the bus told me about his divorce, his knee and his whole boat. I called her up to let her know.',
    'We came down for the hospital, for our boy, and it was to be for six weeks. He is well. He has a bicycle. We never did go back for the couch.',
    'I put a sign up at home that said house for sale. It is still up. I expect the sign belongs to the house now.',
  ]),
  a('pittsburgh', 'A family from Pittsburgh, by way of three other cities', [1940, 2050], [...SOUTH, 'west-philly', 'center-square', 'northern-liberties', 'manayunk'], 'Farrar,Oakes,Winslow,Tate-Morrow', 'american', ART, { feeling: 'worn', abroad: false, weight: 0.5 }, [
    'This is the fourth city. My daughter can pack a kitchen in an hour. I am proud of it and I wish that she could not.',
    'The company moved us here, and then the company moved. We had just found out where the good bread was. So we stayed for the bread.',
    'I have hung the same picture in nine houses. It is of a boat. Here the nail was already in the wall, just the right height.',
  ]),
  a('hot-south', 'A family from Phoenix, tired of the heat', [2032, 2050], ['germantown', 'manayunk', 'west-philly', 'frankford', 'center-square', 'old-city'], 'Quintero,Hallam,Yazzie-Marsh', 'american', ART, { abroad: false, weight: 2 }, [
    'My son was five and had never been cold. He stood in the first snow with his mouth open like a baby bird, and he would not come in.',
    'It was a hundred and nineteen for a month, and the birds came down out of the trees. My wife was packing before I had finished telling her about the birds.',
  ]),
  a('lagos', 'A software family from Lagos, Nigeria', [2005, 2050], ['west-philly', 'spring-garden', 'center-square', 'old-city', 'northern-liberties'], 'Adeyemi-Cole,Okoro,Balogun', 'nigerian', RICH, { trade: 'software developer', feeling: 'proud', barred: true, weight: 1.2 }, [
    'My mother calls at five every morning to ask if I have eaten. I have a job, a title and a view of the river. I tell her yes, Mama, I have eaten.',
    'My father is a chief and I share a bathroom. I sent him a picture of the bridge instead.',
  ]),
];

const BY_ID = new Map<string, Arrival>([...Object.values(FOUNDERS), ...ARRIVALS].map((x) => [x.id, x]));

export const arrivalById = (id: string | undefined): Arrival | undefined => (id ? BY_ID.get(id) : undefined);
