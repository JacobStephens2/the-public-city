import type { InstrumentId } from '../laws/types';
import { choice } from './modernConditions';
import type { Incident, IncidentChoice } from './types';

/**
 * What the player's own Laws do to people. Every Instrument has a story for each direction,
 * and together they cover every year from 1682 to 2050, so whatever is signed gets an answer.
 */
function lived(
  id: string,
  instrument: InstrumentId,
  direction: 1 | -1,
  title: string,
  text: string,
  choices: IncidentChoice[],
  years: [number, number] = [1682, 2050],
): Incident {
  return {
    id: `law-${id}`,
    years,
    title,
    text,
    weight: 1,
    law: { instrument, direction },
    choices,
    sourceIds: [],
    documented: false,
  };
}

export const lawIncidents: Incident[] = [
  // Homes and land
  lived(
    'eleven-buckets', 'rent-limits', 1,
    'Eleven Buckets',
    'The rent at {person}’s house in {district} cannot go up, so the landlord has stopped climbing up to mend the roof. There are eleven buckets in the attic now. The children have given each of them a name.',
    [
      choice(
        'Hold the limit, and make him mend it',
        'He mends it badly, then again, well. Two other landlords decide that this is no longer a pleasant business, and lock up their spare rooms.',
        { housingQuality: 3, legitimacy: 1, populationPct: -1 },
        'Rents stay limited, and a landlord who leaves a leaking roof unmended for thirty days may collect no rent until it is dry.',
      ),
      choice(
        'Let the rent rise a little after real repairs',
        'Hammers everywhere, and slightly larger rents. One landlord claims for a new doormat.',
        { housingQuality: 5, landRent: 4 },
        'Rents are limited, but a landlord who makes real repairs may raise the rent by one part in twenty.',
      ),
      choice(
        'Let tenants mend it and take the cost off the rent',
        '{person} turns out to be handy with a ladder. The buckets are kept, out of affection.',
        { housingQuality: 3, solidarity: 2, legitimacy: -1 },
        'Rents are limited, and tenants may make repairs themselves and take the cost out of the rent.',
      ),
    ],
  ),
  lived(
    'price-of-the-doorknob', 'rent-limits', 1,
    'The Doorknob Costs Extra',
    'A room has come free in {district} at the rent your law allows, and forty people are standing in line for it. The landlord could not be nicer. The rent is exactly what the law says. The doorknob, he explains, is sold separately.',
    [
      choice(
        'Punish secret payments',
        'Doorknobs are free again. The next landlord sells the view.',
        { legitimacy: 3, exclusion: -1, politicalCapital: -2 },
        'Rents are limited, and any landlord who asks for money beyond the rent must pay back ten times as much.',
      ),
      choice(
        'Fill empty rooms by lottery',
        'A woman with three children draws the winning straw. The other thirty-nine go back to where they slept last night.',
        { exclusion: -3, landRent: -1, legitimacy: -3, treasury: -0.05 },
        'Rents are limited, and every empty room shall go to a name drawn by lot.',
      ),
      choice(
        'Free the rent on new buildings only',
        'Builders come out of nowhere. New rooms open up, for people who can afford new rooms.',
        { populationPct: 2, jobsPct: 1, landRent: 5 },
        'Rents are limited in every building now standing, but new buildings may charge what they like for twenty years.',
      ),
    ],
  ),
  lived(
    'half-a-bed', 'rent-limits', -1,
    'Half a Bed',
    'With no limit on rents, a landlord in {district} has divided up his house. You may have a bed, half a bed, or the stairs. He is very proud of the stairs. Before he thought of it, they were just standing there empty.',
    [
      choice(
        'Leave it; the stairs beat the street',
        'He is full every night. In the morning they have to wake everyone from the bottom up.',
        { populationPct: 2, jobsPct: 1, housingQuality: -5 },
      ),
      choice(
        'Set a top price for a night’s lodging',
        'The beds cost less. There are fewer of them. The stairs go back to being stairs.',
        { landRent: -3, populationPct: -1, politicalCapital: -1 },
        'No one may charge more than one day’s wage for a week’s lodging.',
      ),
      choice(
        'Build a plain, clean lodging house',
        'One bed each, a hook for your hat, and a lamp until ten. People who have slept on stairs sleep for fourteen hours.',
        { housingQuality: 3, solidarity: 1, treasury: -0.25 },
        'The city shall keep a clean lodging house where anyone may have a bed for a penny.',
      ),
    ],
  ),
  lived(
    'the-lodger-who-sings', 'tenant-security', 1,
    'The Lodger Who Sings',
    '{person} let out the back room in {district} to help with the bills. The lodger pays on time and sings sea songs at four in the morning. Under your law he cannot be asked to leave without good cause. He has asked whether {person} would like to hear the long one.',
    [
      choice(
        'A right is a right, even off key',
        '{person} moves to the front room. Tenants all over the city sleep a little better, except for this one house.',
        { solidarity: 1, anomie: -2, housingQuality: -1 },
      ),
      choice(
        'Let people who share their own home be choosier',
        'The lodger finds rooms above a tavern, and is a sensation. A few other lodgers, who never sang a note, are also asked to go.',
        { populationPct: 1, landRent: -1, anomie: 3 },
        'No tenant may be put out without good cause, except by someone who lives in the same house.',
      ),
      choice(
        'Send a peacemaker',
        'They agree on nine o’clock, and on fewer verses. By winter {person} is doing the low part.',
        { solidarity: 2, treasury: -0.05 },
        'Quarrels between tenants and landlords shall go to a neighbor chosen by both before they go to a judge.',
      ),
    ],
  ),
  lived(
    'the-doll-stays-packed', 'tenant-security', -1,
    'The Doll Stays Packed',
    'A family in {district} was told on Monday to be out by Tuesday. It is the third time this year. {person} helped to carry the table. The youngest girl has stopped taking her doll out of the bag. She says it is easier for the doll.',
    [
      choice(
        'Give every family a month’s notice',
        'It is only thirty days, but it is thirty days. On the second morning the doll is sitting on a windowsill.',
        { solidarity: 2, anomie: -3, landRent: 1, politicalCapital: -1 },
        'No family may be put out of its home without thirty days’ warning.',
      ),
      choice(
        'Keep the law, and pay for the cart',
        'The city moves four hundred families this winter, quickly, with blankets around the furniture.',
        { populationPct: 1, jobsPct: 1, anomie: 4, treasury: -0.1 },
      ),
      choice(
        'No one is put out in winter, or with a child',
        'Landlords begin to ask, before anything else, whether you have children.',
        { solidarity: 2, legitimacy: 2, landRent: 4 },
        'No one may be put out of a home between the first frost and the last, nor any family with a small child at any time.',
      ),
    ],
  ),
  lived(
    'beans-as-evidence', 'home-building', 1,
    'The Beans Give Evidence',
    'Forty new homes are going up in {district}, just as your law hoped. They will also stand between {person}’s window and the sun. {person} has grown beans on that sill for years, and has brought one to the meeting as evidence.',
    [
      choice(
        'Build all forty',
        'Forty families hang up their coats. {person} grows mushrooms now, and gives them only to people who voted against.',
        { populationPct: 2, landRent: -3, solidarity: -4 },
      ),
      choice(
        'Take off the top floor',
        'There is a slant of sun from two until four. Eight families stay on the list. The beans are small but devoted.',
        { solidarity: 1, landRent: -1, politicalCapital: -1, populationPct: 1 },
        'The city shall build new homes everywhere, but no new house may take all the sun from an old one.',
      ),
      choice(
        'Build all forty, with a garden on the roof',
        'It costs a good deal. {person} is given the south corner and the only key, and becomes unbearable.',
        { populationPct: 2, solidarity: 2, treasury: -0.2 },
        'Every new building must have a garden that the old neighbors may share.',
      ),
    ],
  ),
  lived(
    'fourteen-hats', 'home-building', -1,
    'Fourteen Hats',
    'Your law has kept the builders away. An inspector in {district} has called at a very small house, and counted fourteen hats on the pegs by the door. The family says there are only four of them. They say they simply like hats.',
    [
      choice(
        'Admire the hats and go home',
        'That night the house breathes out. All fourteen of them eat in shifts, and a hat is left on the inspector’s doorstep.',
        { solidarity: 2, housingQuality: -4, populationPct: 1 },
      ),
      choice(
        'Allow another floor on top of old houses',
        'Upstairs is noisy with hammers, and then with cousins. The street has lost its neat straight roofline, and nobody can sleep in a roofline.',
        { housingQuality: 3, landRent: -2, solidarity: -3, jobsPct: 1 },
        'Any family may add one more floor to its own house without asking.',
      ),
      choice(
        'Hold the limit and find them a second house',
        'The seven tallest hats move across town. {district} keeps its sky and its quiet.',
        { housingQuality: 2, solidarity: -1, treasury: -0.15 },
      ),
    ],
  ),
  lived(
    'the-blue-door', 'home-ownership', 1,
    'The Blue Door',
    'Thanks to your law, {person} is the first in the family to own a front door. {person} has painted it bright blue. Then the steps. Then, by accident, part of the neighbor’s cat. This week the chimney fell in, and there is no landlord to complain to.',
    [
      choice(
        'Lend new owners the money for repairs',
        'The chimney stands. The cat has been washed twice and is still a little blue around the ears.',
        { ownership: 3, housingQuality: 3, treasury: -0.2 },
        'The city shall help families buy their homes, and lend them money without interest for the first big repair.',
      ),
      choice(
        'Owning means owning the chimney too',
        '{person} learns bricklaying. Three other new owners on the street sell up, to a man who owns thirty houses.',
        { politicalCapital: 1, learning: 1, ownership: -3 },
      ),
      choice(
        'Help the street buy its tools and hire its roofer together',
        'They argue all day over whose roof goes first. {person}’s goes fourth. Every door on the block is now a different color.',
        { solidarity: 3, housingQuality: 2, politicalCapital: -1 },
        'Neighbors who own their homes may form a club to share the cost of repairs, and the city shall match what they save.',
      ),
    ],
  ),
  lived(
    'forty-deeds', 'home-ownership', -1,
    'One Name on Forty Deeds',
    'One man now owns forty houses in {district}. He lives a long way off, and has never seen them. {person} has written to him about the damp nine times. This time the tenants sent a drawing of the house, so that he will know what it looks like.',
    [
      choice(
        'An owner must live within a day’s journey',
        'He sells thirty of them. The other ten are bought by his nephew, who lives very close indeed, and is always there.',
        { ownership: 2, housingQuality: 2, landRent: 1, politicalCapital: -2 },
        'No one may own a house in the city unless they live within a day’s journey of it.',
      ),
      choice(
        'Let tenants buy if they can match the price',
        'A dozen families put in everything they have, including one very good clock. They own the damp now. They are delighted.',
        { ownership: 4, solidarity: 1, treasury: -0.2 },
        'When a house is sold, the people who live in it may buy it first, at the same price, with a loan from the city.',
      ),
      choice(
        'Big owners get things done; leave him be',
        'The damp is fixed at last, in all forty houses, in a single week, by order. So is the rent.',
        { housingQuality: 3, landRent: 5, solidarity: -3 },
      ),
    ],
  ),
  lived(
    'twelve-lodgers-tonight', 'housing-standards', 1,
    'Twelve Lodgers, Tonight',
    '{person} runs a boarding house in {district}. Your inspector finds the stairs too steep, the ceilings too low and the chimney held up mostly by hope. If he signs the paper, the house closes today, and it is raining, and twelve lodgers live there.',
    [
      choice(
        'Close it, and give the lodgers beds tonight',
        'They walk over in a line, carrying their pillows. The chimney comes down by itself in March, onto nobody.',
        { safety: 3, treasury: -0.15, solidarity: -3 },
      ),
      choice(
        'Six months to put it right',
        '{person} props, patches and prays. Every windy night you lie awake and think about that chimney.',
        { housingQuality: 3, safety: -3, solidarity: 1 },
        'Every house must be safe, but an owner who lives in it shall have a year to do the work.',
      ),
      choice(
        'Send the city’s own carpenters',
        'The stairs are lovely. So are the four hundred other letters asking you to send carpenters.',
        { housingQuality: 4, legitimacy: 2, treasury: -0.3 },
        'The city shall pay carpenters to mend any unsafe house whose owner is poor.',
      ),
    ],
  ),
  lived(
    'the-wall-that-moved', 'housing-standards', -1,
    'The Wall That Moved',
    'With the building rules lifted, a new house in {district} went up in nine days. On the tenth, one of {person}’s walls moved. The builder has been to see it. He says that a new house needs a little time to get to know itself.',
    [
      choice(
        'Let buyers beware',
        'A brisk trade springs up in props. Homes have never been so cheap, or so interesting in a high wind.',
        { landRent: -3, populationPct: 1, safety: -5 },
      ),
      choice(
        'Builders must answer for what falls down',
        'The builder comes back with bricks. The next house takes him twenty days and has a door that shuts.',
        { housingQuality: 3, safety: 1, landRent: 3 },
        'Anyone may build as they please, but for ten years the builder must pay for whatever falls down.',
      ),
      choice(
        'Bring back just the rules about fire and falling',
        'It is a very short list. {person} suggests adding, Walls shall stay where they are put.',
        { safety: 3, landRent: 1, politicalCapital: -1 },
        'Every new house must have sound walls, a safe chimney and two ways out. All other building rules are lifted.',
      ),
    ],
  ),
  lived(
    'the-goat-estate', 'land-tax', 1,
    'The Goat Estate',
    'Your law taxes empty land. So the owner of the largest empty lot in {district} has bought a goat. The land, he says, is now a farm. When the collector called, the goat ate the tax notice, and has begun to look at the collector.',
    [
      choice(
        'Tax it anyway, goat and all',
        'He builds six houses to pay the bill, sooner than he had meant to. The goat is adopted by all six.',
        { treasury: 0.15, housingQuality: 2, politicalCapital: -3 },
        'All land shall be taxed by what it is worth, whatever is or is not standing on it.',
      ),
      choice(
        'Fair enough; a farm is a farm',
        'By autumn there are goats on every empty lot in the city. The cheese is excellent, and very nearly pays for itself.',
        { sanitation: -3, solidarity: 1, jobsPct: 1, legitimacy: -1 },
      ),
      choice(
        'Take the lot in place of the tax',
        'It becomes a green, with benches. The goat stays on as staff.',
        { solidarity: 2, jobsPct: -1, legitimacy: -3 },
        'If the tax on empty land goes unpaid for two years, the land becomes a park.',
      ),
    ],
  ),
  lived(
    'ball-over-the-wall', 'land-tax', -1,
    'The Ball Went Over the Wall',
    'There is a great estate in {district} that pays no tax, thanks to your law. Nobody has lived there for years. Across the lane five families share a cellar. Today a child’s ball went over the wall, and she came back with it to say that there are peaches in there, on the ground, just lying down.',
    [
      choice(
        'Ask the owner to open the gate on Sundays',
        'He does, a little grandly. People bring baskets. A small plaque thanks him, in letters larger than the peaches.',
        { solidarity: 2, politicalCapital: 1, exclusion: 1 },
      ),
      choice(
        'Tax land that is left unused',
        'The gardeners come back, then builders. You can hear them over the wall. Several very old families stop asking you to supper.',
        { treasury: 0.15, housingQuality: 2, politicalCapital: -3 },
        'Great estates pay no tax if someone farms them or lives there, but empty land shall be taxed double.',
      ),
      choice(
        'A promise to landowners is a promise',
        'Money that feels safe arrives from other cities, and some of it builds a mill. The wall is made a foot higher.',
        { jobsPct: 2, landRent: 4, exclusion: 4 },
      ),
    ],
  ),

  // Money and trade
  lived(
    'the-tax-collectors-shoes', 'general-tax', 1,
    'Nobody Is Home',
    '{person} collects the new tax in {district}. Lamps go out as soon as those shoes are heard on the street. At one house a whole family is standing perfectly still behind the curtain. So is the dog, all except for its tail.',
    [
      choice(
        'Knock again',
        'The door opens. They pay in small coins, counted twice. The road outside is mended with it by spring.',
        { treasury: 0.25, sanitation: 1, solidarity: -5 },
      ),
      choice(
        'Let the poorest households off',
        '{person} can go home by daylight. The richer streets notice who is left on the list.',
        { exclusion: -3, treasury: -0.1, politicalCapital: -1 },
        'Taxes shall be paid by those who have more than they need, and no poor household shall pay any.',
      ),
      choice(
        'Show each street what its money bought',
        'You put up a board: one pump, six lamps, a midwife. The family with the dog reads it at night, when no one is looking.',
        { publicSphere: 3, legitimacy: 3, treasury: -0.05 },
        'The city must post on every street what was paid in tax there, and what it was spent on.',
      ),
    ],
  ),
  lived(
    'penny-for-the-plank', 'general-tax', -1,
    'A Penny for the Plank',
    'Taxes are down, just as you promised, so no one has been paid to mend the little bridge in {district}. A man has laid a plank across the hole and charges a penny to walk on it. It is a good plank. {person} has crossed it eight times and would like to discuss the arithmetic.',
    [
      choice(
        'Leave it to the man with the plank',
        'He adds a second plank, and a railing. A woman with no penny walks two miles around.',
        { jobsPct: 2, treasury: 0.05, exclusion: 4 },
      ),
      choice(
        'Pass the hat and mend it together',
        '{district} mends its own bridge, crookedly, with pride. The next neighborhood has a bigger hole and a smaller hat.',
        { solidarity: 3, housingQuality: 1, exclusion: 3 },
        'Taxes shall stay low, and each neighborhood shall raise money for its own roads and bridges.',
      ),
      choice(
        'Bring back a small tax, for bridges only',
        'It is so small that people complain mainly out of habit. The bridge is better than the plank. The man with the plank becomes its first toll-free pedestrian.',
        { safety: 2, sanitation: 1, legitimacy: -3, treasury: -0.1 },
        'There shall be one small tax, and it may be spent only on roads and bridges.',
      ),
    ],
  ),
  lived(
    'the-comfortable-chair', 'open-trade', 1,
    'The Comfortable Chair',
    'Since you opened the port, chairs from far away sell in {district} for half of what {person} charges, and {person} makes chairs. Last night {person} bought one of them, took it apart, and put it back together. The worst of it, {person} says, is that it is quite comfortable.',
    [
      choice(
        'Keep the port open',
        'People who used to sit on boxes sit on chairs. {person}’s workshop is let to a man who sells cushions.',
        { exclusion: -1, housingQuality: 2, jobsPct: -1, solidarity: -3 },
      ),
      choice(
        'Help the workshops make what far away cannot',
        '{person} starts making chairs to measure, for people who are not shaped like everyone else. There are a surprising number of them.',
        { learning: 2, jobsPct: 1, treasury: -0.15 },
        'The port shall stay open, and the city shall lend money to workshops hurt by cheap goods so that they can learn new trades.',
      ),
      choice(
        'Put a small tax on foreign chairs',
        '{person} is saved, and says so. The people sitting on boxes do not know whom to thank.',
        { jobsPct: 1, treasury: 0.1, exclusion: 4 },
        'Goods from other countries may come in, but anything we make here ourselves shall pay a tax of one part in ten.',
      ),
    ],
  ),
  lived(
    'four-thousand-buttons', 'open-trade', -1,
    'Four Thousand Buttons',
    'Your law keeps foreign goods out. A remarkably fat man walked into a tailor’s shop in {district} this morning. An hour later a remarkably thin man walked out. The tailor has four thousand new buttons. Nobody saw a thing, including {person}, who was given a button.',
    [
      choice(
        'Search everyone with a coat',
        'You find buttons, lace, tea, and one live duck. The line at the wharf now takes all morning.',
        { treasury: 0.1, legitimacy: -4, safety: 1 },
      ),
      choice(
        'Let in what nobody here can make',
        'It turns out that nobody here makes buttons. A long list follows. Local weavers read it with a pencil.',
        { jobsPct: 2, politicalCapital: -2, exclusion: -1 },
        'Foreign goods are barred, except for things that no one in the city makes.',
      ),
      choice(
        'Pay someone here to learn to make buttons',
        'The first ones are the size of biscuits. The second year’s are better. The thin man has to find other work.',
        { learning: 1, jobsPct: 1, treasury: -0.15 },
        'The city shall pay prizes to anyone who learns to make here what we now buy from abroad.',
      ),
    ],
  ),
  lived(
    'the-shrinking-loaf', 'price-limits', 1,
    'The Shrinking Loaf',
    'Your law fixes the price of a loaf. So in {district} the loaf has begun to shrink. {person} has brought in today’s bread and set it beside last month’s. The baker has brought in his bills for flour. Both of them, you are sorry to find, are telling the truth.',
    [
      choice(
        'Fix the weight as well as the price',
        'A loaf is a loaf again. One bakery in six shuts its doors. The others put rather more air in.',
        { anomie: -3, jobsPct: -1, legitimacy: 1 },
        'A loaf of bread must weigh one pound and may cost no more than the price the city sets.',
      ),
      choice(
        'Pay the bakers the difference',
        'The bread is cheap and it is whole. The city now pays for toast, including that of several very rich men.',
        { exclusion: -2, anomie: -2, treasury: -0.3 },
        'The price of bread is capped, and the city shall pay bakers whatever the flour costs above it.',
      ),
      choice(
        'Let the price move with the price of flour',
        'The loaf is its proper size and costs a little more. {person} buys one instead of two.',
        { jobsPct: 1, solidarity: -1, exclusion: 3 },
        'The price of bread may rise only when the price of flour does, and by no more.',
      ),
    ],
  ),
  lived(
    'the-price-of-snow', 'price-limits', -1,
    'The Price of Snow',
    'The first hard snow came to {district} in the night, and by noon the price of fuel had doubled. The seller does not apologize. A high price, he says, will bring more of it in from the country. He is right. It will be here on Thursday. It is Monday.',
    [
      choice(
        'Wait for Thursday',
        'Twenty loads come down the road at dawn, and the price falls by lunch. {person}’s neighbor burned two chairs and a drawer.',
        { jobsPct: 2, politicalCapital: 1, exclusion: 4 },
      ),
      choice(
        'Fix the price until the snow goes',
        'It is cheap and there is none. People stand in line for a very fair price on nothing at all.',
        { legitimacy: 2, solidarity: 1, jobsPct: -3 },
        'When there is snow or flood, no one may raise the price of food or fuel.',
      ),
      choice(
        'Hand out fuel from the city’s own yard',
        'City Hall is so cold that the clerks work in mittens. Every house in {district} has one warm room until Thursday.',
        { solidarity: 2, legitimacy: 2, treasury: -0.25 },
        'The city shall store enough food and fuel for one month and give it out in hard weather.',
      ),
    ],
  ),
  lived(
    'the-lender-is-sorry', 'debt-relief', 1,
    'Very Sorry and Very Closed',
    '{person} danced in the street when your law wiped out the old debt. Now {person} would like to borrow a little more, to buy tools and open a shop in {district}. The lender has shaken hands warmly. He is very sorry. He is also very closed.',
    [
      choice(
        'Lend the money from the city',
        'The shop opens. So do sixty others. Ten of them never pay you back, and wave when they see you.',
        { ownership: 3, jobsPct: 2, treasury: -0.3 },
        'The city shall keep a bank of its own and lend to working people at low interest.',
      ),
      choice(
        'Promise lenders it was only this once',
        'They open again, slowly, at a slightly higher price for having been frightened. {person} signs.',
        { jobsPct: 2, legitimacy: -3, exclusion: 1 },
        'Old debts are forgiven once, and no debt made after today may be touched.',
      ),
      choice(
        'Let neighbors start a savings club',
        'Twenty people put in a little each week, and draw lots for who gets it first. {person} is drawn ninth. The tools are already chosen.',
        { solidarity: 3, ownership: 1, politicalCapital: -1 },
        'Neighbors may form lending clubs, and the city shall add one coin for every two they save.',
      ),
    ],
  ),
  lived(
    'tools-in-the-window', 'debt-relief', -1,
    'The Tools in the Window',
    '{person} fell behind on a debt, and your law let the lender take the tools. They are in his shop window in {district}, with a price on them. {person} walks past them every day on the way to not working, and so not paying.',
    [
      choice(
        'No one may take the tools of a trade',
        '{person} is back at work by Monday. The lender now asks for something else to hold. He has admired the bed.',
        { jobsPct: 1, solidarity: 2, politicalCapital: -2 },
        'Debts must be paid, but no lender may take a person’s tools, bed or cooking pot.',
      ),
      choice(
        'A debt is a debt',
        'The tools are sold to a young man just starting out, who got a fair loan because lenders feel safe here.',
        { jobsPct: 2, politicalCapital: 1, solidarity: -5 },
      ),
      choice(
        'Let the debt be paid in small pieces',
        'It takes three years, a little every Friday. On the last Friday the lender brings out the tools himself. He has kept them oiled.',
        { solidarity: 1, anomie: -2, treasury: -0.05 },
        'Anyone in debt may pay it off in small parts, no more than one tenth of their pay at a time.',
      ),
    ],
  ),
  lived(
    'the-basket-comes-back', 'poor-relief', 1,
    'The Basket Comes Back',
    'Your law sends a basket of food each week to an old neighbor of {person}’s in {district}. Each week she sends the basket back, with something in it. First a pie. Then a mended shirt. She says she is not poor. She says she is in the middle of something.',
    [
      choice(
        'Keep sending it, and keep what she sends',
        'It has become a kind of trade. The clerk at the relief office has never been so well dressed.',
        { solidarity: 3, exclusion: -1, treasury: -0.05 },
      ),
      choice(
        'Send money instead, and do not say what it is for',
        'It arrives in a plain envelope. She buys coal, and new thread, and a small cake, which she eats by herself with enormous dignity.',
        { exclusion: -3, treasury: -0.15, solidarity: -1 },
        'Help for the poor shall be given as money, without questions, in a plain envelope.',
      ),
      choice(
        'Strike off anyone who does not need it',
        'The savings are real. In January {person} knocks, and then knocks harder.',
        { treasury: 0.15, legitimacy: 1, solidarity: -5 },
        'Help shall go only to those who can prove they have nothing.',
      ),
    ],
  ),
  lived(
    'men-left-women-right', 'poor-relief', -1,
    'Men to the Left, Women to the Right',
    'Your law sends those who cannot pay their way to one great house. The rule at the door is men to the left, women to the right. An old couple from {district}, married forty-one years, have stopped in the doorway. They are not making any trouble. They are only not moving.',
    [
      choice(
        'Give couples a room together',
        'It is nine feet by seven. She hangs up a picture. By the end of the week there is a line of people asking about the rooms.',
        { solidarity: 2, legitimacy: 2, treasury: -0.15 },
        'The poorhouse stays open, but no husband, wife or child in it may be kept apart from the others.',
      ),
      choice(
        'Send them home with a small sum each month',
        'It costs less than the great house does. Your bookkeeper checks this twice, and then sits quietly for a moment.',
        { exclusion: -3, solidarity: 2, politicalCapital: -3 },
        'The old and the sick shall be helped in their own homes, and the great house shall be closed.',
      ),
      choice(
        'Keep the rule; it is meant to be a last resort',
        'They turn around and go. Someone sees them that night on a bench, sharing one coat, and the lists at the great house grow shorter.',
        { treasury: 0.2, legitimacy: -5 },
      ),
    ],
  ),

  // Work
  lived(
    'nine-for-ten', 'fair-pay', 1,
    'Ten Workers, Pay for Nine',
    'A small workshop in {district} must now pay the wage your law sets. The owner has opened her account book to you, and it is honest. She can pay nine of her ten workers. {person}, who is one of the ten, has a different idea. They could all go home an hour early.',
    [
      choice(
        'Let them share the hours',
        'Ten people earn a little more than they used to, and are home while there is still some light. The orders go out on Saturday instead of Friday.',
        { solidarity: 3, jobsPct: -1, legitimacy: 1 },
        'Everyone must be paid the fair wage, and a shop that cannot afford it may shorten its hours but may not dismiss anyone.',
      ),
      choice(
        'Give small shops two years to catch up',
        'All ten stay, at the old pay. The large shop next door finds a way to call itself nine small ones.',
        { jobsPct: 2, legitimacy: -3, exclusion: 3 },
        'The wage floor applies at once to large employers and after two years to small ones.',
      ),
      choice(
        'Hold firm',
        'Nine are paid properly for the first time in their lives. The tenth is the one who had been teaching the others to read.',
        { exclusion: -3, jobsPct: -1, solidarity: -1 },
      ),
    ],
  ),
  lived(
    'the-wall-stands-half-built', 'fair-pay', -1,
    'Half a Wall',
    'Your law says how much a mason may earn, and no more. There is half a wall in {district}. It has been half a wall since June. The masons are across the river, where walls pay better. {person} has started hanging washing on it.',
    [
      choice(
        'Lift the cap for skilled hands',
        'The masons stroll back, whistling. The wall is up in a week. The men who mix the mortar ask what they are, if not skilled.',
        { jobsPct: 2, housingQuality: 2, solidarity: -4 },
        'Pay is capped for common work, but anyone with a skilled trade may charge what they can get.',
      ),
      choice(
        'Hold the cap, and train new masons',
        'The first wall they build has a lean to it. So does the second, but the other way. The city saves a good deal of money.',
        { learning: 2, treasury: 0.1, housingQuality: -4 },
      ),
      choice(
        'Lift the cap for everyone',
        'Everybody’s pay goes up, and so does the price of a wall. {person} has to find somewhere else to dry the sheets.',
        { exclusion: -2, jobsPct: 1, landRent: 3, politicalCapital: -2 },
        'There shall be no upper limit on what any worker may be paid.',
      ),
    ],
  ),
  lived(
    'home-before-dark', 'shorter-hours', 1,
    'A Visitor at Supper',
    'Under your law {person} came home to {district} before dark, for the first time in years. The children were shy, as if there were a guest. The littlest one asked, Are you staying for supper? The workshop says its orders are late, and that somebody will have to pay for this.',
    [
      choice(
        'Hold the shorter day',
        'By the second week the children are not shy at all, and there is some shouting. Two workshops move out to where the days are longer.',
        { solidarity: 3, anomie: -2, jobsPct: -3 },
      ),
      choice(
        'Let people work longer if they choose, at extra pay',
        'Some choose it. Some find that the foreman has already chosen it for them.',
        { jobsPct: 2, solidarity: 1, exclusion: 3 },
        'The working day is short, and anyone who chooses to work longer must be paid half as much again.',
      ),
      choice(
        'Give everyone one whole day instead',
        'On that day nobody can buy so much as a nail. There is a great deal of lying on the grass.',
        { solidarity: 2, sanitation: 1, jobsPct: -1 },
        'One day in every seven no one shall be made to work, except to save a life.',
      ),
    ],
  ),
  lived(
    'the-sleeping-collar', 'shorter-hours', -1,
    'The Sleeping Collar',
    'The longer working day has given {district} a new trade. It is a stiff collar that holds your head up, so that you can sleep standing at your work and look as if you are thinking. {person} invented it. {person} has sold ninety, some of them to foremen.',
    [
      choice(
        'Keep the hours; the city is getting rich',
        'More of everything is made. Some of it is made asleep, and has to be made again.',
        { jobsPct: 3, treasury: 0.15, safety: -5 },
      ),
      choice(
        'Allow one hour’s sleep after the noon meal',
        'For an hour each day {district} is so quiet that you can hear the pigeons walking. Fewer thumbs are lost in the afternoon.',
        { safety: 2, solidarity: 1, jobsPct: -1 },
        'The working day may be long, but every worker shall have an hour’s rest in the middle of it.',
      ),
      choice(
        'Shorten the day again',
        'There is dancing on Friday night, by people who still have the use of their legs. {person} has nine hundred collars and no customers.',
        { solidarity: 2, sanitation: 1, jobsPct: -4 },
        'No one may be made to work more than ten hours in a day.',
      ),
    ],
  ),
  lived(
    'the-boy-sent-home', 'child-labor-ban', 1,
    'The Boy Sent Home',
    'Under your law a boy of eleven was sent home from work in {district}. He ran all the way. He is thrilled. His mother is standing at the table with the rent money in front of her, counting it again, in case it comes out differently.',
    [
      choice(
        'Pay the family what the boy earned, if he goes to school',
        'He hates school until they reach the part about pirates. His mother keeps the first coin in a cup.',
        { learning: 3, exclusion: -1, treasury: -0.25 },
        'No child may work before fourteen, and a poor family shall be paid the child’s lost wage while the child is at school.',
      ),
      choice(
        'Hold firm; it will be worth it in the end',
        'It is, in the end. In the meantime they move to one room and eat a great deal of cabbage.',
        { learning: 3, legitimacy: 1, solidarity: -4 },
      ),
      choice(
        'Allow light work, in the mornings only',
        'He carries parcels until noon and is asleep on his book by two. The rent is paid.',
        { jobsPct: 1, learning: 1, safety: -3 },
        'Children over ten may do light work for no more than four hours a day, and must go to school for the rest.',
      ),
    ],
  ),
  lived(
    'suddenly-fourteen', 'child-labor-ban', 1,
    'Everyone Is Suddenly Fourteen',
    'Only children of fourteen may work now. In {district}, by a remarkable chance, every child turned fourteen last Tuesday. One of them has a letter to prove it, in her own handwriting. Another has drawn himself a mustache.',
    [
      choice(
        'Ask the schoolteachers who is how old',
        'The teachers know to the day. Two hundred former fourteen-year-olds are marched back to class. The mustache runs in the rain.',
        { learning: 3, safety: 1, jobsPct: -1, politicalCapital: -1 },
        'No child may work without a paper signed by a teacher and a parent giving the child’s true age.',
      ),
      choice(
        'Punish the bosses who pretend to believe it',
        'One employer swears that he took the mustache for a real one. He is made to pay for a school bench with his name on it.',
        { legitimacy: 3, learning: 1, politicalCapital: -3 },
        'Any employer found with a child at work shall pay a year of that child’s schooling.',
      ),
      choice(
        'Look for the hungry ones first',
        'You do not send anyone back until there is supper on the table at home. It is slower. It is the only part that lasts.',
        { solidarity: 2, exclusion: -2, treasury: -0.2 },
      ),
    ],
  ),
  lived(
    'counting-in-nails', 'child-labor-ban', -1,
    'She Can Count to a Thousand',
    'There is a girl of seven in {district} who can count to a thousand, but only in nails. She sorts them, now that children may work. {person} asked what comes after a thousand. She said, Home.',
    [
      choice(
        'Send a teacher to the workplace for an hour a day',
        'The owner allows it, during lunch. She learns the names of nine other things that come after a thousand.',
        { learning: 2, treasury: -0.1, politicalCapital: -1 },
        'Children may work, but every child at work must have two hours of lessons a day, paid for by the employer.',
      ),
      choice(
        'No one so small; start at twelve',
        'She goes home. Her brother, who is twelve, is given her stool. He has to fold his legs a good deal.',
        { learning: 3, safety: 2, jobsPct: -3 },
        'No child under twelve may be put to work.',
      ),
      choice(
        'Her family needs it; let her be',
        'The family eats. The owner calls her his best worker, and he means it kindly, and that is the trouble.',
        { jobsPct: 2, anomie: -1, learning: -5 },
      ),
    ],
  ),
  lived(
    'the-bride-is-a-baker', 'unions', 1,
    'The Bride Is a Baker',
    'The bakers of {district} are out on strike, as your law allows, on the morning of the biggest wedding of the year. There is no bread, no cake and no pie. The bride’s father will pay anything. The bride, it turns out, is a baker.',
    [
      choice(
        'Let the strike run',
        'The guests eat pickles. The bride gives a speech about wages with her veil pushed back. It is the best wedding anybody can remember, and the bakers win.',
        { solidarity: 3, exclusion: -1, jobsPct: -1 },
      ),
      choice(
        'Bring both sides to the wedding table',
        'They settle between the soup and the dancing. Somebody finds eggs. The cake is four hours late and slightly political.',
        { legitimacy: 3, solidarity: 1, politicalCapital: -3 },
        'Workers may strike, but both sides must first sit at one table for three days with a peacemaker.',
      ),
      choice(
        'Bread is different: bakers may not strike',
        'The ovens are lit by noon. The cake is perfect. The bride does not have any.',
        { jobsPct: 2, anomie: -2, solidarity: -5 },
        'Workers may form unions, but those who feed, heal or protect the city may not strike.',
      ),
    ],
  ),
  lived(
    'the-choir-that-never-sings', 'unions', -1,
    'The Choir That Never Sings',
    'Since you banned unions, forty workers in {district} have joined a choir. It meets on Tuesdays behind a locked door. In three months nobody has heard them sing. {person} says they are working on something big.',
    [
      choice(
        'Ask for a song',
        'There is an awful silence. Then one old man begins, and thirty-nine others join in, on several different notes. It is about wages. It has nine verses.',
        { legitimacy: 2, publicSphere: 3, politicalCapital: -2 },
        'Workers may meet and choose someone to speak for them, but may not strike.',
      ),
      choice(
        'Break it up',
        'Forty workers are let go. By the next month there is a sewing circle, a chess club and a society for the study of ferns.',
        { jobsPct: 2, politicalCapital: 2, anomie: 5 },
      ),
      choice(
        'Let them have their union',
        'They elect a president, a treasurer and, since they have come this far, a conductor.',
        { solidarity: 3, exclusion: -1, jobsPct: -1, politicalCapital: -2 },
        'Any worker may join a union and may strike, and no one may be dismissed for it.',
      ),
    ],
  ),
  lived(
    'counting-fingers', 'safe-work', 1,
    'The Foreman Counts Fingers',
    'Owners must answer for injuries now, so a foreman in {district} counts everybody’s fingers at the end of each shift. He has never lost one since. But he has also stopped hiring anyone old, lame or nearsighted. Too much risk, he says. {person} wears spectacles, and has put them in a pocket.',
    [
      choice(
        'Forbid him to turn people away for their bodies',
        'The spectacles come out of the pocket. The work goes faster, since {person} can now see it.',
        { exclusion: -3, safety: 1, politicalCapital: -2 },
        'Owners must pay for every injury at work, and may not refuse to hire anyone for being old, ill or disabled.',
      ),
      choice(
        'Pay the injured from a common fund',
        'Every owner puts in a little. The careful ones complain that they are paying for the careless ones, and they have a point.',
        { solidarity: 2, exclusion: -1, jobsPct: -1, safety: -1 },
        'Every employer shall pay into one fund, and anyone hurt at work shall be paid from it at once, whoever was at fault.',
      ),
      choice(
        'Leave it; the fingers are what matter',
        'There are ten per person, every night. There is a growing group of gray-haired people on the bench outside.',
        { safety: 3, politicalCapital: 1, exclusion: 5 },
      ),
    ],
  ),
  lived(
    'the-widows-bill', 'safe-work', -1,
    'The Widow’s Bill',
    'A man from {district} was killed at his work. With your safety rules lifted, no one was to blame. On Friday his widow had a letter from the owner. It was a bill, for the four hours that the machine stood still.',
    [
      choice(
        'Pay it for her, and say so in public',
        'The owner is not received in several good houses. The machine is not changed. Another man stands at it now.',
        { solidarity: 2, legitimacy: 1, safety: -1, treasury: -0.03 },
      ),
      choice(
        'Send the bill the other way',
        'The owner must keep her until the children are grown. He puts a guard on the machine that same afternoon. It costs less than a hat.',
        { safety: 3, exclusion: -1, politicalCapital: -3, jobsPct: -1 },
        'If a worker is killed, the employer must support the family until the youngest child is grown.',
      ),
      choice(
        'Leave the law, and post every death on the door',
        'By winter there is a list on every works gate. People read it before they ask for a job, and some walk on.',
        { publicSphere: 3, safety: 1, jobsPct: -1 },
        'Every workplace must post on its gate the name of each person hurt or killed there.',
      ),
    ],
  ),
  lived(
    'apprentice-of-forty-six', 'training', 1,
    'The Oldest Apprentice',
    'Your law opened the trades to anyone who wants to learn. The newest apprentice in {district} is forty-six. He has bad knees, four children and a master who is twenty-three. He sweeps up first, like all the others. He has been waiting to do this since he was nine.',
    [
      choice(
        'Pay apprentices enough to live on',
        'He eats lunch now. The master, who had been wondering, stops pretending that his wife packed too much.',
        { learning: 3, exclusion: -2, treasury: -0.2 },
        'Anyone of any age may be an apprentice, and shall be paid a living wage while they learn.',
      ),
      choice(
        'Young people first; there are only so many places',
        'He takes off the apron and folds it. The boy who gets his place is good, and is late every morning.',
        { jobsPct: 1, learning: 1, exclusion: 4 },
      ),
      choice(
        'Ask the masters to take one more each',
        'They grumble. The shops are crowded, and the work is slower. In four years there are twice as many people who can hang a door.',
        { learning: 3, jobsPct: -1, politicalCapital: -1 },
        'Every master of a trade must take on at least two apprentices, and may not refuse anyone for age, sex or origin.',
      ),
    ],
  ),
  lived(
    'the-smoothest-wall', 'training', -1,
    'The Smoothest Wall in the City',
    'Your law closes the trades to outsiders. Yet somebody has been plastering in {district} at night, with no license, no name and no candle to speak of. It is the smoothest wall that anyone has ever seen. The guild has come to condemn it. They keep touching it.',
    [
      choice(
        'Let anyone take the guild’s test',
        'Seven people come forward, and one of them is a woman with plaster on her cuffs. She passes. Four guild members, invited to try it, do not.',
        { exclusion: -4, jobsPct: 1, politicalCapital: -2 },
        'Any person who passes the test of a trade may practice it, wherever they come from.',
      ),
      choice(
        'Fine the owner, and keep the wall',
        'The trades stay proud, well paid and closed. The owner pays gladly, and asks whether the fine covers a ceiling.',
        { solidarity: 1, treasury: 0.05, exclusion: 5 },
      ),
      choice(
        'Ask no questions about walls',
        'All over the city, by night, things are quietly being done well.',
        { housingQuality: 3, exclusion: -1, legitimacy: -4 },
      ),
    ],
  ),

  // Health
  lived(
    'doctor-and-midwife', 'doctors', 1,
    'The Doctor and the Midwife',
    'Your free doctor has come to {district} with his lancets, and he is ready to bleed anyone who feels poorly. A midwife works at the other end of the same street. Fewer of her patients die. He says she is ignorant. She says very little, and washes her hands.',
    [
      choice(
        'Pay the midwives too',
        'She is on the city’s books now, one line above the doctor. He asks one evening, rather stiffly, about the hand washing.',
        { sanitation: 3, exclusion: -2, treasury: -0.15 },
        'The city shall pay doctors and midwives alike to treat anyone, free of charge.',
      ),
      choice(
        'Make her train with him',
        'She learns the Latin for things she has done a thousand times. He watches a birth all the way through, and has to sit down.',
        { learning: 3, sanitation: 1, exclusion: 3 },
        'Free doctors shall be sent to every district, and no one may treat the sick without a license.',
      ),
      choice(
        'Count who lives and publish it',
        'It is a very short table of numbers. It is argued about for twenty years.',
        { publicSphere: 3, sanitation: 1, politicalCapital: -2 },
        'Every doctor and midwife must report how many of their patients live, and the city shall print the list.',
      ),
    ],
    [1682, 1869],
  ),
  lived(
    'the-nine-year-tooth', 'doctors', 1,
    'The Nine-Year Tooth',
    'The free doctors you promised have opened their door in {district}, and the line goes around the block. One man has been saving a toothache for nine years. A woman has brought her lunch, her knitting and her neighbor. {person} is ninety-first, and there are two doctors.',
    [
      choice(
        'Hire more doctors',
        'The line shortens as far as the lamp post. The bill lengthens at about the same rate.',
        { sanitation: 3, exclusion: -2, treasury: -0.35 },
        'Medicine shall be free for everyone, and no one shall wait more than a week to see a doctor.',
      ),
      choice(
        'Ask those who can pay to pay a little',
        'It helps. A few people who could not pay are too proud to say so, and go home.',
        { sanitation: 2, treasury: 0.1, exclusion: 3 },
        'Doctors shall be free for the poor, and others shall pay according to what they earn.',
      ),
      choice(
        'Teach neighbors to handle the small things',
        'Thirty people learn bandages, fevers and when to run for help. The doctors see fewer splinters. One neighbor misses something he should not have.',
        { solidarity: 2, learning: 2, sanitation: -1, treasury: -0.05 },
        'The city shall train and pay one health helper on every block.',
      ),
    ],
    [1870, 2050],
  ),
  lived(
    'free-haircut-with-every-leg', 'doctors', -1,
    'A Free Haircut With Every Leg',
    'Your law has sent the doctors away. In {district} the barber has started to set bones. He is quite good at it. For those who stay very still, he will do a haircut at no extra charge. {person} went in for a trim and came out with a splint.',
    [
      choice(
        'Let people choose their own healers',
        'The barber does legs, a blacksmith does teeth and a widow does everything else. Some of them have a gift. Some of them have a cart.',
        { jobsPct: 1, solidarity: 1, sanitation: -5 },
      ),
      choice(
        'Invite the doctors back',
        'They come, and raise their eyebrows at the splints. They cannot find a single thing wrong with the haircuts.',
        { sanitation: 3, legitimacy: -1, treasury: -0.2 },
        'Doctors may practice again, and the city shall pay for one in every district.',
      ),
      choice(
        'Let healers work if they pass a simple test',
        'The barber passes. The blacksmith asks if it can be done with a hammer.',
        { sanitation: 1, safety: 1, politicalCapital: -1 },
        'Anyone may treat the sick if they can show, before three judges, that they do more good than harm.',
      ),
    ],
  ),
  lived(
    'the-tanner-moves', 'clean-water', 1,
    'The Tanner Must Move',
    'Your law says that no one may foul the creek in {district}. The tanner has fouled it since the day he came, and has also made the leather for every shoe on the street. He can move beyond the edge of town. His nine workers, who live here, would have to walk an hour each way.',
    [
      choice(
        'Move him, and pay for the wagon',
        'By spring you can see the bottom of the creek. It is mostly old shoes. Six of the nine still work for him.',
        { sanitation: 3, treasury: -0.1, jobsPct: -1 },
        'All tanneries, slaughter yards and dye houses must move below the town, and the city shall pay the cost.',
      ),
      choice(
        'Let him stay if he digs a pit',
        'He digs it. It is a good pit. When there is heavy rain, it visits the creek.',
        { sanitation: 1, jobsPct: 1, legitimacy: -1 },
        'No waste may go into any creek, but a workshop that digs a proper pit may stay where it is.',
      ),
      choice(
        'Bring water in from somewhere cleaner',
        'Wooden pipes run a mile up from a spring. The creek is left to the tanner and to some very determined frogs.',
        { sanitation: 3, jobsPct: 1, treasury: -0.3 },
        'The city shall lay pipes to bring clean water to a pump on every street.',
      ),
    ],
    [1682, 1829],
  ),
  lived(
    'the-pump-where-we-talked', 'clean-water', 1,
    'The Pump Where Everyone Talked',
    'The clean water you ordered now runs straight into the houses of {district}, and the old public pump has gone dry. Nobody misses the water. {person} misses the talk. It was where you heard who was ill, who was hiring and who was getting married, sometimes before they knew it themselves.',
    [
      choice(
        'Put a bench and a fountain where the pump was',
        'It is an excellent bench. Two old women have more or less moved in, and by noon they know everything.',
        { solidarity: 2, publicSphere: 2, treasury: -0.05 },
      ),
      choice(
        'Use the money to bring pipes to the last few houses',
        'Thirty more kitchens have a tap. In one of them a grandmother turns it on and off, and on again, and laughs.',
        { sanitation: 3, exclusion: -1, solidarity: -3 },
        'Clean water shall be piped into every home, and no one’s water may ever be shut off.',
      ),
      choice(
        'Send a bill for the water',
        'The pipes will be kept in good repair forever. People start to turn off the tap while they talk, and so talk less.',
        { treasury: 0.2, sanitation: 1, legitimacy: -3, solidarity: -1 },
      ),
    ],
    [1830, 2050],
  ),
  lived(
    'monday-was-red', 'clean-water', -1,
    'Monday Was Red',
    'Children in {district} can tell you what the dye works is making by the color of the creek. Monday was red. Tuesday was a sort of mustard. They have never seen a fish in it. They have seen one on the sign of an inn, and do not entirely believe in it.',
    [
      choice(
        'Leave the works alone; it feeds four streets',
        'The wages are paid every Friday. On Wednesday the creek is purple, which everybody agrees is the best one.',
        { jobsPct: 3, politicalCapital: 1, sanitation: -7 },
      ),
      choice(
        'Make the works clean what it lets out',
        'It costs the owner a great deal of sand and swearing. In the second summer a small, plain, brown fish arrives, and a crowd comes to see it.',
        { sanitation: 4, jobsPct: -3 },
        'No one may put anything into a river or creek that would kill a fish.',
      ),
      choice(
        'Bury the creek in a pipe',
        'The street on top is dry and handsome. The children wait beside a grating, and guess the color by the smell.',
        { housingQuality: 2, jobsPct: 1, sanitation: -1, treasury: -0.2 },
      ),
    ],
  ),
  lived(
    'the-soap-boiler', 'clean-air', 1,
    'The Worst Smell in Town',
    'Your law says the air must be clean, and all of {district} is pointing at the soap boiler. His soap is wonderful. His kettles smell like the end of the world. He points out, fairly, that without him everyone else would smell too.',
    [
      choice(
        'Move his kettles out of town',
        'The breeze is sweet. Soap costs a penny more, because it has to travel. You begin to notice who has stopped buying it.',
        { sanitation: 3, jobsPct: -1, exclusion: 1 },
        'Any trade that makes foul smoke or smells must move beyond the last houses.',
      ),
      choice(
        'He may boil only when the wind blows out to the river',
        'He buys a weathercock, and becomes the most weather-wise man in {district}. Farmers write to him.',
        { sanitation: 1, solidarity: 1, jobsPct: -1 },
        'Smoky and smelly work may be done only on days when the wind will carry it away.',
      ),
      choice(
        'Let him off, for the good of us all',
        'The neighborhood is spotless and it reeks. Other smoky trades would like to know what makes him so special.',
        { jobsPct: 2, sanitation: -1, legitimacy: -4 },
      ),
    ],
    [1682, 1889],
  ),
  lived(
    'white-sheets', 'clean-air', 1,
    'The Sheets Stayed White',
    '{person} hung out white sheets in {district} this morning, and at noon they were still white. Nobody on the street can remember that ever happening. The works at the corner has shut its chimney to obey your law, and sixty people who live here are at home today, looking at the clean sheets.',
    [
      choice(
        'Help the works buy a cleaner furnace',
        'It takes ten months. Fifty-two of the sixty go back. The sheets go a very pale gray, like a cloud with good intentions.',
        { jobsPct: 1, sanitation: 2, treasury: -0.3 },
        'The city shall lend money to any works that must buy cleaner machines to obey the smoke law.',
      ),
      choice(
        'Hold the line',
        'A child on the corner has stopped coughing. Her father is one of the sixty. He has worked out both halves of that, and does not say much.',
        { sanitation: 4, solidarity: -3, jobsPct: -3 },
      ),
      choice(
        'Allow smoke one day a week',
        'That day is Thursday. No one does any washing. Everyone shuts the windows, and the sixty go to work.',
        { jobsPct: 2, sanitation: 1, legitimacy: -3 },
        'Works may burn dirty fuel only one day in each week, and must warn their neighbors the day before.',
      ),
    ],
    [1890, 2050],
  ),
  lived(
    'the-gray-snowman', 'clean-air', -1,
    'The Gray Snowman',
    'It snowed on {district} last night, and by breakfast the snow was gray. The works have been burning day and night since your law let them. The children built a snowman all the same. One of them asked {person} whether he was very old.',
    [
      choice(
        'Keep the fires burning; there is work for all',
        'Every man and woman in {district} who wants a job has one. Everybody’s handkerchief tells the same story.',
        { jobsPct: 3, treasury: 0.1, sanitation: -7 },
      ),
      choice(
        'Make them build the chimneys taller',
        'The snow is whiter in {district}. It is grayer in the next town, and they have written to ask whether you know anything about it.',
        { sanitation: 2, jobsPct: 1, legitimacy: -4 },
        'Every works must have a chimney twice as tall as the houses around it.',
      ),
      choice(
        'Let the fires burn, but never near a school',
        'Three works move four streets over. The schoolyard has a white snowman. The people four streets over did not get a vote.',
        { learning: 1, sanitation: 1, exclusion: 4, jobsPct: 1 },
        'No works that makes smoke may stand within half a mile of a school or a hospital.',
      ),
    ],
  ),
  lived(
    'fiddle-for-a-shut-door', 'quarantine', 1,
    'A Tune for the Shut Door',
    'There is a notice nailed to a door in {district}: sickness, keep out, by your order. The baker’s family is shut up behind it for three weeks. Each evening {person} stands across the road and plays them a tune. It is a lovely thing to do. They cannot eat it.',
    [
      choice(
        'Bring food, and pay the family for lost trade',
        'There is a basket on the step each morning. On the last day the baker comes out and bakes for the whole street, and will not be stopped.',
        { solidarity: 3, sanitation: 2, treasury: -0.2 },
        'Any house shut up for sickness shall be brought food and paid its lost wages by the city.',
      ),
      choice(
        'Shorten it to ten days',
        'They are thinner and out sooner. It is probably long enough. You read about it for a month, to be sure.',
        { jobsPct: 1, solidarity: 1, sanitation: -4 },
        'Anyone sick with a catching illness must stay at home for ten days, and no longer.',
      ),
      choice(
        'Three weeks is three weeks',
        'The sickness stops at that door. The bakery does not open again. {person} knows forty tunes by the end of it.',
        { sanitation: 3, safety: 1, solidarity: -4 },
      ),
    ],
  ),
  lived(
    'the-spotted-man', 'quarantine', -1,
    'The Spotted Man Buys Onions',
    'A man covered from head to foot in spots is walking through the market in {district}. Under your law nobody may tell him to stay at home. A wide circle has opened up around him, and it moves when he moves. He seems to think it is respect.',
    [
      choice(
        'Let him buy his onions',
        'It is a free city. Two weeks later quite a few people in it are freely covered in spots.',
        { politicalCapital: 1, jobsPct: 1, sanitation: -7 },
      ),
      choice(
        'Ask him nicely, and send the onions round',
        'He had no idea. He is mortified. He goes home and writes fifty notes of apology, which nobody is quite willing to touch.',
        { solidarity: 2, sanitation: 1, treasury: -0.05, legitimacy: -1 },
        'No one may be shut up for sickness by force, but anyone who chooses to stay home shall have food brought to the door.',
      ),
      choice(
        'Let each market set its own rule',
        'One market puts a man with a stick at the gate. Another puts up a sign that says Spots Welcome. It takes all sorts, for a short while.',
        { publicSphere: 2, sanitation: 1, exclusion: 4 },
        'Every shop, church and market may decide for itself whether to let in the sick.',
      ),
    ],
  ),
  lived(
    'the-kettle-never-empty', 'safe-food', 1,
    'The Kettle That Is Never Empty',
    'A woman sells pepper pot soup from a kettle in {district}. Your food inspector has discovered that nobody alive has ever seen the bottom of it. That, she says, is the recipe. His report is a single word, Horror. He has also had two bowls.',
    [
      choice(
        'Scrub the kettle, like everyone else’s',
        'It shines. The soup is safe. It tastes, people say carefully, very clean. She begins again, from day one.',
        { sanitation: 3, legitimacy: 1, solidarity: -4 },
      ),
      choice(
        'Test the soup, not the kettle',
        'No one has ever fallen ill from it. No one can explain that. She is given a certificate, and hangs it where the steam will get it.',
        { solidarity: 2, jobsPct: 1, sanitation: -1, treasury: -0.05 },
        'Food shall be judged by whether it makes people ill, and any seller who does so must close.',
      ),
      choice(
        'Give street sellers clean water and a fire of their own',
        'There is a row of them now, with a pump. Her line is still the longest. The kettle, she says, is being rinsed. She does not say how often.',
        { sanitation: 2, jobsPct: 2, treasury: -0.15 },
        'The city shall build clean market stalls with water and fire, free to anyone who sells food.',
      ),
    ],
  ),
  lived(
    'the-extra-in-the-milk', 'safe-food', -1,
    'No Charge for the Chalk',
    '{person} let a jug of milk stand overnight in {district}, and in the morning there was a neat layer of chalk at the bottom. No rule forbids it now. The milkman was not embarrassed. That is extra, he said. He does not charge for it.',
    [
      choice(
        'Let buyers find an honest milkman',
        'Those with the time and money do. The honest milkman moves to a better street. The other one gets everybody else.',
        { jobsPct: 1, politicalCapital: 1, exclusion: 4 },
      ),
      choice(
        'Make sellers say what is in it',
        'The new label reads, Milk, Mostly. Sales fall. The chalk goes back to the schools.',
        { publicSphere: 3, sanitation: 2, politicalCapital: -1 },
        'Anyone may sell any food, but they must say truthfully what is in it.',
      ),
      choice(
        'Inspect every dairy',
        'The milk is milk. Four dairies close, and a cup costs a little more. Fewer small coffins are ordered in {district} that year, and the carpenter is the first to notice.',
        { sanitation: 4, treasury: -0.15, jobsPct: -1 },
        'All milk and meat must be inspected before it is sold, and anyone who sells bad food shall lose their shop.',
      ),
    ],
  ),
  lived(
    'the-bakery-with-no-bread', 'temperance', 1,
    'The Bakery With No Bread',
    'There is a bakery in {district} with a line out of the door until two in the morning. It has not sold a loaf since March. Your law against drink has turned it into the friendliest place in the neighborhood. {person} went in for rolls, and came home at midnight, singing.',
    [
      choice(
        'Raid it',
        'Behind the flour sacks there are fourteen barrels and a judge. The next day a second bakery opens. The city has never had so many bakeries, or so little toast.',
        { legitimacy: 1, sanitation: 1, safety: -3, treasury: -0.05 },
      ),
      choice(
        'Allow beer and cider, but nothing stronger',
        'The bakery comes out from behind the bakery. Half the city calls you a hypocrite, and the other half buys you a small one.',
        { solidarity: 2, safety: 1, legitimacy: -3 },
        'Strong spirits are banned, but beer and cider may be sold until ten at night.',
      ),
      choice(
        'Let it be sold openly, and tax it',
        'It pays for a hospital wing. In the wing there are some people who would not have been there if you had held firm.',
        { treasury: 0.25, safety: 1, sanitation: -4 },
        'Drink may be sold by anyone with a license, and it shall be taxed to pay for hospitals.',
      ),
    ],
  ),
  lived(
    'quiet-on-payday', 'temperance', 1,
    'Quiet on Payday',
    'It is payday in {district}, and {person}’s house is quiet. Last year at this hour there would have been shouting. The wages are on the table, all of them. Next door, the man who kept the tavern is selling his chairs, one by one, to feed four children of his own.',
    [
      choice(
        'Hold the ban, and find him other work',
        'He opens a coffeehouse with the chairs that are left. It takes him a year to stop saying, The usual?',
        { solidarity: 2, safety: 2, treasury: -0.1 },
        'Drink is banned, and the city shall help every tavern keeper start another trade.',
      ),
      choice(
        'Hold the ban',
        'The chairs are sold. The house next door is quiet too now, but it is a different kind of quiet.',
        { safety: 3, sanitation: 2, jobsPct: -3 },
      ),
      choice(
        'Let families bar one person from the taverns',
        'A wife may write a name on a list. Nobody else’s supper is spoiled. It is all rather public, and the list is very long.',
        { safety: 1, jobsPct: 1, solidarity: -3 },
        'Taverns may open, but no one may serve a person whose own family has asked them not to.',
      ),
    ],
  ),
  lived(
    'nine-taverns', 'temperance', -1,
    'One for Every Day, and Two for Sunday',
    'Since your law freed the trade, there are nine places to get drunk on a single corner in {district}. {person} says that makes one for each day of the week and two to spare. The hospital on the next corner has asked if it might be moved, or else made larger.',
    [
      choice(
        'Leave people to their own thirst',
        'The corner is loud and rich, and has the best fiddlers in the city. {person} keeps a bucket by the front steps now, and does not wish to talk about it.',
        { jobsPct: 3, treasury: 0.1, safety: -5 },
      ),
      choice(
        'No more than two to a street',
        'Seven shut. The two that are left hold an enormous party, once, and then have to become respectable.',
        { safety: 3, solidarity: 1, jobsPct: -3 },
        'Drink is legal, but there may be no more than two drinking places on any street.',
      ),
      choice(
        'Tax it and build the hospital a new wing',
        'It is named for the corner. People toast it.',
        { sanitation: 3, treasury: 0.05, safety: -3 },
        'Drink, tobacco and drugs are legal, and shall be taxed to treat the people they harm.',
      ),
    ],
  ),
  lived(
    'the-goose-has-the-lawn', 'parks', 1,
    'The Goose Takes No Side',
    'Everyone in {district} loves the park you made. The old men want benches and checkers. The children want to kick a ball exactly where the benches are. {person} wants roses. For now the whole lawn is held by a single goose, and nobody has the courage to ask it anything.',
    [
      choice(
        'Let the neighbors draw the plan themselves',
        'It takes seventeen meetings. There is a corner for everybody, and a path that goes around the goose.',
        { publicSphere: 4, solidarity: 1, politicalCapital: -2 },
        'Every park shall be planned and looked after by the people who live around it.',
      ),
      choice(
        'Hire a gardener and post some rules',
        'It is beautiful. Keep off the grass, the sign says. The children stand and read it. The goose does not read.',
        { sanitation: 3, housingQuality: 2, solidarity: -3, treasury: -0.1 },
      ),
      choice(
        'Leave it wild',
        'The grass grows to your waist. There are foxes, and forts, and one lost checkerboard. Somebody’s rent goes up because of the view.',
        { sanitation: 2, solidarity: 1, landRent: 4 },
      ),
    ],
  ),
  lived(
    'the-last-big-tree', 'parks', -1,
    'Down When the Tree Is',
    'The last big tree in {district} is to be cut for a row of houses, as your law allows. {person} has climbed it with a blanket and a bag of apples, and will come down, {person} says, when the tree does. The families who are waiting for the houses are standing underneath. They have brought some more apples.',
    [
      choice(
        'Build around the tree',
        'There are five houses instead of six. The sixth family is very decent about it. The tree puts a branch through somebody’s window, as though to say hello.',
        { solidarity: 2, sanitation: 1, housingQuality: 1, populationPct: -1 },
        'Green land may be built on, but no tree older than fifty years may be cut down.',
      ),
      choice(
        'Cut it down; people need homes',
        'It takes four hours, and then there is a great deal of sky. The sixth family makes a table out of it. It is a fine table.',
        { housingQuality: 3, landRent: -2, solidarity: -5 },
      ),
      choice(
        'Cut it, and plant ten more',
        'They are ten sticks with labels on. {person} waters them every night, glaring at you in between.',
        { housingQuality: 3, sanitation: 1, treasury: -0.1, solidarity: -3 },
        'Whoever cuts down a tree must plant ten, and care for them for ten years.',
      ),
    ],
  ),

  // Rights
  lived(
    'the-cold-soup', 'equal-treatment', 1,
    'They Have Ordered Dessert',
    'Every eating house must now serve everyone. When a family came in that had always been turned away, a house in {district} gave them the table by the drafty door, forgot them for an hour and brought the soup cold. No rule was broken. The family has ordered dessert, and means to finish it.',
    [
      choice(
        'Send people to eat there and write down what they see',
        'Two diners, two tables, two bowls of soup, one thermometer. The report is very dull, and the owner cannot answer a line of it.',
        { exclusion: -4, publicSphere: 2, treasury: -0.08, politicalCapital: -1 },
        'No one may be refused or served worse because of race, faith or where they come from, and the city shall send people to check.',
      ),
      choice(
        'Sit down with them',
        'Your soup is hot. You send it back. You say you will have what they had. The whole room goes quiet, and then it goes on being quiet.',
        { exclusion: -3, legitimacy: 2, politicalCapital: -3 },
      ),
      choice(
        'Give it time; the door is open now',
        'They come back the next month, and the next. In the third year a young waiter brings the soup hot, without thinking, and the grandmother looks at it for a while.',
        { exclusion: -1, politicalCapital: 1, anomie: 1 },
      ),
    ],
  ),
  lived(
    'the-rope-through-the-market', 'equal-treatment', -1,
    'The Rope Through the Market',
    'A rope now runs down the middle of the market in {district}, to keep people apart, as your law demands. All the eggs are on one side, and all the pans are on the other. {person} has noticed two old friends. They have set their stools against the rope, one on each side, and are playing checkers underneath it.',
    [
      choice(
        'Take down the rope',
        'It is a very long rope. For years afterward people in {district} tie up boats, parcels and dogs with it, and tell you what it used to be.',
        { exclusion: -4, solidarity: 2, politicalCapital: -4 },
        'No one in the city may be kept apart, barred or marked out because of race, faith or where they come from.',
      ),
      choice(
        'Leave the rope and stop guarding it',
        'It sags. By summer children are using it to skip. It is still there, though, and everybody knows which side they are supposed to be on.',
        { exclusion: -1, solidarity: 1, legitimacy: -3 },
      ),
      choice(
        'Enforce it',
        'The checkers are swept up by a man who will not look at either of them. The next day there are thirty pairs of stools along the rope.',
        { politicalCapital: 2, exclusion: 8, publicSphere: 2 },
      ),
    ],
  ),
  lived(
    'the-first-ballot', 'voting', 1,
    'The Best Coat',
    'Under your law {person} of {district} may vote today, for the first time. {person} brushed the best coat, and practiced folding the paper. At the door a man says there is one small thing. He asks {person} to read a page of law aloud. He has not asked anyone else.',
    [
      choice(
        'Ban tests at the door',
        '{person} walks in and is a long time behind the curtain. Outside, the man folds up his page, and finds that everyone is looking at him.',
        { exclusion: -4, publicSphere: 3, politicalCapital: -2 },
        'Every grown person may vote, and no one may be tested, charged or questioned at the door.',
      ),
      choice(
        'Give the page to everyone in line',
        'The mayor’s cousin cannot get past the word heretofore. By noon it has been agreed that nobody needs to read the page.',
        { legitimacy: 3, publicSphere: 2, politicalCapital: -1, anomie: 1 },
      ),
      choice(
        'Offer reading lessons for the next one',
        '{person} does not vote today. {person} comes to every class, sits at the front, and learns the page by heart, out of spite.',
        { learning: 3, politicalCapital: 1, exclusion: 4 },
        'Anyone who can read may vote, and the city shall teach anyone who cannot.',
      ),
    ],
  ),
  lived(
    'sunday-best-across-the-road', 'voting', -1,
    'The Crowd Across the Road',
    'The voting house in {district} is very quiet. Forty-one people have come. Your law keeps the rest away. But the rest have come too. Two hundred of them are standing across the road in their best clothes, {person} among them. They are not saying anything. They are watching who goes in.',
    [
      choice(
        'Open the doors to them',
        'They cross the road. It takes until midnight to count the papers, and several people are surprised by the result, including you.',
        { publicSphere: 5, exclusion: -3, politicalCapital: -4 },
        'Every grown person who lives in the city may vote.',
      ),
      choice(
        'Give them a council that may advise you',
        'They elect it by a show of hands in the street. It has no power whatever, and it is better attended than yours.',
        { publicSphere: 3, legitimacy: 1, exclusion: -1, politicalCapital: -1 },
        'Those who may not vote shall choose a council of their own, and the Steward must hear it.',
      ),
      choice(
        'Ask them to go home',
        'They go. The forty-one hurry past the place where they had been standing, as if they were there still.',
        { politicalCapital: 2, safety: 1, legitimacy: -7 },
      ),
    ],
  ),
  lived(
    'tulip-street-before-breakfast', 'womens-rights', 1,
    'Tulip Street, Before Breakfast',
    'Women may vote now, because of your law. On Tulip Street in {district}, a widow got up at four so that she would be the very first. Her neighbor had got up at three. They have been sitting on the steps of the voting house together since then, sharing a shawl and not discussing it.',
    [
      choice(
        'Open the doors early',
        'They go in arm in arm, so that nobody can ever say. One of them votes for the other’s least favorite man, and tells her on the way home.',
        { exclusion: -3, publicSphere: 3, politicalCapital: -2 },
        'Women may vote in every election and stand for every office, on the same terms as men.',
      ),
      choice(
        'Ask them to stand for office',
        'They both do. They split the vote, and a man called Horace gets in. The next time, they toss a coin first.',
        { publicSphere: 4, exclusion: -1, solidarity: -1, politicalCapital: -1 },
      ),
      choice(
        'Give them a room apart, away from the crowd',
        'It has a carpet and a vase. No one shoves them or spits near them. No one argues with them either, and they notice that.',
        { safety: 2, politicalCapital: 1, publicSphere: -1 },
      ),
    ],
    [1682, 1940],
  ),
  lived(
    'her-name-over-the-door', 'womens-rights', 1,
    'Her Name Over the Door',
    'A widow in {district} has taken down her husband’s name from over the shop, and painted up her own. Your law says she may. Trade has never been better. Now her brother-in-law has arrived with a ladder of his own, and says that by custom the shop is his.',
    [
      choice(
        'Take away his ladder',
        'She uses it to paint the letters larger. Four other women on the street have asked to borrow the brush.',
        { exclusion: -3, ownership: 2, politicalCapital: -2 },
        'A woman may own, inherit and run any house or business in her own name, and no relative may take it from her.',
      ),
      choice(
        'Let a judge hear them both',
        'It takes a year. The judge finds for her. He also asks whether her husband knew how good she was at this. She says that he was the one who told her.',
        { legitimacy: 3, exclusion: -1, treasury: -0.05, jobsPct: -1 },
      ),
      choice(
        'Split the shop down the middle',
        'There is now a line on the floor. Her half has a crowd in it. His half has the ladder.',
        { politicalCapital: 1, ownership: 1, exclusion: 3 },
      ),
    ],
  ),
  lived(
    'nobody-named-samuel', 'womens-rights', -1,
    'There Is No Samuel',
    'Women may not sign for money anymore. So in one street in {district} every account, lease and letter now belongs to a man named Samuel. He is prompt, polite and has nine different handwritings. The bank would dearly like to meet him. {person} says that he is traveling.',
    [
      choice(
        'Let women sign their own names',
        'Samuel is given a very fine funeral. Twelve women do the eulogy. There is not a dry eye, or a straight face, in the house.',
        { exclusion: -4, ownership: 2, politicalCapital: -3 },
        'Women may sign contracts, own property and keep their own wages, the same as men.',
      ),
      choice(
        'Leave Samuel alone',
        'He goes on to become the city’s most trusted businessman. He is asked to run for office. He sends his regrets.',
        { jobsPct: 2, solidarity: 1, legitimacy: -4 },
      ),
      choice(
        'Demand to see him',
        'On the day, a dozen men arrive, all named Samuel, all somebody’s brother. The street is searched, and the shops are dark for a month.',
        { politicalCapital: 1, legitimacy: 1, exclusion: 7 },
      ),
    ],
  ),
  lived(
    'three-soups', 'newcomers', 1,
    'Three Soups on One Stove',
    'Your law made room for newcomers, and in {district} that means three families to a kitchen. There are three soups on one stove and nobody shares a word of language. {person} lives upstairs. {person} complains about the noise every day, and has now been fed every day too.',
    [
      choice(
        'Build more kitchens',
        'It is calmer. There is a door to shut. Some of them go on leaving the door open.',
        { housingQuality: 3, solidarity: 1, treasury: -0.25 },
        'Newcomers are welcome, and the city shall give each family a home of its own for the first year.',
      ),
      choice(
        'Hold language lessons around the stove',
        'By spring everyone can say, That is burning, in four languages. {person} has learned some other phrases, which cannot be printed.',
        { learning: 2, solidarity: 2, treasury: -0.08, landRent: 1 },
        'The city shall teach newcomers its language for free, and teach theirs to anyone who asks.',
      ),
      choice(
        'Slow down until there is room',
        'The kitchen gets easier. There is a boat in the river, or a wagon on the road, that has been told to wait.',
        { housingQuality: 2, politicalCapital: 1, exclusion: 4 },
        'Newcomers may settle here only as fast as homes can be found for them.',
      ),
    ],
  ),
  lived(
    'the-same-trunk', 'newcomers', -1,
    'The Same Trunk',
    'The guard at the edge of {district} turns newcomers away, as your law tells him to. Today he stopped a small girl sitting on a trunk. It has a painted lid and a rope handle. There is one exactly like it in his mother’s attic. He has let the family sit down by his fire, and has sent to ask you what to do.',
    [
      choice(
        'Let them in',
        'He carries the trunk himself. The next day there are a hundred families at the gate, and the news about the guard has traveled ahead of the news about the law.',
        { populationPct: 2, exclusion: -3, politicalCapital: -3 },
        'Anyone may settle in the city who has a relative here, or a trade, or a small child.',
      ),
      choice(
        'Let them stay the winter',
        'In the spring somebody has to tell them. By then the girl is reading aloud to the guard’s mother, and nobody can be found who will.',
        { solidarity: 2, exclusion: -1, legitimacy: -3 },
      ),
      choice(
        'The law is the law',
        'He walks them back to the road, and gives them his coat. He asks to be moved to other duties. There is no shortage of beds in {district} this year, or of silence.',
        { politicalCapital: 2, landRent: -2, legitimacy: 1, solidarity: -5, exclusion: 4 },
      ),
    ],
  ),
  lived(
    'all-five-at-once', 'free-worship', 1,
    'All Five at Once',
    'There are now five houses of worship on one street in {district}, and your law protects every one. This week the great holy days of all five fell on the same morning, and all five sang. {person} says that heaven must be deciding who started it.',
    [
      choice(
        'Let them sing',
        'By the third hymn two of them have slipped into the same key by accident. Nobody admits that it was beautiful.',
        { solidarity: 2, publicSphere: 2, housingQuality: -1, anomie: 1 },
      ),
      choice(
        'Ask the five to agree on a timetable',
        'They meet weekly for a year. No timetable is ever agreed. There are, however, four mixed chess partnerships and one engagement.',
        { publicSphere: 4, solidarity: 1, politicalCapital: -2 },
        'Every faith may worship freely, and the leaders of all the faiths shall meet each month to settle quarrels.',
      ),
      choice(
        'No loud worship before eight',
        'The street sleeps later. All five congregations, for the first time ever, are united. They are united against you.',
        { housingQuality: 2, solidarity: 1, legitimacy: -4 },
        'Every faith is free, but no bell, drum, horn or choir may be heard in the street before eight in the morning.',
      ),
    ],
  ),
  lived(
    'the-aunt-in-the-front-row', 'free-worship', -1,
    'The Aunt in the Front Row',
    'The constable has found a forbidden prayer meeting in a cellar in {district}. He knocked, he drew himself up, he opened the door. His aunt is in the front row. She moved over a little and patted the seat beside her.',
    [
      choice(
        'Tell him he saw nothing',
        'He sits down for a minute, to be polite. It is not his faith. He goes back up the stairs humming, and puts, Cellar, empty, in the book.',
        { solidarity: 2, exclusion: -1, legitimacy: -4 },
      ),
      choice(
        'Let small meetings be, if they are quiet',
        'The cellar fills up. It is legal now, and it is still a cellar.',
        { exclusion: -2, politicalCapital: -1, publicSphere: 1 },
        'One faith is the faith of the city, but others may worship indoors, in private, without being disturbed.',
      ),
      choice(
        'Free every faith',
        'They come up the stairs into the daylight, blinking. The constable’s aunt has him carry the chairs.',
        { exclusion: -4, publicSphere: 3, politicalCapital: -4 },
        'Every person may worship as they choose, or not at all, and no faith may be favored.',
      ),
    ],
  ),
  lived(
    'you-as-a-turnip', 'free-speech', 1,
    'You, as a Turnip',
    'A print shop in {district} is selling a drawing of you. It has your hat, your expression and the body of a turnip. It is cruel. It is also, everyone agrees, extremely like you. It has sold out twice. Your own law protects it.',
    [
      choice(
        'Buy one and hang it in your office',
        'People come in to be angry with you, and see it, and lose their place. The artist is furious, and draws you as a potato.',
        { legitimacy: 3, publicSphere: 2, politicalCapital: -1, anomie: 1 },
      ),
      choice(
        'Print an answer of your own',
        'It is sixteen pages long, and correct on every point. It does not sell out.',
        { publicSphere: 3, politicalCapital: 1, legitimacy: -3, treasury: -0.03 },
      ),
      choice(
        'Allow anything but lies about people',
        'The lawyers spend a year on whether you are, in some sense, a turnip. Meanwhile a family who really had been lied about gets its good name back.',
        { exclusion: -1, solidarity: 1, publicSphere: -4 },
        'Anyone may print what they like, but whoever prints a lie that harms a person must print the truth in letters twice as large.',
      ),
    ],
  ),
  lived(
    'the-white-square', 'free-speech', -1,
    'The White Square',
    'Your censor cut one piece out of the news sheet in {district}. The printer left the space blank. It is now the best-selling page the printer has ever made. People are writing in the white square and passing it on. {person} got one with nine different handwritings on it.',
    [
      choice(
        'Let the article run',
        'It was about drains. It was rather boring. Everyone reads it four times, looking for the part you had been afraid of.',
        { publicSphere: 4, legitimacy: 1, politicalCapital: -3 },
        'Anyone may print and say what they think, and no one may be punished for it.',
      ),
      choice(
        'Ban blank spaces too',
        'The next sheet is full, edge to edge, of recipes for humble pie.',
        { politicalCapital: 2, safety: 1, publicSphere: -7 },
      ),
      choice(
        'Read what people have written in the squares',
        'It is mostly about drains. There is one about you, in a child’s hand, that you fold up and keep.',
        { legitimacy: 3, publicSphere: 2, anomie: 1, politicalCapital: -1 },
        'Papers may still be read before printing, but anyone may post a complaint on City Hall’s own wall without a name.',
      ),
    ],
  ),
  lived(
    'sitting-on-her-steps', 'freedom-from-bondage', 1,
    'Sitting on Her Steps',
    'Your law says that no one in this city can be owned. A woman in {district} was free the moment she crossed the river, and has a room, a stove and a cat. Tonight men with papers have come to take her back. They cannot get to the door. The steps are full of her neighbors, and every one of them has brought a frying pan.',
    [
      choice(
        'Go and sit on the steps',
        'Somebody hands you a pan. The men with papers stay until two, and go away. In the morning she makes breakfast for thirty-four, and says that she will not be moving.',
        { exclusion: -4, solidarity: 3, politicalCapital: -4 },
        'Whoever sets foot in this city is free, and anyone who tries to carry a person into bondage shall go to jail.',
      ),
      choice(
        'Send the watch to guard the street, every night',
        'It is quiet. She learns the guards’ names. She sleeps with her shoes on for a year all the same.',
        { safety: 3, exclusion: -2, treasury: -0.15, legitimacy: -1 },
      ),
      choice(
        'Take the men to court, with her as the witness',
        'She speaks for an hour, to a full room, and does not look down once. Their papers turn out to have another woman’s name on them.',
        { publicSphere: 4, exclusion: -3, politicalCapital: -2, anomie: 3 },
        'No one may be taken from the city as a slave without a jury trial, and the accused may speak in their own defense.',
      ),
    ],
    [1682, 1865],
  ),
  lived(
    'papers-in-the-drawer', 'freedom-from-bondage', 1,
    'Papers in the Drawer',
    'A cook in a fine house in {district} has not been paid in two years. The family keeps her papers locked in a drawer. She has heard about your law from a scrap of newspaper around some fish. At the market she asks {person} how you say, in this language, I am leaving.',
    [
      choice(
        'Send someone with her to open the drawer',
        'She takes her papers and her good knife. At the door she turns and says the sentence, slowly, in full. {person} taught her well.',
        { exclusion: -4, safety: 1, politicalCapital: -2 },
        'No one may hold back a worker’s pay or papers, and whoever does so shall pay them double and go to jail.',
      ),
      choice(
        'Print the law in every language and wrap fish in it',
        'Fishmongers are pleased to help. Within a month, fifteen people have walked out of fifteen kitchens.',
        { exclusion: -3, learning: 1, treasury: -0.06, jobsPct: -1 },
        'Every worker must be told their rights in their own language, and each city market shall post them.',
      ),
      choice(
        'Open a house where people can go that night',
        'There are six beds and no sign on the door. The hardest thing, the cook says, was not leaving. It was not knowing where to stand afterward.',
        { solidarity: 2, exclusion: -2, treasury: -0.15 },
      ),
    ],
    [1866, 2050],
  ),
  lived(
    'nine-years-of-eggs', 'freedom-from-bondage', -1,
    'Nine Years of Eggs',
    'Your law allows one person to own another. A woman in {district} has been selling eggs on her one free afternoon for nine years, to buy herself. She had the full price in a stocking. Yesterday her owner raised it. She has come to City Hall herself, with the stocking, and set it on your desk.',
    [
      choice(
        'Fix the price, so that no one can raise it again',
        'She counts it out. The clerk writes, Paid in full, and his hand is not steady. She asks for two copies. She is already saving again. She has a son.',
        { exclusion: -2, solidarity: 1, politicalCapital: -2 },
        'Any enslaved person may buy their freedom at a fixed price, and no owner may refuse or raise it.',
      ),
      choice(
        'End it, for her and for everyone',
        'She picks up the stocking and takes it home, full. That night there are lights in windows that have never been allowed a light. Several rich men stop speaking to you, and you find that it is restful.',
        { exclusion: -6, publicSphere: 3, jobsPct: -3, politicalCapital: -5 },
        'No person in this city may be owned by another. All who are enslaved are free from today.',
      ),
      choice(
        'Free her yourself and leave the law',
        'She thanks you, and does not smile. By the next afternoon there are sixty people standing outside, each with a stocking.',
        { exclusion: -1, legitimacy: -5, treasury: -0.05, politicalCapital: 1 },
      ),
    ],
    [1682, 1865],
  ),
  lived(
    'the-note-in-the-seam', 'freedom-from-bondage', -1,
    'The Note in the Seam',
    'Your law lets people be held to work without pay. {person} bought a cheap shirt in {district} and felt something stiff in the seam. It was a note, folded very small. It says, I made this and was not paid. My name is, and then a name, and then, please say it.',
    [
      choice(
        'Say it, in public, and end forced work',
        'You read the name from the steps of City Hall. Nine days later a thin man at the back of a crowd hears that his name was read, and sits down on the curb.',
        { exclusion: -5, legitimacy: 2, jobsPct: -3, politicalCapital: -4 },
        'No one may be made to work without pay, for debt, for punishment or for any other reason.',
      ),
      choice(
        'Require that everyone held to work be paid',
        'It is not much. It is counted out on Fridays, through a window. The shirts cost more, and the notes stop, or are better hidden.',
        { exclusion: -2, jobsPct: -1, treasury: -0.08 },
        'Anyone made to work for the city or its prisons must be paid the same wage as a free worker.',
      ),
      choice(
        'Leave the law, and have the shops check their shirts',
        'They check every seam for notes. They are very thorough. It is not quite what {person} had hoped they would look for.',
        { jobsPct: 2, politicalCapital: 1, legitimacy: -7 },
      ),
    ],
    [1866, 2050],
  ),
  lived(
    'the-path-through-the-beans', 'lenape-rights', 1,
    'The Path Through the Beans',
    'An old Lenape path runs straight through {person}’s garden in {district}, and your law has opened it again. The first family to walk it stopped halfway. The grandmother looked over the vegetables, and remarked that the beans were in the wrong place. {person} was annoyed for a week, and then moved the beans.',
    [
      choice(
        'Mark every old path and keep them open',
        'You learn that half the city’s crooked streets were paths already. They had been going somewhere all this time.',
        { exclusion: -3, learning: 1, politicalCapital: -2 },
        'Every old Lenape path and burial place shall be marked and kept open, and no one may build across it.',
      ),
      choice(
        'Pay the gardeners, and move the path to the edge',
        'Both sides agree to it. The grandmother walks the long way around, with excellent manners and a sharp eye on the squash.',
        { solidarity: 1, treasury: -0.08, exclusion: -1 },
      ),
      choice(
        'Return the land by the water as well',
        'There is a feast. The beans are superb. A number of people with large houses begin to look up the history of the ground they stand on.',
        { exclusion: -4, solidarity: 1, politicalCapital: -3, landRent: 3 },
        'Land taken from the Lenape without a fair treaty shall be given back, or paid for at its full price today.',
      ),
    ],
  ),
  lived(
    'the-empty-map', 'lenape-rights', -1,
    'The Map That Said Empty',
    'Your mapmaker has drawn the land around {district} that the law has taken, and has written Empty across it. A Lenape woman has come into his office. She puts her finger on a creek and says its name. Then the next. Then the hill, and who is buried there. He has been writing since breakfast, and has run out of ink.',
    [
      choice(
        'Give him more ink, and stop taking land',
        'It is the fullest map that anyone has ever seen. You could not fit a sale on it. She signs the corner, and he signs underneath.',
        { exclusion: -4, learning: 1, landRent: 3, politicalCapital: -3 },
        'No more Lenape land may be taken, and every treaty with the Lenape shall be kept, word for word.',
      ),
      choice(
        'Print the names, but keep the land',
        'The names are lovely. People give them to streets and hotels. She sees one on a sign and stands in front of it for some time.',
        { learning: 2, jobsPct: 1, exclusion: 4 },
      ),
      choice(
        'Pay a full price for every acre',
        'Her council talks for nine days. They sell some, and not the hill. This time it is written in both languages, and both sides keep a copy.',
        { exclusion: -2, publicSphere: 1, treasury: -0.3 },
        'No Lenape land may be taken without the full consent of the Lenape and a fair price, set down in both languages.',
      ),
    ],
  ),

  // Order
  lived(
    'the-same-boy-six-times', 'patrols', 1,
    'The Same Boy, Six Times',
    'The new patrols in {district} caught the man who had been robbing {person}’s shop. They also stopped the same boy six times in one week, on his way to work. He has done nothing. He has lost the job, for being late. {person} is grateful, and is his uncle’s best friend.',
    [
      choice(
        'Stop no one without a reason, written down',
        'The books fill up with reasons. Some are good. Some of them, once written down, embarrass even the man who wrote them.',
        { exclusion: -3, legitimacy: 2, safety: -3 },
        'There shall be patrols in every district, but no one may be stopped or searched without a reason written down at the time.',
      ),
      choice(
        'Let the neighborhood choose its own patrol',
        'They choose a retired teacher with a very large umbrella. She knows the boy. She knows everyone. She was right about most of them.',
        { solidarity: 2, safety: 1, politicalCapital: -2 },
        'Each neighborhood shall choose its own patrol from among the people who live there.',
      ),
      choice(
        'Keep it as it is; the thefts have stopped',
        'They have. {person} no longer has to sit up all night. The boy takes the long way around now, and has stopped waving.',
        { safety: 3, politicalCapital: 1, exclusion: 7 },
      ),
    ],
  ),
  lived(
    'the-whistle-club', 'patrols', -1,
    'The Whistle Club',
    'With the patrols sent home, {person} has started a whistle club in {district}. If you hear one whistle, you come running with yours. So far they have chased off two thieves and one very large cat. Last night they caught a man climbing through a window, and sat on him. It was his own window.',
    [
      choice(
        'Give them training and a lantern',
        'They learn to ask first and sit second. The man with the window joins. He is good on ladders.',
        { solidarity: 3, safety: 1, treasury: -0.08 },
        'There shall be no police, but the city shall train and equip neighbors who agree to look after their own street.',
      ),
      choice(
        'Bring back a small patrol',
        'Four men, a wage and a rule book. People sleep better. The whistles go into a drawer, and so do some of the friendships.',
        { safety: 3, treasury: -0.15, solidarity: -3 },
        'The city shall have a small patrol, unarmed, which must live in the district that it serves.',
      ),
      choice(
        'Leave them to it',
        'It is the closest that {district} has ever been. There is a list of people whom they keep an eye on, and nobody will say who wrote it.',
        { solidarity: 2, politicalCapital: 1, exclusion: 4 },
      ),
    ],
  ),
  lived(
    'the-worthless-watch', 'harsh-punishment', 1,
    'The Worthless Watch',
    'You made the penalty for theft so heavy that a jury in {district} could not bring itself to use it. They looked at the thief, who is seventeen. Then they found, all twelve of them, that the gold watch he took was worth nothing at all. The owner of the watch would like a word with you.',
    [
      choice(
        'Let the jury’s answer stand',
        'By the end of the month juries have found horses, silver and a small boat to be worth nothing. It is a very good time to be shopping for insurance.',
        { solidarity: 1, exclusion: -1, safety: -4 },
      ),
      choice(
        'Make the penalty one that a jury could live with',
        'The next thief is found guilty in four minutes. He works it off in six months, for the owner of a watch.',
        { safety: 3, legitimacy: 2, politicalCapital: -3 },
        'A thief must repay twice what was taken, by labor if need be, and shall not be jailed for more than a year.',
      ),
      choice(
        'Take such cases away from juries',
        'Your judges can tell the price of a watch to the penny. Thefts fall. So does the number of people who will come forward to say what they saw.',
        { safety: 3, politicalCapital: 1, legitimacy: -5 },
        'Theft shall be tried by a judge alone, and the full punishment must be given every time.',
      ),
    ],
  ),
  lived(
    'the-burglar-hangs-the-door', 'harsh-punishment', -1,
    'He Is a Very Good Carpenter',
    'Under your law the man who broke into {person}’s house in {district} was not sent to jail. He must put it right. He has hung a new door, mended the window and, without being asked, fixed the squeak on the stairs. The work is beautiful. {person} still does not sleep.',
    [
      choice(
        'Let {person} decide when it is finished',
        'It is finished in the spring. On the last day {person} asks him why he chose this house. He tells the truth. After that, some nights are better.',
        { solidarity: 2, anomie: -2, safety: -1 },
        'A person who does harm must repair it, and it is the one who was harmed who says when the debt is paid.',
      ),
      choice(
        'He should fix doors for other people, and stay away from this one',
        '{person} never has to see him again. A widow across town has the best hinges in the city, and has no idea why.',
        { anomie: -3, housingQuality: 1, solidarity: -1 },
        'Those who steal shall work for the city, mending homes, but may never go near the people they harmed.',
      ),
      choice(
        'Some things need a locked door',
        'He serves a year. {person} sleeps. The stairs begin to squeak again, and he comes out with fewer tools than he went in with.',
        { safety: 2, politicalCapital: 1, exclusion: 4 },
        'Anyone who breaks into a home shall go to prison for a year.',
      ),
    ],
  ),
  lived(
    'eleven-days-on-a-ladder', 'fair-courts', 1,
    'Eleven Days on a Ladder',
    'Everyone gets a lawyer and a full hearing now. The court in {district} has spent eleven days on the matter of a borrowed ladder. The ladder has two lawyers. Behind it, sixty more cases are waiting, and one of those is a man in a cell who did not do it.',
    [
      choice(
        'Hire more judges and lawyers',
        'The man is out by Friday. The ladder goes to appeal.',
        { exclusion: -2, legitimacy: 3, treasury: -0.3 },
        'Everyone accused of a crime shall have a free lawyer and a trial within thirty days.',
      ),
      choice(
        'Send ladders to a neighbor, and cells to a judge',
        'A retired sea captain hears all the small quarrels now, on Tuesdays, over biscuits. He settles the ladder in nine minutes. Both sides are equally cross.',
        { solidarity: 2, legitimacy: 1, politicalCapital: -2 },
        'Small quarrels shall be settled in one day by a respected neighbor, so that the courts are free for serious crimes.',
      ),
      choice(
        'Everyone waits their turn',
        'It is perfectly fair. The man in the cell has learned to play the spoons. His lawyer visits him, and is very sorry.',
        { politicalCapital: 1, treasury: 0.05, anomie: 4 },
      ),
    ],
  ),
  lived(
    'the-four-minute-trial', 'fair-courts', -1,
    'The Four-Minute Trial',
    'With no lawyers to slow it down, a trial in {district} now takes four minutes. This morning {person}’s cousin was found guilty in three and a half. The judge had the wrong man. He had the right name, the right street and the wrong man. It says so on the paper, now that somebody has read it.',
    [
      choice(
        'Let him go, and let every sentence be looked at twice',
        'A second judge reads each case that night, by lamplight. Out of a hundred he sends back eight. No one had been going to tell you about the eight.',
        { exclusion: -3, legitimacy: 1, treasury: -0.12 },
        'Trials may be quick, but no one may be punished until a second judge has read the case.',
      ),
      choice(
        'Let him go, and keep the courts quick',
        'The cousin is home for supper. You put it down to a clerk. The streets are orderly, and the cells are full, mostly of the right people.',
        { safety: 2, politicalCapital: 1, legitimacy: -5 },
      ),
      choice(
        'Bring back juries',
        'Twelve people from {district} sit down and ask the cousin what his name is, and then who he is. It takes them an hour, and it turns out to be time well spent.',
        { publicSphere: 3, exclusion: -2, safety: -3, politicalCapital: -2 },
        'Every person accused shall have a jury of twelve neighbors and may speak in their own defense.',
      ),
    ],
  ),
  lived(
    'a-harpoon-in-the-box', 'weapon-limits', 1,
    'Also One Harpoon',
    'Your law asked {district} to hand in its weapons, no questions asked. The box by the door has taken in ninety guns, two swords and a harpoon. An old woman at the end of the lane has kept hers, and says so to anyone who asks. The nearest patrol, she says, is fifty minutes away. She has timed it.',
    [
      choice(
        'Let her keep it, if she registers it',
        'She fills in the form in capital letters. Under Purpose, she writes, None of yours. It is accepted.',
        { safety: 1, legitimacy: 2, politicalCapital: -1 },
        'Anyone who wishes to keep a gun must register it and show that they can use it safely.',
      ),
      choice(
        'Collect them all',
        'It takes four men and an apology. There are fewer funerals in {district} that year. She sits facing her front door in the evenings.',
        { safety: 3, legitimacy: -4, solidarity: -1 },
      ),
      choice(
        'Bring the patrol nearer',
        'It is nine minutes now. She times it, twice, by pretending to scream. She hands in the gun and asks for a receipt.',
        { safety: 3, solidarity: 1, treasury: -0.2 },
        'Guns are not allowed in the city, and help must be able to reach every home within ten minutes.',
      ),
    ],
  ),
  lived(
    'the-wedding-salute', 'weapon-limits', -1,
    'The Wedding Salute',
    'Everybody in {district} may carry arms now, and at a wedding on Saturday everybody did. When the couple came out, the guests all fired one happy shot into the sky. The sky gave the shots back. Seventeen roofs leak. There is a hole in a small boy’s hat, with the small boy still in it.',
    [
      choice(
        'No shooting within the city, except to save a life',
        'At the next wedding they bang pots. It is much louder. The boy keeps the hat for the rest of a long life.',
        { safety: 3, solidarity: 1, politicalCapital: -2 },
        'Anyone may own a gun, but no one may fire it inside the city except to save a life.',
      ),
      choice(
        'Teach everyone to handle a gun',
        'There are classes in a field, with a very stern widow. Accidents fall by half. Arguments, though, have become extremely courteous.',
        { learning: 1, safety: 1, treasury: -0.1 },
        'Every person who carries a weapon must first take lessons and pass a test.',
      ),
      choice(
        'Free people make free noise',
        'The roofers have never been busier. {person} wears a pot to weddings.',
        { solidarity: 1, jobsPct: 1, politicalCapital: 1, safety: -7 },
      ),
    ],
  ),
  lived(
    'the-bread-is-in-jail', 'curfew', 1,
    'The Bread Is in Jail',
    'No one may be on the street at night, by your order. Bakers start work at two in the morning. The watch did its duty, and so the baker of {district} is in a cell, and his dough, which was arrested with him, is still rising. It has reached the lid.',
    [
      choice(
        'Give passes to people who work at night',
        'Bakers, midwives, nurses, lamplighters. It turns out that half of what makes the morning possible happens in the dark. There is also a brisk trade in borrowed passes.',
        { jobsPct: 1, legitimacy: 2, treasury: -0.05, safety: -1 },
        'No one may be out after ten at night without a pass, and anyone who works at night shall have one free.',
      ),
      choice(
        'Hold the curfew; eat yesterday’s bread',
        'The nights are very quiet. So are the breakfasts. The guards eat extremely well, once, when the dough comes through the bars.',
        { safety: 3, jobsPct: -3, solidarity: -1 },
      ),
      choice(
        'End the curfew',
        'The baker goes home, floury and forgiving. Some other people are out in the dark as well now, and they are not all bakers.',
        { jobsPct: 2, publicSphere: 3, safety: -5 },
        'Everyone may go where they please, at any hour.',
      ),
    ],
  ),
  lived(
    'above-the-fiddler', 'curfew', -1,
    'The Fiddler Discovers Freedom',
    'Your law did away with closing times. {person} has a new baby, and lives in {district}, above a fiddler who has discovered freedom. It is three in the morning. The fiddler knows one tune. The baby knows one tune. They are not the same tune.',
    [
      choice(
        'Quiet by midnight, but only indoors where people sleep',
        'The fiddler moves to the wharf, where his tune improves. The baby does not.',
        { housingQuality: 3, solidarity: 1, publicSphere: -3 },
        'Anyone may be out at any hour, but there shall be no loud noise after midnight near where people sleep.',
      ),
      choice(
        'Let them work it out',
        '{person} goes down at last, holding the baby. The fiddler plays it something slow. There is, briefly, peace in {district}, and everyone is afraid to move.',
        { solidarity: 2, politicalCapital: 1, housingQuality: -3 },
      ),
      choice(
        'Make a street for the night people',
        'All the fiddlers go there, and the oyster sellers, and people with no reason to go home. The rent on it doubles, and {person} can hear a clock.',
        { jobsPct: 2, housingQuality: 1, landRent: 4 },
        'One street in each district may stay open and loud all night, and every other street shall be quiet after ten.',
      ),
    ],
  ),
  lived(
    'the-neighbor-who-will-not-drill', 'defense', 1,
    'The Neighbor Who Will Not Drill',
    'Your law calls up everyone who can carry a gun. On the green in {district}, {person} is learning to march. One neighbor will not. His faith forbids it. He says that he will dig wells, carry the wounded and sit up with the dying. He will not hold a gun. Some of the others have stopped talking to him.',
    [
      choice(
        'Let him dig and carry',
        'When something does go wrong, he is the one still working at four in the morning. Two of the ones who had stopped talking to him are on his stretcher.',
        { solidarity: 2, exclusion: -2, safety: -1 },
        'Every grown person must serve in the defense of the city, but no one who objects for conscience’ sake shall be made to carry a weapon.',
      ),
      choice(
        'Everyone drills, or pays',
        'He pays, by selling his cow. The rich pay too, and do not notice it. {person} notices that.',
        { treasury: 0.15, safety: 1, exclusion: 4 },
        'Whoever will not serve in the militia must pay a tenth of what they own.',
      ),
      choice(
        'Make it a volunteer company',
        'Half of them go home at once. The half who stay are proud, and very good, and too few.',
        { solidarity: 2, legitimacy: 2, safety: -4 },
        'The city shall have a militia of volunteers only, and shall pay them fairly.',
      ),
    ],
  ),
  lived(
    'the-nest-in-the-cannon', 'defense', -1,
    'Three Eggs in the Cannon',
    'You sent the soldiers home. There is a wren’s nest in the last cannon by the river, with three eggs in it. This morning a strange ship dropped anchor in the fog off {district}, and has not answered a hail. Some people want the cannon cleared. {person} is standing in front of it.',
    [
      choice(
        'Row out and ask them what they want',
        'It is a very tense half hour. They have lost their bell, their map and most of their biscuits. They would like to know if this is Boston.',
        { legitimacy: 3, solidarity: 1, politicalCapital: -2, anomie: 1 },
      ),
      choice(
        'Clear the cannon, just in case',
        '{person} moves the nest to a hat. Nothing happens. The gun crew sleeps beside it for a month, and you find that you sleep better too, and are not proud of it.',
        { safety: 3, politicalCapital: 1, solidarity: -4 },
        'The city shall keep enough guns and trained people to guard the river, and no more.',
      ),
      choice(
        'Ring the bells and bring everyone to the bank',
        'Four thousand people stand in the fog with lanterns. Whoever was out there sees them all, and is polite. Nobody gets any work done until noon.',
        { solidarity: 3, safety: 1, jobsPct: -3 },
        'If danger comes, the whole city shall stand together unarmed and refuse to obey any invader.',
      ),
    ],
  ),
  lived(
    'which-verse', 'moral-codes', 1,
    'The Whistling Offense',
    '{person} has been fined for whistling in {district} on the holy day, against your law. {person} says that it was a hymn. The clerk says that it was not. The case turns on the second verse, and the whole court is now whistling it, very quietly, to see.',
    [
      choice(
        'It was a hymn; case dismissed',
        'The next week twenty people are caught whistling hymns, some of them at remarkable speed.',
        { solidarity: 2, legitimacy: 1, politicalCapital: -2 },
        'The holy day shall be kept quiet, but singing and whistling are not offenses.',
      ),
      choice(
        'A quiet day is a gift, and it needs keeping',
        '{person} pays. The day is truly still. You can hear the river from the market. Old people say how good it is. Young people do not say anything, as it is not allowed.',
        { anomie: -3, politicalCapital: 1, publicSphere: -5 },
      ),
      choice(
        'Let each street decide what is seemly',
        'One street bans whistling, dancing and red shoes. The next holds a dance in red shoes. The cobbler lives on the corner, and is having a very good year.',
        { publicSphere: 3, jobsPct: 1, solidarity: -3 },
        'Rules of dress and conduct shall be set by each street for itself, by a vote.',
      ),
    ],
  ),
  lived(
    'the-dance-next-door', 'moral-codes', -1,
    'The Dance Next Door',
    'The old rules on behavior are gone, and a dance hall has opened in {district} next door to a house of prayer. Each night the dancers are coming out just as the early worshippers are going in. They meet on the steps. Both sides are tired, and all of them think that the others look a little lost.',
    [
      choice(
        'Leave the steps to work on them',
        'Somebody holds a door. Somebody lends a coat. After a year they nod, and a few people have been known to switch sides, in both directions.',
        { solidarity: 2, publicSphere: 2, anomie: 4 },
      ),
      choice(
        'Move the dancing three streets off',
        'The prayers are peaceful. The dancers have to walk home farther, in worse shoes.',
        { anomie: -3, solidarity: 1, jobsPct: -1, publicSphere: -1 },
        'People may dance, dress and love as they please, but no dance hall may stand beside a house of worship.',
      ),
      choice(
        'Ask the two to share the building',
        'They split the rent and the piano. The floor is better for the dancing. The hymns, it is widely agreed, now swing a bit.',
        { solidarity: 3, housingQuality: 1, politicalCapital: -3 },
      ),
    ],
  ),

  // Government
  lived(
    'the-ham-on-the-desk', 'clean-government', 1,
    'One Ham, Declined',
    '{person} left a ham on the desk of a clerk in {district} who had been kind to a widow. Under your law it is a bribe. The clerk must write it down, weigh it and send it back. The form is nine pages long. The ham has been in the office since Tuesday, and there is now a whole corridor of clerks who can smell it.',
    [
      choice(
        'Give the ham to the poorhouse and shorten the form',
        'The form is one page now. Under Reason, most people simply write, Thank you.',
        { solidarity: 2, legitimacy: 2, politicalCapital: -1, treasury: -0.03 },
        'No one in office may keep a gift, but any gift of food shall go to the poor that same day.',
      ),
      choice(
        'Nine pages it is',
        'It is the most honest office in the country. It takes four months to get a chimney permit. Nobody can be bribed to make it faster, though several people try.',
        { legitimacy: 4, jobsPct: -3 },
      ),
      choice(
        'Allow small gifts, below the size of a ham',
        'Within a week the butchers of {district} are offering a new and slightly smaller ham.',
        { solidarity: 1, jobsPct: 1, legitimacy: -4 },
        'City workers may accept a gift if it is worth less than one day’s pay and they write it in a public book.',
      ),
    ],
  ),
  lived(
    'inspector-of-roofs', 'clean-government', -1,
    'The Inspector of Roofs',
    'Your friends may have the city’s jobs now. The new Inspector of Roofs in {district} is somebody’s nephew. He is afraid of heights. He has passed every roof in the district without leaving the pavement. He did, though, find coal for nine families last winter, when no one else would answer the door.',
    [
      choice(
        'Give the roofs to someone who can climb',
        'She is up there by noon, and she is shouting. The nine families ask who will see about their coal.',
        { housingQuality: 3, safety: 1, solidarity: -3, politicalCapital: -3 },
        'City jobs shall go only to those who pass a test of the work they are to do.',
      ),
      choice(
        'Move him to a job about coal',
        'He is wonderful at it. It is the first time in history that someone’s nephew has been put in the right chair. No one learns anything from this.',
        { solidarity: 2, legitimacy: -1, treasury: -0.08 },
      ),
      choice(
        'Leave him; friends keep the city running',
        'He brings in every vote on the street. A roof comes down on a Sunday, on an empty bed. He is very shaken, and passes it again.',
        { politicalCapital: 4, solidarity: 1, housingQuality: -5 },
      ),
    ],
  ),
  lived(
    'the-drain-and-the-bandstand', 'ward-power', 1,
    'They Know About the Drain',
    '{district} may spend its own money now. After six long meetings the neighbors have voted, by a large majority, to build a bandstand. There is a broken drain in the same street. They know about the drain, {person} explains. Everybody has always known about the drain. They would like, for once, to dance.',
    [
      choice(
        'It is their money; build the bandstand',
        'The first concert is played in four inches of water. It is a triumph. At the seventh meeting they vote for the drain, unanimously, in wet shoes.',
        { solidarity: 4, publicSphere: 3, sanitation: -4 },
      ),
      choice(
        'Drains first, then dancing',
        'The drain is excellent. The seventh meeting is attended by you, a man who wanted to get warm and the man’s dog.',
        { sanitation: 3, publicSphere: -5 },
        'Neighborhoods may spend their own money, but water, fire and drains must be paid for first.',
      ),
      choice(
        'Match whatever they raise for the drain themselves',
        'They hold a dance to pay for it, in the street, with no bandstand. It raises enough for the drain and about a third of a bandstand.',
        { solidarity: 2, sanitation: 1, treasury: -0.15 },
        'Each neighborhood shall decide how to spend its share, and the city shall double whatever it raises itself.',
      ),
    ],
  ),
  lived(
    'day-nineteen-of-the-tree', 'ward-power', -1,
    'Day Nineteen of the Tree',
    'A tree has fallen across a lane in {district}. Under your law only City Hall may move it, and City Hall has been told. This is day nineteen. {person} serves tea in the branches now. A bird has moved in. There is a sign on the trunk that says, Awaiting Instructions.',
    [
      choice(
        'Let any neighborhood move its own trees',
        'It is gone in an hour. There is firewood on every step. They also move a lamp post, a boundary stone and a neighbor’s shed.',
        { solidarity: 2, publicSphere: 2, legitimacy: -3 },
        'City Hall makes the large decisions, but each neighborhood may mend, clear and repair its own streets without asking.',
      ),
      choice(
        'Send someone today, and send them everywhere',
        'A crew comes with matching hats. The same crew mends the same things in the same way in every district, rich or poor, in the order they were reported.',
        { exclusion: -1, sanitation: 2, treasury: -0.2 },
      ),
      choice(
        'Put a City Hall clerk in every district',
        'He has a desk, a stamp and a kettle. By the second month he is asking City Hall for things on their behalf, in a rather sharp tone.',
        { legitimacy: 3, solidarity: 1, treasury: -0.1, politicalCapital: -1 },
        'City Hall shall keep an office in every district, open every day, which must answer within a week.',
      ),
    ],
  ),
  lived(
    'the-clerk-who-would-not-stamp', 'steward-power', 1,
    'The Clerk Who Would Not Stamp',
    'You rule by decree now, and a decree needs a stamp. The clerk who keeps the stamp has read your latest, has read it again, and says that she is terribly sorry but no. She is sixty-one. The stamp is in her handbag. She has brought her lunch. {person} has carried her out a chair.',
    [
      choice(
        'Ask her why',
        'She tells you. It takes her an hour, and she is right about two things out of three. You withdraw it. She stamps the withdrawal very firmly.',
        { legitimacy: 4, publicSphere: 2, politicalCapital: -4 },
        'The Steward may rule by decree, but any three judges may strike a decree down.',
      ),
      choice(
        'Have another stamp made',
        'It is a fine stamp. Everyone obeys it. The chair stays out in the hall for weeks, since no one likes to be the one to move it.',
        { politicalCapital: 4, safety: 1, legitimacy: -7 },
      ),
      choice(
        'Retire her with honors',
        'She accepts the clock and not the speech. The young man who takes over stamps everything at once, without reading it, including a pie.',
        { politicalCapital: 2, treasury: -0.03, publicSphere: -4 },
      ),
    ],
  ),
  lived(
    'your-barber-has-signed', 'steward-power', -1,
    'Your Barber Has Signed It',
    'You gave the people the power to remove a Steward. In {district} a petition to remove you has nine hundred names on it. One of them is your barber’s. He told you so himself this morning, with the razor in his hand. It is nothing personal, he said. Kindly sit still.',
    [
      choice(
        'Go to {district} and face them',
        'It is a long and loud evening. Four hundred take their names off. The barber leaves his on, but gives you a very nice shave.',
        { legitimacy: 4, publicSphere: 3, politicalCapital: -3 },
      ),
      choice(
        'Raise the number of names it takes',
        'It is reasonable, on paper. Someone writes the old number on your front door, in chalk, and it is there again every morning.',
        { politicalCapital: 3, legitimacy: -5 },
        'The Steward may be removed by a vote of the people, if one voter in five signs a petition for it.',
      ),
      choice(
        'Fix the thing that they are angry about',
        'It was the drains. It is nearly always the drains. The barber is glad to hear it, and has a second petition, about hats.',
        { sanitation: 3, legitimacy: 2, treasury: -0.2 },
      ),
    ],
  ),

  // Learning, culture and family
  lived(
    'homework-for-two', 'schools', 1,
    'Homework for Two',
    'A girl in {district} is learning to read, at the school your law opened. Each evening her father holds up the news while she does her lessons. Last night she told him, gently, that it was upside down. Now she is teaching him, after supper, with the curtains drawn. He has asked her not to tell {person}.',
    [
      choice(
        'Open the schools at night for grown people',
        'On the first night he meets ten men from his work, and {person}. Everybody looks at the ceiling. Then someone says A, and they all say A.',
        { learning: 3, solidarity: 1, treasury: -0.2 },
        'Schools shall be free for every child by day, and for every grown person by night.',
      ),
      choice(
        'Send the money to the crowded day school',
        'Her class goes from seventy children to forty. He gets as far as the shipping news by himself. It takes him two years.',
        { learning: 3, exclusion: -1, treasury: -0.15 },
        'No teacher shall have more than thirty pupils.',
      ),
      choice(
        'Say nothing; it is going very well',
        'By spring he reads aloud to her, one finger under each word. There are a great many other fathers holding up the news.',
        { solidarity: 1, learning: 1, legitimacy: -1 },
      ),
    ],
  ),
  lived(
    'fractions-by-pie', 'schools', -1,
    'Fractions by Pie',
    'The school in {district} is shut to them now. {person} is teaching nine children at the kitchen table instead. They do spelling in flour and history by asking the neighbors. Fractions are taught with a pie. Attendance on fractions day is perfect.',
    [
      choice(
        'Give kitchen schools chalk, books and pie',
        'There are thirty of them by winter. The children of people with kitchens do well. Some people do not have a kitchen.',
        { learning: 3, solidarity: 2, exclusion: 3, treasury: -0.08 },
        'Any neighbor may open a school at home, and the city shall pay for its books.',
      ),
      choice(
        'Open the school again, to everyone',
        '{person} brings the nine there in a line. They know their fractions cold. They are disappointed about the pie.',
        { learning: 4, exclusion: -1, treasury: -0.3 },
        'Every child in the city shall go to school, free.',
      ),
      choice(
        'Leave them be, and spend nothing',
        'The city saves a tidy sum. {person} is worn out by April, and there is nobody to take over the table.',
        { treasury: 0.15, solidarity: 1, learning: -4 },
      ),
    ],
  ),
  lived(
    'the-play-about-the-butcher', 'arts', 1,
    'The Play About the Butcher',
    'The city’s money has built a stage in {district}, and the first play is about a butcher who keeps his thumb on the scale. {district} has only one butcher. He has bought a ticket in the front row, every night, and sits there with his arms crossed. He knows most of the lines by now. He thinks the actor is too short.',
    [
      choice(
        'Let the play run',
        'It runs all winter. Meat in {district} has never been so honestly weighed. The butcher asks, in a low voice, whether there is to be a sequel.',
        { publicSphere: 4, legitimacy: -1, solidarity: 1, treasury: -0.05 },
      ),
      choice(
        'Ask for plays that offend nobody',
        'The next one is about a shepherdess. She has no thumbs at all, to be on the safe side. Twelve people attend.',
        { politicalCapital: 2, solidarity: 1, publicSphere: -4 },
        'The city shall pay for theatres, but no play may mock a living person.',
      ),
      choice(
        'Give the butcher the stage for one night',
        'He is terrified, and then he is very funny. It turns out that he has a list about his customers. Everyone has a thumb on some scale.',
        { solidarity: 3, publicSphere: 2, politicalCapital: -2 },
        'Each public theatre shall be open one night a week to anyone from the neighborhood with something to say.',
      ),
    ],
  ),
  lived(
    'the-cabbages-are-overdue', 'arts', -1,
    'The Cabbages Are Overdue',
    'The library is shut, by your law. {person} has two hundred and twelve books in a coal cellar in {district}, and lends them out by code. You ask for a cabbage. If you want poetry, you ask for a red cabbage. A note has gone around the neighborhood tonight. Four cabbages are overdue.',
    [
      choice(
        'Open the library again',
        'The books come back up into the light, a little sooty. For years people ask the librarian for cabbages, and she knows exactly what they mean.',
        { learning: 3, publicSphere: 3, treasury: -0.15, politicalCapital: -1 },
        'There shall be a free library in every district, open to anyone.',
      ),
      choice(
        'Pretend to believe in the cabbages',
        'You send the clerk round for one. He comes back very late, having read it, and he is not quite the same clerk.',
        { learning: 1, solidarity: 2, legitimacy: -4 },
      ),
      choice(
        'Search the cellar',
        'Your men carry out two hundred and eight books. {person} watches, counts, and does not mention the other four.',
        { politicalCapital: 2, treasury: 0.03, learning: -5 },
      ),
    ],
  ),
  lived(
    'the-sweepers-at-four', 'festivals', 1,
    'The Sweepers Come at Four',
    'Your feast in {district} went on until three in the morning, and everyone who was there says that it was the best night of their lives. At four the sweepers came, with their brooms, and found a shoe, a cake and a sleeping trumpeter. They have a request. They would like, just once, to be at it instead of after it.',
    [
      choice(
        'A second feast, for those who cleaned up the first',
        'You carry plates. The trumpeter does it for nothing. At four in the morning, for the first time, nobody at all sweeps up, and it looks terrible until Tuesday.',
        { solidarity: 3, exclusion: -2, sanitation: -3, treasury: -0.1 },
        'After every public feast there shall be a second one for the cooks, sweepers and watchmen who worked at the first.',
      ),
      choice(
        'Pay them double for the night',
        'They take the money, and it is fair. One of them keeps the shoe.',
        { exclusion: -1, sanitation: 1, treasury: -0.12 },
      ),
      choice(
        'Everyone who comes must take a broom home',
        'The party ends at two, in a cloud of dust, with singing. Rather fewer people come the next year, but they are the right ones.',
        { sanitation: 2, solidarity: 1, jobsPct: -1, politicalCapital: -1 },
        'There shall be four public feasts a year, and whoever dances must also sweep.',
      ),
    ],
  ),
  lived(
    'just-a-walk', 'festivals', -1,
    'It Was Just a Walk',
    'Celebrations are forbidden. On Saturday evening most of {district} went for a walk. They all happened to go at the same time, down the same street, in their best clothes, and in step. Nobody sang. One child hummed, and was given a peppermint. {person} says it was just a walk.',
    [
      choice(
        'Go for a walk with them',
        'You walk in step. No one looks at you, and everyone sees you. At the corner somebody passes you a peppermint.',
        { solidarity: 2, legitimacy: 2, politicalCapital: -3 },
      ),
      choice(
        'Allow one feast a year',
        'They have been saving it up. It is planned for ten months. It lasts, according to the letter of the law, one day, though not everybody agrees on when the day ended.',
        { solidarity: 3, anomie: -2, treasury: -0.08, safety: -1 },
        'There shall be one day of feasting each year, and quiet for the rest.',
      ),
      choice(
        'Limit walks to groups of six',
        'They walk in sixes, ten steps apart, for an hour and a half. It is the longest parade in the history of the city.',
        { politicalCapital: 2, safety: 1, solidarity: 1, legitimacy: -5 },
        'No more than six people may walk together on any street.',
      ),
    ],
  ),
  lived(
    'grandmother-is-not-a-parent', 'family-support', 1,
    'Not a Parent',
    'Your law gives help to parents. A grandmother in {district} is raising four children, whose mother is dead. The clerk is very sorry. The form says Parent. She has brought the four children to his desk, and has asked him, politely, to point to theirs.',
    [
      choice(
        'Pay whoever does the raising',
        'The word on the form is changed to You. Aunts come, and older brothers, and a retired boxer with a baby. All of them had thought that they did not count.',
        { exclusion: -3, solidarity: 2, treasury: -0.25 },
        'Whoever is raising a child shall have the help due to a parent, whatever they are called.',
      ),
      choice(
        'Fix her case and keep the rule tight',
        'She gets it, by special stamp. The clerk now has a drawer marked Special, and it does not close.',
        { treasury: -0.05, legitimacy: 2, exclusion: 1 },
      ),
      choice(
        'Offer her a place with other families like hers',
        'It is one long house with twenty children and five grandmothers. It is the loudest building in the city, and there is always somebody up.',
        { solidarity: 3, housingQuality: 1, treasury: -0.2, ownership: -1 },
        'The city shall build homes where grandparents and orphaned children can live together.',
      ),
    ],
  ),
  lived(
    'the-same-two-children', 'family-support', -1,
    'Two, Two, and Two Again',
    'Your law allows two children to a house, and the officer is making his count in {district}. At number nine there are two. At number eleven there are two. At number thirteen there are two, slightly out of breath. {person} has asked him, rather loudly, to stay and have some tea before he does the next one.',
    [
      choice(
        'Have the tea',
        'It is a long tea. You can hear small feet going over the back fence. He puts down two at every house, and it is, he says, a most orderly street.',
        { solidarity: 3, exclusion: -1, legitimacy: -4 },
      ),
      choice(
        'End the limit',
        'Doors open all along the street. There turn out to be sixty-one of them. The officer has to sit down, and three of them sit on him.',
        { populationPct: 2, exclusion: -2, landRent: 3, politicalCapital: -3 },
        'Every family may have as many children as it likes, and the city shall help to feed them.',
      ),
      choice(
        'Reward small families; punish no one',
        'A family of two gets a little money. A family of six gets a look. Some people do take the money.',
        { landRent: -2, exclusion: 3, treasury: -0.12, solidarity: 1 },
        'Families with no more than two children shall have a yearly gift, and no one shall be punished for having more.',
      ),
    ],
  ),

  // Movement and shared things
  lived(
    'two-hundred-geese', 'transit', 1,
    'Two Hundred Geese on the Ferry',
    'Since your law made the ferry cheap, a farmer comes over to {district} on it each week with two hundred geese. The fare is by the head. He has argued, with some success, that the fare is for his own head only. {person} was on the same boat, in a good coat.',
    [
      choice(
        'Geese ride free, at the back',
        'Goose costs half as much in {district} by winter. The good coat is hung out of the window for a week.',
        { jobsPct: 2, solidarity: 1, sanitation: -4 },
      ),
      choice(
        'A second boat, for beasts',
        'It is called the Ark. It loses money. Children beg to ride on it instead of the other one.',
        { jobsPct: 2, sanitation: 1, treasury: -0.2 },
        'The ferry shall be cheap for all, and there shall be a separate boat for animals and carts.',
      ),
      choice(
        'Charge by the leg',
        'It is felt to be fair to everyone. A three-legged dog becomes a kind of celebrity.',
        { treasury: 0.12, legitimacy: 1, jobsPct: -1 },
      ),
    ],
    [1682, 1859],
  ),
  lived(
    'to-the-end-of-the-line', 'transit', 1,
    'To the End of the Line',
    'The fare is so low now that an old couple from {district} ride the whole line, there and back, every Tuesday. They have no errand. They hold hands and look out. {person} works nights, and has stood for an hour looking down at the tops of their heads.',
    [
      choice(
        'Run more cars',
        '{person} sits. The old couple move over to make room, and it turns out that they used to work nights as well.',
        { jobsPct: 2, solidarity: 1, treasury: -0.25 },
        'Transit shall be nearly free, and there must be a seat for every rider.',
      ),
      choice(
        'Raise the fare when it is crowded',
        'There are seats in the morning now. The couple ride at noon. {person} pays more to go to work than they do to go nowhere.',
        { treasury: 0.12, jobsPct: 1, exclusion: 3 },
        'Fares shall be low, but shall cost double in the busiest hours.',
      ),
      choice(
        'Leave it; a full car is a good sign',
        'It is a very good sign, and it is standing on your foot.',
        { jobsPct: 1, solidarity: 1, housingQuality: -1, politicalCapital: 1 },
      ),
    ],
    [1860, 2050],
  ),
  lived(
    'the-wagon-with-a-timetable', 'transit', -1,
    'The Wagon With a Timetable',
    'It costs so much to get across the city now that {person} started taking a few neighbors from {district} to work in an old wagon. That was in spring. There is now a timetable, a second wagon and a rival. The rival has cushions.',
    [
      choice(
        'Let the wagons run',
        'They go wherever there are people with money for the fare. {district} has nine an hour. The poorest streets have none, and one very good cushion that fell off.',
        { jobsPct: 3, exclusion: 3, safety: -1 },
        'Anyone may carry passengers for a fare, without a license.',
      ),
      choice(
        'License them, and make them stop at every street',
        'There are rules about brakes, fares and singing. The wagons are slower and safer, and they come to places that had given up looking down the road.',
        { safety: 2, exclusion: -1, politicalCapital: -1, jobsPct: -1 },
        'Private wagons may carry passengers, if they are safe, charge a fixed fare and serve every district.',
      ),
      choice(
        'Bring back the city’s own service',
        'It comes whether there is one rider or forty. {person} hands over the timetable with only a few corrections.',
        { exclusion: -2, jobsPct: 1, treasury: -0.3 },
        'The city shall run boats, cars or trains to every district at a fare that anyone can pay.',
      ),
    ],
  ),
  lived(
    'the-only-dark-corner', 'streets', 1,
    'A Complaint About the Light',
    'New lamps shine on every corner in {district}. {person} can walk home at night without the heavy stick. But an unsigned letter has come, begging you to put out just one of them, the one by the old wall. It is in two different handwritings, and somebody has dotted an i with a heart.',
    [
      choice(
        'Put out the lamp by the old wall',
        'Nobody admits to anything. In the spring there is a wedding, and you are sent a slice of the cake with no name on it.',
        { solidarity: 2, safety: -3, treasury: 0.01 },
      ),
      choice(
        'Leave it lit; other people walk there too',
        'A nurse who goes that way at midnight sends a letter of her own. It is signed. The bench by the wall is dusted, and very well lit, and always empty.',
        { safety: 3, exclusion: -1, solidarity: -1 },
      ),
      choice(
        'Light the poorest streets next',
        'The wall can wait. In {district} a man reads on his step until ten, for the plain reason that he can.',
        { safety: 2, exclusion: -2, treasury: -0.2 },
        'Every street shall be paved and lit, starting with the poorest.',
      ),
    ],
  ),
  lived(
    'happy-birthday-to-the-hole', 'streets', -1,
    'Happy Birthday to the Hole',
    'Nobody has mended the streets of {district} since your law let them go. There is a hole in one of them so old that the neighbors have given it a birthday party. {person} baked. In the middle of the singing, a cart fell in.',
    [
      choice(
        'Mend it, and all of its relations',
        'It takes most of a year and a mountain of stone. A few people bring flowers to the place where the hole was.',
        { safety: 3, jobsPct: 1, treasury: -0.3 },
        'Every hole in a public street must be mended within a month of being reported.',
      ),
      choice(
        'Give the neighbors stone, and let them do it',
        'It is not flat, but it is theirs. There is a small face pressed into the corner, and no one will own up to it.',
        { solidarity: 2, safety: 1, treasury: -0.05, housingQuality: -1 },
        'The city shall leave a heap of paving stone in each district, free to anyone who will lay it.',
      ),
      choice(
        'Leave it; at least the carts slow down',
        'They do. Children cross in safety, except at the hole. It turns two in the spring.',
        { treasury: 0.08, solidarity: 1, jobsPct: -1, legitimacy: -3 },
      ),
    ],
  ),
  lived(
    'hoops-and-wagons', 'motor-traffic', 1,
    'Hoops and Wagons',
    'The streets of {district} belong to the wagons now, by your law. The children used to roll hoops there. Yesterday a wagon went over a hoop, and it might just as well have been the boy. The driver has not been back to work. He has bought a new hoop, and does not know whom to give it to.',
    [
      choice(
        'No wagon may go faster than a walk',
        'Deliveries take twice as long. The driver leaves the hoop on a doorstep, and a boy’s mother comes out and asks him in.',
        { safety: 3, solidarity: 1, jobsPct: -3 },
        'Wagons may use every street, but may go no faster than a person can walk.',
      ),
      choice(
        'Keep the wagons to the wide streets',
        'The wide ones are deafening. In the narrow ones, by evening, there are hoops again.',
        { solidarity: 2, safety: 1, jobsPct: -1, housingQuality: -1 },
        'Wagons and carts must keep to the main streets, and the small ones are for people on foot.',
      ),
      choice(
        'The street is no place for a game',
        'Trade is brisk. The children watch it from the steps, with their hoops across their knees.',
        { jobsPct: 3, solidarity: -5 },
      ),
    ],
    [1682, 1909],
  ),
  lived(
    'nineteen-seconds', 'motor-traffic', 1,
    'Nineteen Seconds',
    'The road through {district} has been widened for cars, as you ordered. The signal gives people eleven seconds to cross. {person}’s grandmother needs nineteen. She has done it every day this week, holding up one hand like a queen, and the traffic has waited. {person} cannot watch.',
    [
      choice(
        'Give everyone twenty-five seconds',
        'The cars wait, and drum their fingers. She now stops halfway across to look at things.',
        { safety: 3, solidarity: 1, jobsPct: -1 },
        'Every road must be crossed safely by the slowest person who uses it, however long the cars must wait.',
      ),
      choice(
        'Build a bridge over it',
        'It has forty-four steps up and forty-four steps down. It is a fine bridge. She crosses underneath it.',
        { jobsPct: 2, treasury: -0.2, exclusion: 1, safety: 1 },
      ),
      choice(
        'Make the road narrow again',
        'It takes a year and a great many angry letters from people who do not live here. There are trees down the middle. She makes it in nine.',
        { sanitation: 2, safety: 2, jobsPct: -3, politicalCapital: -2 },
        'No street where people live may have more than two lanes for cars.',
      ),
    ],
    [1910, 2050],
  ),
  lived(
    'sixty-wheelbarrows', 'motor-traffic', -1,
    'Sixty Wheelbarrows',
    'You have banned carts from the narrow streets of {district}. By noon somebody had thought of wheelbarrows. There are sixty of them now, all in a hurry, and no rule about which side to keep to. {person} was run over twice this morning, very slowly.',
    [
      choice(
        'Keep to the right',
        'It is the shortest law that you ever wrote. It takes a week of shouting, and then it is as if it had always been so.',
        { safety: 2, legitimacy: 1, politicalCapital: -1 },
        'No carts in the narrow streets, and everyone with a wheelbarrow must keep to the right.',
      ),
      choice(
        'Let carts in at dawn only',
        'Everything heavy arrives before breakfast, along with everyone’s first bad word of the day. After that the street belongs to feet.',
        { jobsPct: 2, solidarity: 1, housingQuality: -3 },
        'Carts may enter the narrow streets only before eight in the morning.',
      ),
      choice(
        'Leave it; sixty people have work',
        'They hold a race once a month. {person} bets on the fishmonger, who is unbeatable downhill.',
        { jobsPct: 2, solidarity: 1, safety: -3 },
      ),
    ],
    [1682, 1789],
  ),
  lived(
    'a-piano-six-blocks-short', 'motor-traffic', -1,
    'A Piano, Six Blocks Short',
    'Since you closed the streets of {district} to heavy traffic, people have put tables out in the middle of the road and forgotten to go home. It is lovely. But {person} has bought a piano, and it has been set down six blocks away. It is being pushed home by hand. At every corner somebody insists on a song.',
    [
      choice(
        'Let deliveries in for one hour each morning',
        'For one hour it is like a stampede. Then come the tables. The piano, by then, has reached the fourth corner, and has an audience.',
        { jobsPct: 2, solidarity: 1, housingQuality: -1 },
        'Heavy traffic is kept out of the streets where people live, except for one hour each morning.',
      ),
      choice(
        'Keep them closed; pianos are rare',
        'It takes two days, and a romance begins at the fifth corner. The plumber, the coal seller and the doctor each ask to see you.',
        { solidarity: 3, sanitation: 1, jobsPct: -4 },
      ),
      choice(
        'Give the city a fleet of handcarts and people to push them',
        'It is steady work, and quiet. The best pusher in {district} is a very small woman who says that it is all in knowing when to swear.',
        { jobsPct: 2, solidarity: 1, treasury: -0.15 },
        'Goods shall be carried through the closed streets by hand, by porters whom the city pays.',
      ),
    ],
    [1790, 2050],
  ),
  lived(
    'the-saw-is-at-somebodys', 'common-ownership', 1,
    'Where Is the Good Saw?',
    'The shared tool house in {district} belongs to everyone, thanks to your law. It has thirty members and one good saw. The saw has been at {person}’s since April. It is June. {person} says it is nearly finished with. A meeting has been called, and people are bringing chairs.',
    [
      choice(
        'Hire a keeper with a book',
        'He is small and fair and has no friends. The saw is back by six. So are a drill, a ladder and a wedding dress that nobody can explain.',
        { solidarity: 1, housingQuality: 3, treasury: -0.08 },
        'Every district shall have a shared tool house with a paid keeper, open to all.',
      ),
      choice(
        'Let the meeting settle it',
        'It lasts four hours. {person} gives a moving speech about a shelf. They end up buying a second saw, and going to see the shelf.',
        { solidarity: 3, publicSphere: 2, jobsPct: -1 },
      ),
      choice(
        'Charge a small fee for each day',
        'Everything comes back promptly. An old man who used to borrow a hammer, mostly for the company, stops coming by.',
        { treasury: 0.05, housingQuality: 2, solidarity: -4 },
        'Shared tools may be borrowed for a small daily fee, and the money shall buy more tools.',
      ),
    ],
  ),
  lived(
    'the-lock-on-the-well', 'common-ownership', -1,
    'A Lovely New Lock',
    'You sold the public well in {district}. The new owner has mended it, painted it and put a bell on it. The water has never been better. There is also a lock on it, a lovely new one, made of brass. {person} has a bucket and is standing next to it.',
    [
      choice(
        'Let him run it; the city never mended it',
        'It never breaks down. There is a price per bucket, a price per bath and a price for washing the dog. The dog goes unwashed.',
        { sanitation: 1, treasury: 0.12, exclusion: 5 },
      ),
      choice(
        'Make him give the first bucket free',
        'There is a line for the first bucket every day at six. Some of the buckets are now extremely large.',
        { exclusion: -2, sanitation: 1, politicalCapital: -2, treasury: -0.03 },
        'Private owners may run the wells and pipes, but every household’s first water of the day is free.',
      ),
      choice(
        'Buy it back',
        'You pay twice what you sold it for. The lock is given to {person}, who uses it as a doorstop. In three years the paint is peeling, and nobody is thirsty.',
        { exclusion: -2, solidarity: 2, treasury: -0.3 },
        'Water, light and roads belong to everyone, and may never be sold.',
      ),
    ],
  ),
  lived(
    'the-rooster-has-rights', 'animals', 1,
    'The Rooster Has Rights',
    'No animal may be harmed or driven out, by your law. There is a rooster in {district} who crows at ten minutes to four. Every single morning. {person} has asked it nicely. A hundred and twelve neighbors have signed a petition, and at the bottom there is a footprint. It is thought that the rooster has signed too.',
    [
      choice(
        'The rooster stays',
        'The bakery hires three people, since the whole street is up by four in any case. The rooster takes the credit.',
        { jobsPct: 1, solidarity: 1, housingQuality: -4 },
      ),
      choice(
        'Find him a farm, with great respect',
        'He leaves in a basket, facing backward. It is very quiet. At ten to four, all over {district}, people lie awake and listen.',
        { housingQuality: 3, solidarity: -1, treasury: -0.02 },
        'No animal may be harmed, but one that troubles its neighbors may be moved to a good home in the country.',
      ),
      choice(
        'Ask his owner to build him a dark box',
        'It keeps him asleep until seven. He is slightly offended by it. So are two gentlemen who believe that animals should never be deceived.',
        { housingQuality: 2, legitimacy: 1, politicalCapital: -1 },
        'Anyone who keeps an animal must house it kindly, and must keep it quiet at night.',
      ),
    ],
  ),
  lived(
    'thirty-one-owners', 'animals', -1,
    'Thirty-One Owners',
    'Your law says that every stray must be taken away. In {district} there is an old brown dog who waits at the same corner each evening, for a man who died two winters ago. The catcher came for him today. {person} said, That is my dog. So did the next person. Thirty-one people have now claimed him.',
    [
      choice(
        'Let a street own a dog',
        'The license has thirty-one names on it, and is pinned up at the corner. He has never been so well fed. He goes on waiting, but he has company.',
        { solidarity: 3, legitimacy: 1, sanitation: -3 },
        'Strays shall be taken away, unless their neighbors agree in writing to look after them together.',
      ),
      choice(
        'Choose one owner, and make it proper',
        'He goes to live with the woman at the end. Every evening at six she walks him down to the corner, and they stand there.',
        { sanitation: 1, safety: 1, solidarity: -1 },
        'Every dog must have one named owner, who must answer for it.',
      ),
      choice(
        'The catcher must do his job',
        'There are no bites in {district} that summer. The corner looks the same as every other corner. Thirty-one people cross the road when they see the catcher, including his wife.',
        { safety: 2, sanitation: 2, solidarity: -7 },
      ),
    ],
  ),
  lived(
    'the-odd-rule', 'symbol', 1,
    'Nobody Remembers Why',
    'Your odd little rule is a great nuisance, and {district} has got rather good at it. The children do it best. {person} can manage it while carrying a ladder. Visitors from New York have asked whether there is something wrong with everyone. No one can remember what it was for.',
    [
      choice(
        'Keep it; every city needs something of its own',
        'Before long it is painted on mugs and plates. Two people sprain their ankles doing it for guests.',
        { solidarity: 2, jobsPct: 1, safety: -3 },
      ),
      choice(
        'Make it a matter of choice',
        'About half of them stop. The other half do it with more care, and look at the first half.',
        { publicSphere: 2, anomie: -1, solidarity: -3, legitimacy: 1 },
        'The city keeps its custom, but no one may be fined, shamed or teased for leaving it out.',
      ),
      choice(
        'Admit it was a mistake',
        'You say so out loud, on the steps. There is a pause. No Steward has ever said that before. Then they all do it, once, one last time, together.',
        { legitimacy: 3, solidarity: 1, politicalCapital: -3 },
      ),
    ],
  ),
  lived(
    'it-caught-on', 'symbol', -1,
    'It Has Rather Caught On',
    'Your cheerful little custom has reached {district}, and has got out of hand. There are now two ways of doing it, an old way and a new way, though the whole thing is not very old. One side of the street does one, and one side does the other. {person} lives on the corner, and has to do both.',
    [
      choice(
        'Rule on which way is right',
        'You choose the old way. The new way becomes tremendously fashionable overnight.',
        { publicSphere: 1, solidarity: -3, politicalCapital: 1, jobsPct: 1 },
      ),
      choice(
        'Hold a contest, with a pie for the winner',
        'A six-year-old wins with a third way that nobody had thought of. It is much better than the others. The pie is shared, with difficulty.',
        { solidarity: 3, treasury: -0.05, politicalCapital: -1 },
        'Each year there shall be a contest for the best way to keep the city’s custom, and the prize shall be a pie.',
      ),
      choice(
        'Leave it entirely alone',
        'In fifty years people will swear that it goes back to William Penn, and will become quite heated about it.',
        { solidarity: 1, anomie: -1, politicalCapital: -1 },
      ),
    ],
  ),
];
