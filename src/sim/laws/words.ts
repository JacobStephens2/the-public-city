import type { Lever } from './mechanisms';
import type { InstrumentId } from './types';

/**
 * What a rule means in the street, each way it can push. Every lever a player is shown a number for has its reason here.
 * `{who}` is a Cohort and `{place}` a District.
 */
export interface RuleWords {
  /** What the city does, first and last. */
  does: string;
  /** Finishes "X changes, because ...". Keyed by lever. Order is the order the player reads them. */
  why: Partial<Record<Lever, string>>;
  /** What nobody planned, or who pays. */
  then?: string;
  /** Headlines: people getting round it, and people fighting it. */
  dodge: string;
  fight: string;
  /** Why it does nothing yet, or any more. */
  idle?: string;
}

const w = (does: string, why: RuleWords['why'], dodge: string, fight: string, rest: Pick<RuleWords, 'then' | 'idle'> = {}): RuleWords =>
  ({ does, why, dodge, fight, ...rest });

export const WORDS: Record<InstrumentId, { more: RuleWords; less: RuleWords }> = {
  'rent-limits': {
    more: w('Landlords may not raise the rent past what the law allows.', {
      burden: 'the landlord cannot raise it', belong: 'families stay put and know their neighbors', wage: 'landlords collect less rent',
      quality: 'landlords put off repairs they cannot charge for', homes: 'fewer people build or let rooms at a capped rent',
    }, 'Key money changes hands on {place} doorsteps', '{who} lock up empty rooms in {place} sooner than rent them cheap',
    { then: 'People still looking for a room find fewer of them.' }),
    less: w('Landlords may charge what they like.', {
      burden: 'nothing holds the rent down', anomie: 'families keep moving to find cheaper rooms', homes: 'high rents make it pay to build', belong: 'neighbors change every year',
    }, 'A {place} landlord quietly keeps the old rent for old friends', '{who} in {place} hang their rent bills from the windows'),
  },
  'tenant-security': {
    more: w('A landlord needs a good reason, and time, to put a family out.', {
      belong: 'families can count on staying', anomie: 'fewer beds are put out on the pavement', health: 'fewer families lose their roof', burden: 'a landlord cannot threaten them into a higher rent', homes: 'some owners would sooner sell than let', solidarity: 'neighbors stay long enough to help each other',
    }, 'Locks change overnight on a {place} back street', '{who} in {place} say they cannot get a bad tenant out',
    { then: 'Landlords grow choosy about who they let in.' }),
    less: w('Landlords can put people out quickly and clear whole streets.', {
      belong: 'families cannot count on staying', anomie: 'whole streets are emptied and scattered', health: 'some families sleep where they can', people: 'some who are put out leave the city', solidarity: 'neighbors are scattered before they can help each other', quality: 'cleared houses are done up for new people',
    }, 'Neighbors carry a family\'s beds back inside in {place}', '{who} link arms on a {place} doorstep to stop an eviction'),
  },
  'home-building': {
    more: w('The city builds homes and lets others build more.', {
      homes: 'new houses are going up', rent: 'there are more doors to knock on', jobs: 'builders need hands', budget: 'the city pays toward the building', people: 'there is room for more families', solidarity: 'old streets fill with scaffolds and strangers',
    }, 'A row of {place} houses goes up with half the bricks it was paid for', '{who} in {place} march against the new rooftops in their view'),
    less: w('Less may be built, and some homes come down.', {
      homes: 'building is held back', rent: 'more people want each house', burden: 'rooms are scarce', jobs: 'builders have less to do', people: 'there is nowhere for newcomers to sleep', separation: 'only some can afford the streets that are kept low',
    }, 'A secret back room goes up behind a {place} house', '{who} sleep three to a bed in {place} and ask why nobody may build'),
  },
  'home-ownership': {
    more: w('Ordinary families get help to own the home or land they live on.', {
      ownership: 'families can buy or claim their own place', burden: 'owners pay no landlord', quality: 'people mend what is theirs', solidarity: 'owners stay and look after the street', budget: 'the city pays toward the first step',
    }, 'One {place} man claims six "family" homes', '{who} say land in {place} was taken from under them',
    { then: 'Families with a house are slower to move for work.' }),
    less: w('Homes and land pass into fewer hands.', {
      ownership: 'homes are taken or bought up', burden: 'more families must pay a landlord', anomie: 'people lose the home they counted on', belong: 'a family can be moved on', wage: 'large owners collect more rent', solidarity: 'fewer people have a stake in the street',
    }, 'A {place} family will not come out of its own house', '{who} stand at their own doors in {place} as the buyers come'),
  },
  'housing-standards': {
    more: w('Houses must be sound: light, air, water, a safe way out, and repairs done.', {
      quality: 'owners must mend and improve', health: 'rooms are drier, lighter and less crowded', safety: 'a fire has less to burn and people can get out', burden: 'the cheapest rooms are closed or cost more', homes: 'the worst rooms are shut', wage: 'landlords pay for repairs',
    }, 'A {place} cellar full of beds is "only for storage", says its owner', '{who} say the repair bills will close half of {place}'),
    less: w('Nobody checks the walls, the stairs or the wiring.', {
      quality: 'nobody makes an owner mend a thing', health: 'damp and crowding go unchecked', safety: 'fires spread and stairs give way', homes: 'any shed can be let as a room', burden: 'bad rooms come cheap',
    }, 'A careful {place} builder keeps to the old rules anyway', '{who} carry a rotten staircase from {place} to City Hall'),
  },
  'land-tax': {
    more: w('People pay tax on the land they hold, whether they use it or not.', {
      budget: 'land cannot be hidden from the collector', homes: 'it costs money to leave a lot empty', rent: 'idle land comes up for sale', wage: 'owners of land pay the bill', people: 'some large owners move their money elsewhere',
    }, 'A cow appears on every empty {place} lot, and each lot is now a farm', '{who} in {place} call it theft and hire lawyers'),
    less: w('Land and large estates go untaxed.', {
      budget: 'the city no longer collects on land', rent: 'land becomes a place to park money', wage: 'owners of land keep more', homes: 'an empty lot costs nothing to keep', ownership: 'large owners buy up small ones',
    }, 'A {place} estate grows by eleven lots in one afternoon', '{who} ask why their pay is taxed and the empty lots of {place} are not'),
  },
  'general-tax': {
    more: w('Everyone the law covers pays more tax.', {
      budget: 'more comes in every year', material: 'people have less left to live on', wage: 'some of it comes out of pay', jobs: 'some shops and works move away', people: 'some families follow them',
    }, 'Half of {place} is suddenly paid in cash', '{who} pay their {place} tax bill in the smallest coins they can find'),
    less: w('People keep more of their money and the city collects less.', {
      budget: 'the city collects less', material: 'people keep more of what they earn', wage: 'more is left in the pay packet', jobs: 'some businesses come for the low taxes', sanitation: 'street crews and water works go short', learning: 'the schools go short',
    }, 'A {place} teacher buys the chalk herself', '{who} in {place} hold up a bucket under the leaking schoolhouse roof',
    { then: 'What the city used to do is felt only once it stops.' }),
  },
  'open-trade': {
    more: w('Goods and businesses come and go freely, with help from the city.', {
      jobs: 'more ships, shops and works mean more hands', material: 'goods from elsewhere are cheaper', wage: 'merchants sell more', people: 'people follow the work', budget: 'the city gives up some fees',
    }, 'A {place} warehouse is paid twice for the same crates', '{who} in {place} cannot match the price of goods off the ship'),
    less: w('Trade is taxed, licensed or closed to some.', {
      jobs: 'ships and buyers go elsewhere', material: 'goods cost more', wage: 'merchants have less to sell', budget: 'duties and licenses are collected at first', people: 'people follow the work out of the city',
    }, 'Boats land without lamps below {place}', '{who} watch the empty wharves from {place} and count the days'),
  },
  'price-limits': {
    more: w('Sellers may not charge more than the posted price.', {
      material: 'the posted price is lower than the old one', health: 'poor families eat better at first', jobs: 'some sellers and bakers give it up', wage: 'shopkeepers earn less on each sale', anomie: 'people queue, push and accuse each other',
    }, 'The good flour is under the counter in {place}', '{who} in {place} close their shutters rather than sell at a loss',
    { then: 'After a few years sellers hold back, and the queue becomes the second price.' }),
    less: w('Sellers may ask any price.', {
      material: 'bread and fuel cost what the seller likes', health: 'poor families eat less in a dear winter', wage: 'shopkeepers earn more', anomie: 'every dear winter starts a quarrel', jobs: 'more people go into selling',
    }, 'A {place} baker still sells the penny loaf at the back door', '{who} surround a bread cart in {place} and name their own price'),
  },
  'debt-relief': {
    more: w('Debts are forgiven or eased, and lenders may charge less.', {
      material: 'old debts no longer eat the week\'s money', dignity: 'owing money is no longer a disgrace', wage: 'lenders lose what they were owed', jobs: 'lenders think twice about new loans', anomie: 'fewer families are ruined', ownership: 'it is harder to borrow for a house',
    }, 'A {place} lender now charges "a gift" instead of interest', '{who} in {place} shut their lending books'),
    less: w('Lenders have the law on their side, and debtors pay or are punished.', {
      material: 'more of the week\'s money goes to the lender', dignity: 'owing money can put you in a cell', health: 'families of debtors go hungry', wage: 'lenders collect more', budget: 'the city pays to keep debtors locked up', jobs: 'lenders are quicker to lend',
    }, 'Half a {place} street helps a debtor climb out of a back window', '{who} crowd the {place} debt court to pay a widow\'s bill'),
  },
  'poor-relief': {
    more: w('People in need get money, food or care from the city.', {
      material: 'help comes when the money runs out', health: 'fewer go hungry or cold', anomie: 'a bad month no longer breaks a family', dignity: 'they are helped, not shamed', safety: 'fewer people are desperate', budget: 'the city pays for it', people: 'some come because there is help here',
    }, 'The same coat is handed out three times in {place}', '{who} in {place} grumble that they pay and never get'),
    less: w('The city gives less, or only inside the workhouse.', {
      material: 'there is no help at home', health: 'more go hungry and cold', dignity: 'asking for help means the workhouse door', belong: 'families in need are split up', anomie: 'one bad month can finish a family', safety: 'desperate people take what they need', budget: 'the city spends less on relief',
    }, 'A {place} church feeds forty at its back door every night', '{who} in {place} would rather go cold than ask'),
  },
  'fair-pay': {
    more: w('Nobody covered may be paid less than the law says.', {
      wage: 'bosses must pay the legal rate', jobs: 'some bosses hire fewer people', anomie: 'fewer families live from day to day', budget: 'the city must pay its own workers more', people: 'people come for the pay',
    }, 'Two sets of pay books turn up in {place}', '{who} in {place} say they will do without the extra hands'),
    less: w('Pay may not go above what the law allows.', {
      wage: 'bosses may not pay more, and few want to', material: 'the pay does not reach the end of the week', anomie: 'hard work no longer gets anyone ahead', jobs: 'cheap hands are easy to hire', people: 'workers slip away to better offers', safety: 'some turn to other ways of living',
    }, 'A {place} master pays the legal wage, plus a ham', '{who} put down their tools in {place} at noon'),
  },
  'shorter-hours': {
    more: w('The working day or week gets shorter.', {
      health: 'people rest before they break', belong: 'there is time for family and friends', wage: 'fewer hours, a little less pay', jobs: 'the work is shared among more hands', solidarity: 'clubs, choirs and meetings fill up', learning: 'there is time to read and go to class',
    }, 'The clock in a {place} shop loses ten minutes every hour', '{who} say {place} cannot run on half a day\'s work'),
    less: w('People must work longer.', {
      health: 'tired people get hurt and fall ill', belong: 'there is no time left for anyone', dignity: 'their days are not their own', solidarity: 'the clubs and choirs empty out', wage: 'a few more hours bring a few more coins', anomie: 'parents and children hardly meet',
    }, 'Everybody in a {place} works has a very long lunch', '{who} walk out of a {place} works while it is still light'),
  },
  'child-labor-ban': {
    more: w('Children below the legal age may not be put to work.', {
      learning: 'children are in class and not at a bench', health: 'small bodies are spared heavy work', material: 'poor families lose the children\'s pay', wage: 'schooled children grow into better-paid work', budget: 'inspectors must be paid',
    }, 'Every child in a {place} mill turned fourteen this week', '{who} in {place} ask who will replace the child\'s wages',
    { idle: 'Few children here still work, so there is little left to stop.' }),
    less: w('Children may be put to work.', {
      learning: 'children are at work and not in class', health: 'children are hurt and worn out by the work', dignity: 'they are treated as small tools', material: 'poor families get a few coins more', wage: 'grown workers now compete with children',
    }, 'A {place} teacher hides eleven children in the coal store', '{who} walk their children past the {place} mill gate and back home'),
  },
  unions: {
    more: w('Workers may join together, bargain and strike.', {
      wage: 'workers bargain together', voice: 'workers have a seat at the table', solidarity: 'union halls bring streets together', anomie: 'there are strikes while both sides learn', jobs: 'some works move to where there is no union', exclusion: 'some unions keep others out of the trade',
    }, 'A {place} boss starts a union of his own cousins', '{who} lock the gates of a {place} works'),
    less: w('Unions and strikes are against the law.', {
      wage: 'each worker must bargain alone', voice: 'speaking up can cost you your place', solidarity: 'the union hall is locked', health: 'nobody can object to a dangerous job', anomie: 'anger has nowhere to go', safety: 'strikes end in broken heads', jobs: 'owners like a city without strikes',
    }, 'The {place} "singing society" has three hundred members and no songs', '{who} strike in {place} all the same'),
  },
  'safe-work': {
    more: w('Owners must keep work safe and pay when someone is hurt.', {
      health: 'machines are guarded and fewer people are hurt', material: 'an injured worker is still paid', safety: 'exits are open and boilers are checked', wage: 'owners pay for the guards and the injuries', jobs: 'some dangerous works close',
    }, 'A {place} inspector is shown the clean room, twice', '{who} in {place} say the guards slow the machines'),
    less: w('Owners need not answer when someone is hurt.', {
      health: 'more people are hurt at work', material: 'an injury ends the pay', dignity: 'a hurt worker is sent home and replaced', safety: 'nobody checks the boilers', jobs: 'dangerous works are cheap to run',
    }, '{place} workers fit their own guard to the saw', '{who} hang a bloody apron on a {place} factory gate'),
  },
  training: {
    more: w('More people can learn a trade, and the city helps make work.', {
      wage: 'people move into better work', jobs: 'there are more skilled hands to hire', learning: 'apprentices learn on the job', exclusion: 'trades that were closed must open', access: 'there is a way in', budget: 'the city pays for the places',
    }, 'A {place} master takes on nine apprentices to sweep the floor', '{who} in {place} say the trade is getting crowded'),
    less: w('Trades close their doors and work is cut.', {
      wage: 'the better work is closed to them', jobs: 'there are fewer places to fill', exclusion: 'only sons and friends get in', access: 'there is no way in', learning: 'nobody will teach an outsider', anomie: 'young people have nothing to wait for',
    }, 'A {place} shoemaker teaches at night with the curtains shut', '{who} stand outside a {place} guild hall with their tools in their hands'),
  },
  doctors: {
    more: w('The city sees to it that people can get a doctor or a nurse.', {
      health: 'someone comes when they are ill', people: 'fewer children and mothers die', dignity: 'care does not depend on money', budget: 'the city pays the doctors', anomie: 'an illness no longer ruins a family',
    }, 'One healthy {place} man has seen the free doctor forty times', '{who} in {place} object to paying for other people\'s coughs'),
    less: w('There are fewer doctors, or only for some.', {
      health: 'there is no one to send for', people: 'more children and mothers die', anomie: 'an illness can ruin a family', dignity: 'the sick are sent away', budget: 'the city no longer pays for care',
    }, 'A nurse makes her rounds after dark in {place}', '{who} carry a sick child from {place} to City Hall'),
  },
  'clean-water': {
    more: w('The city brings clean water, digs drains and sweeps the streets.', {
      sanitation: 'the filth is carried off and the water is clean', health: 'fewer people fall ill from the water', people: 'more small children live', budget: 'pipes, drains and sweepers cost money', jobs: 'digging takes many hands',
    }, 'A {place} tannery empties its tubs at midnight', '{who} in {place} complain of the water rate'),
    less: w('People may dump what they like where they like.', {
      sanitation: 'waste goes in the street and the river', health: 'bad water makes people ill', people: 'more small children die', dignity: 'the poorest streets get the worst of it', quality: 'damp and dirt get into the walls', budget: 'the sweepers are let go',
    }, 'A {place} street pays its own man with a broom', '{who} leave a barrel of {place} creek water at the council door'),
  },
  'clean-air': {
    more: w('Smoke, noise and foul discharge are limited.', {
      sanitation: 'less smoke and muck comes out of the works', health: 'people breathe easier', jobs: 'some works close or move away', wage: 'owners pay to run clean', quality: 'soot no longer eats the walls',
    }, 'A {place} chimney smokes only when the inspector is asleep', '{who} in {place} fear for the works and the wages'),
    less: w('Works may smoke, bang and spill as they please.', {
      sanitation: 'soot and spill go where they fall', health: 'people breathe the smoke', jobs: 'dirty works are cheap to open', wage: 'owners save the cost of running clean', quality: 'soot eats the walls',
    }, 'A {place} works stops its smoke on washing day, out of shame', '{who} hang out black laundry all over {place}'),
  },
  quarantine: {
    more: w('The sick are kept apart, ships wait, and people are protected against catching disease.', {
      health: 'fevers are stopped before they spread', people: 'fewer die when an epidemic comes', jobs: 'ships and shops stand idle', belong: 'people are kept from each other', budget: 'guards, nurses and medicine cost money', wage: 'a day shut in is a day unpaid',
    }, 'A {place} "funeral" turns out to be a dance', '{who} in {place} tear the notice off the door'),
    less: w('Nobody may be kept apart or made to take a remedy.', {
      health: 'fevers run from house to house', people: 'more die when an epidemic comes', anomie: 'people blame each other for the sickness', trust: 'people doubt that anyone is in charge', jobs: 'nothing holds up the ships',
    }, 'A {place} street ropes itself off when the fever comes', '{who} in {place} bar their own doors to strangers'),
  },
  'safe-food': {
    more: w('Food and milk are inspected and bad sellers are fined.', {
      health: 'less bad food is sold', sanitation: 'markets and slaughterhouses are washed down', wage: 'sellers pay to keep clean', budget: 'inspectors must be paid', material: 'good food costs a little more',
    }, 'A {place} dairy has one very clean cow for visitors', '{who} in {place} say the inspector has never sold a sausage'),
    less: w('Anything may be sold as food.', {
      health: 'bad milk and meat make people ill', sanitation: 'nobody washes down the market', trust: 'nobody believes a label', wage: 'sellers save on care', people: 'more small children die',
    }, 'A {place} grocer writes the true weight on every loaf', '{who} pour blue milk down the {place} gutters'),
  },
  temperance: {
    more: w('Drink, drugs or tobacco are taxed, limited or banned.', {
      health: 'people drink and smoke less', safety: 'fewer fights spill out of the taverns at first', jobs: 'taverns and brewers let people go', belong: 'the corner tavern was where people met', budget: 'a banned bottle pays no tax and must be hunted', patronage: 'officers are paid to look away', anomie: 'half the street is breaking the law',
    }, 'A {place} tea room does its best trade after midnight', '{who} parade through {place} with an empty barrel in a coffin',
    { then: 'The further the ban goes, the richer the smugglers grow.' }),
    less: w('Drink, drugs or tobacco are legal, cheap or free.', {
      health: 'more people drink or take more than they should', safety: 'nights get rougher', budget: 'the trade now pays its tax', jobs: 'there is work in making and selling it', belong: 'there is always somewhere to sit', anomie: 'some families lose a father to the bottle',
    }, 'A {place} aunt still locks the cabinet', '{who} in {place} march behind a banner with a broken bottle on it'),
  },
  parks: {
    more: w('The city plants trees and keeps green places for everyone.', {
      belong: 'people have somewhere to sit together for nothing', health: 'there is shade, air and room to run', sanitation: 'trees and open ground cool and clean the streets', budget: 'land and gardeners cost money', sphere: 'all sorts of people share the same bench', homes: 'nobody can build on a park', rent: 'everyone wants to live beside the trees',
    }, 'A {place} goat has eaten the new park', '{who} in {place} wanted houses there, not grass'),
    less: w('Green places are built over or closed.', {
      belong: 'there is nowhere to sit without paying', health: 'there is no shade and nowhere to run', sanitation: 'the streets are hotter and dirtier', homes: 'houses go up on the old green', budget: 'the land is sold', sphere: 'people have no place in common',
    }, 'Tomatoes appear on every {place} roof', '{who} tie themselves to the last big tree in {place}'),
  },
  'equal-treatment': {
    more: w('Nobody may be refused, barred or paid less for who they are.', {
      exclusion: 'shops, trades and landlords may no longer turn them away', separation: 'families can move to streets that were closed to them', wage: 'better work opens to them', dignity: 'they can walk in at the front door', access: 'schools, clubs and offices must let them in', jobs: 'the city uses talent it used to waste', anomie: 'some neighbors take it badly at first',
    }, 'Every room in one {place} street is "just taken"', '{who} in {place} refuse to share the bench'),
    less: w('Some people are set apart by law.', {
      exclusion: 'the law itself shuts the door on them', dignity: 'they are humiliated in public every day', separation: 'they may live only where they are told', wage: 'good work is closed to them', access: 'schools and offices turn them away', sphere: 'people who once spoke no longer meet', people: 'those who can leave do', safety: 'some take the law as leave to hurt them', jobs: 'the city wastes what they could do',
    }, 'A {place} shopkeeper serves everyone and dares them to fine her', '{who} sit down together where the law says they may not, in {place}'),
  },
  voting: {
    more: w('More people may vote.', {
      vote: 'the law opens the polls to them', voice: 'candidates must now come to their street', sphere: 'more people argue in public and read the news', budget: 'new voters ask for schools and drains', learning: 'new voters want schools', sanitation: 'new voters want clean streets', trust: 'more people feel the city is theirs',
    }, 'The {place} polling place has moved again, says a small sign', '{who} in {place} warn that the wrong people will vote',
    { idle: 'Nearly everyone here can vote already.' }),
    less: w('Fewer people may vote.', {
      vote: 'the law strikes them off the roll', voice: 'nobody needs to ask what they think', dignity: 'they pay and obey but do not count', sphere: 'why argue, if you cannot vote', anomie: 'people stop believing the rules are fair', learning: 'no one in office needs to build their school', sanitation: 'no one in office needs to clean their street', patronage: 'fewer voters are easier to buy', budget: 'the city spends less on people who cannot vote',
    }, '{place} holds its own election and counts every hand', '{who} line up at a {place} polling place that will not let them in'),
  },
  'womens-rights': {
    more: w('Women get the same standing as men in work, law and property.', {
      dignity: 'a woman can sign, own and refuse', voice: 'women speak and are counted', wage: 'women keep and earn more', learning: 'girls stay in school', jobs: 'more people can use their skill', vote: 'more women vote', health: 'women can choose their own care', belong: 'some households quarrel over it at first',
    }, 'A {place} husband still signs for his wife, badly', '{who} in {place} say it will be the end of dinner'),
    less: w('Women may do less without a man\'s leave.', {
      dignity: 'a grown woman needs a man\'s word', voice: 'women are not heard', wage: 'women lose work and pay', jobs: 'half the city\'s skill is kept at home', learning: 'girls are sent home from school', health: 'women cannot decide about their own bodies', vote: 'women are turned away at the polls',
    }, 'A {place} shop is run by "Mr. Mary Smith"', '{who} bang pots outside every {place} tavern until midnight'),
  },
  newcomers: {
    more: w('Newcomers are let in and helped to settle.', {
      people: 'more people come and stay', jobs: 'newcomers work, buy and open shops', rent: 'more people want rooms', dignity: 'newcomers are met with a hand and not a fist', exclusion: 'newcomers are helped to find their feet', homes: 'newcomers build and fill empty houses', anomie: 'streets change faster than people are used to', budget: 'the city pays for beds and classes', wage: 'for a while more hands compete for work',
    }, 'Forty people share one address in {place}', '{who} in {place} say there is no room left on the stairs'),
    less: w('Newcomers are kept out or sent away.', {
      people: 'newcomers are turned back or driven out', jobs: 'shops lose their customers and works lose their hands', dignity: 'newcomers live in fear of a knock at the door', exclusion: 'anyone with an accent is suspected', belong: 'families are split', sphere: 'people stop speaking to strangers', rent: 'rooms stand empty', budget: 'guards cost money and lost workers pay no tax',
    }, 'A {place} cellar hides a family from the constable', '{who} in {place} bring out bread for the people being put on the boat'),
  },
  'free-worship': {
    more: w('Every faith, and none, is protected.', {
      dignity: 'nobody has to hide a prayer', belong: 'small congregations open their doors', people: 'people come here to pray in peace', exclusion: 'faith no longer bars a person from work or office', sphere: 'different congregations learn to share a street', trust: 'the old church no longer speaks for all',
    }, 'A {place} constable cannot find the chapel everyone else can', '{who} in {place} mutter about the new bells'),
    less: w('One faith comes first and others are burdened or banned.', {
      dignity: 'people must hide how they pray', belong: 'their meeting houses are shut', exclusion: 'the wrong faith costs you work and office', people: 'some leave to pray elsewhere', separation: 'each faith keeps to its own streets', sphere: 'neighbors watch each other', anomie: 'faith becomes something to fight about',
    }, 'Hymns are heard under a {place} stable', '{who} kneel in the open street in {place}'),
  },
  'free-speech': {
    more: w('People may speak, print and meet as they like.', {
      sphere: 'papers, meetings and arguments spring up', voice: 'people can say what is wrong', patronage: 'printers name names', anomie: 'there are rumors and shouting at first', trust: 'the old ways are questioned out loud', standing: 'some of what they print is about you',
    }, 'A {place} printer prints the banned page and dares them', '{who} in {place} would like a quieter newspaper'),
    less: w('Papers are censored, meetings are banned and critics are punished.', {
      sphere: 'presses are locked and halls are shut', voice: 'people are afraid to speak', patronage: 'nobody dares print who took the money', trust: 'nobody believes the official paper', anomie: 'rumor takes the place of news', dignity: 'a joke can cost you your freedom', budget: 'censors and jails must be paid for', standing: 'silence is not the same as support',
    }, 'A song about the Steward is all over {place}, and nobody wrote it', '{who} in {place} hold up blank sheets of paper'),
  },
  'freedom-from-bondage': {
    more: w('Nobody may own another person or hold them by force.', {
      dignity: 'people who were held are free', wage: 'they are paid for their work', exclusion: 'the law no longer calls them property', belong: 'families can stay together', jobs: 'masters must hire or do without', voice: 'they can speak and go to court', health: 'they can rest and leave a cruel house',
    }, 'A {place} master sends his "servants" over the river before the law begins', '{who} in {place} demand money for the people they held',
    { idle: 'Nobody is legally held in bondage here any more, so there is little left to end.' }),
    less: w('People may be held, bought and made to work for nothing.', {
      dignity: 'people are treated as property', exclusion: 'the law calls them property', health: 'they are beaten, overworked and unfree', belong: 'families are sold apart', wage: 'they are paid nothing, and free workers must compete with that', safety: 'force is needed every day to keep it up', voice: 'they have no right to speak in court', people: 'those who can, run', anomie: 'it sets the whole city against itself', sphere: 'free and unfree cannot meet as neighbors',
    }, 'A lamp in a {place} window shows the way north', '{who} surround a {place} jail and bring a captive man out'),
  },
  'lenape-rights': {
    more: w('Treaties are kept and Lenape land is protected or given back.', {
      dignity: 'the promise made to the Lenape is kept', people: 'Lenape families can stay', safety: 'there is peace at the edge of town', homes: 'some land is not for sale', rent: 'there is less land to build on', budget: 'the city pays for land it takes', exclusion: 'Lenape neighbors have rights a court will hear', wage: 'people who sell land have less to sell',
    }, 'A surveyor\'s stakes keep walking west of {place} at night', '{who} in {place} say the woods are standing idle',
    { idle: 'No Lenape community still holds land inside the city, so the law comes too late to do much.' }),
    less: w('Lenape land is taken and treaties are broken.', {
      people: 'Lenape families are driven from their land', dignity: 'the promise made to the Lenape is broken', exclusion: 'no court will hear a Lenape claim', homes: 'the taken land is sold for lots', safety: 'the edge of town is no longer at peace', wage: 'people who deal in land grow rich', trust: 'people see what a treaty is worth', jobs: 'clearing and building take hands',
    }, 'A {place} Friend rides out to warn the Lenape', '{who} hold up the treaty belt in {place} and ask who signed it',
    { idle: 'No Lenape community still holds land inside the city. What could be taken was taken long ago.' }),
  },
  patrols: {
    more: w('More watchmen or police walk the streets.', {
      safety: 'someone is watching the corner', dignity: 'some people are stopped again and again', exclusion: 'a record or a rumor follows them to every door', budget: 'the watch must be paid', sphere: 'people go straight home', trust: 'people stop telling the watch what they know', anomie: 'there is less trouble in the street',
    }, 'The {place} watch is asleep in its box', '{who} in {place} count how often each of them was searched this week',
    { then: 'Some of the safety fades as people stop trusting the men in uniform.' }),
    less: w('There are fewer police, or none.', {
      safety: 'nobody comes when you shout', dignity: 'fewer people are stopped and searched', budget: 'fewer men are on the payroll', anomie: 'people settle scores themselves', jobs: 'some shops move to streets with a watch', exclusion: 'fewer people carry a record',
    }, '{place} shopkeepers hire a man with a stick', '{who} in {place} sit up all night with a lantern'),
  },
  'harsh-punishment': {
    more: w('Wrongdoers get longer and harder sentences.', {
      safety: 'some think twice, at first', dignity: 'small mistakes are punished like great ones', budget: 'prisons fill and must be paid for', people: 'more fathers and sons are gone', exclusion: 'a sentence follows a person for life', wage: 'nobody hires a man with a record', anomie: 'children grow up with a parent away', belong: 'families are split for years',
    }, 'A {place} jury will not convict a boy for a loaf', '{who} read out the names of the jailed on a {place} corner'),
    less: w('Punishment is lighter and aims to mend.', {
      safety: 'in time fewer people come out worse than they went in', dignity: 'a mistake is not the end of a life', exclusion: 'people can start again', budget: 'fewer cells must be paid for', wage: 'people keep their work', belong: 'families stay together',
    }, 'A {place} thief is sentenced to mend the window, and does it twice', '{who} in {place} say the thieves are laughing'),
  },
  'fair-courts': {
    more: w('Everyone gets a fair hearing, and officials can be questioned.', {
      dignity: 'nobody can be locked up on a man\'s word', voice: 'people can bring a complaint and win', patronage: 'officials must answer for what they do', exclusion: 'the court hears people it used to ignore', budget: 'lawyers and juries cost money', trust: 'people believe a verdict more', safety: 'some guilty people go free at first',
    }, 'A {place} officer loses his notes for the third time', '{who} in {place} say the lawyers are winning'),
    less: w('Officials may arrest and judge without a defense.', {
      dignity: 'anyone can be taken away', voice: 'there is nobody to complain to', patronage: 'nobody can question an official', exclusion: 'the poor and disliked are arrested first', trust: 'people stop believing a verdict', anomie: 'nobody knows what is safe to do', standing: 'people blame the one who signed it', sphere: 'people keep their thoughts at home',
    }, 'A {place} jailer leaves a door unlocked', '{who} wait all night outside the {place} lockup for a name'),
  },
  'weapon-limits': {
    more: w('Guns and other weapons are limited.', {
      safety: 'there are fewer guns in a quarrel', health: 'fewer people are shot', voice: 'some feel a right was taken from them', anomie: 'some owners refuse and hide them', budget: 'the city pays to collect them',
    }, 'One {place} attic holds nine muskets, "all antiques"', '{who} in {place} march with empty holsters'),
    less: w('People may arm themselves freely.', {
      safety: 'quarrels end in gunfire', health: 'more people are shot', anomie: 'people cross the street to avoid each other', trust: 'people rely on themselves and not the city', voice: 'some feel freer for it', budget: 'the wounded and the dead cost the city',
    }, 'A {place} tavern makes everyone hang their gun by the door', '{who} chalk an outline on a {place} pavement for every child shot'),
  },
  curfew: {
    more: w('People must keep to certain hours or places.', {
      safety: 'the streets are empty', belong: 'people cannot visit each other', sphere: 'meetings and evening classes stop', jobs: 'night trade and late shifts are lost', dignity: 'some must show a pass to walk home', exclusion: 'the rule is used on some more than others', solidarity: 'neighbors stop seeing each other', budget: 'somebody must ring the bell and check the streets', voice: 'an evening meeting is now a crime',
    }, '{place} goes visiting over the rooftops', '{who} bring chairs out to a {place} street after the bell'),
    less: w('People may go where they like, when they like.', {
      belong: 'evenings are for visiting again', sphere: 'streets and halls are busy at night', jobs: 'there is night trade', dignity: 'nobody is asked for a pass', safety: 'there is more noise and trouble after dark',
    }, 'One {place} constable still rings the bell out of habit', '{who} in {place} cannot sleep for the singing'),
  },
  defense: {
    more: w('The city drills, builds forts and readies for war.', {
      budget: 'guns, forts and drums cost money', safety: 'an enemy would think twice', jobs: 'the yards and gun shops are busy', people: 'young men are sent away and some do not come back', health: 'some come home hurt', wage: 'war orders make some people rich', voice: 'it is no time to complain, they are told', belong: 'families wait for letters',
    }, 'Every young man in {place} has developed a limp', '{who} in {place} will not send their sons'),
    less: w('The city puts down its arms and will not fight.', {
      budget: 'no guns or forts to pay for', safety: 'nothing guards the river', health: 'nobody comes home wounded', jobs: 'the gun shops close', belong: 'the sons stay home',
    }, 'A {place} club drills with broomsticks', '{who} in {place} ask who will stop a pirate'),
  },
  'moral-codes': {
    more: w('The law says how people should dress, rest, dance, marry or behave.', {
      trust: 'the rules match what the churches teach', belong: 'the dance, the game and the late supper are gone', voice: 'people watch what they do and say', dignity: 'some people are fined for being themselves', exclusion: 'those who live differently are marked out', jobs: 'shows and Sunday shops close', sphere: 'people keep to their own kind',
    }, 'A {place} prayer meeting has a fiddler and a dance floor', '{who} in {place} turn up to church in the wrong hats on purpose'),
    less: w('Those rules are lifted. People may live as they like.', {
      belong: 'there is dancing and company', voice: 'nobody polices a hat or a kiss', dignity: 'people can be themselves in the street', exclusion: 'those who live differently are left in peace', jobs: 'theatres, shops and halls open', trust: 'older people feel the ground move', anomie: 'nobody is quite sure of the rules',
    }, 'A {place} aunt goes on enforcing the old rules herself', '{who} in {place} pray loudly outside a dance'),
  },
  'clean-government': {
    more: w('City jobs go by merit, the books are open and bribes are punished.', {
      patronage: 'jobs and contracts can no longer be handed to friends', budget: 'less money disappears', trust: 'people see where their money goes', inertia: 'offices get people who know the work', access: 'an ordinary person can get an answer', sphere: 'the records are open to anyone', standing: 'people like a clean city hall', solidarity: 'the ward man with a favor and a turkey is gone',
    }, 'A {place} clerk\'s nephew scores full marks, in the clerk\'s handwriting', '{who} in {place} lose their man at City Hall'),
    less: w('Jobs and contracts go to friends, and the books are closed.', {
      patronage: 'offices are favors to be handed out', budget: 'money leaks out of every contract', trust: 'everyone knows the price of everything', access: 'nothing happens unless you know someone', sanitation: 'the street contract goes to a cousin with no broom', standing: 'people hold you to blame', exclusion: 'those without friends get nothing',
    }, 'One honest {place} clerk keeps a second set of books', '{who} dump unswept {place} dirt on the contractor\'s steps'),
  },
  'ward-power': {
    more: w('Each neighborhood decides more for itself.', {
      voice: 'the meeting is at the end of the street', solidarity: 'neighbors work on it together', sphere: 'people argue it out in the hall', separation: 'some neighborhoods use it to keep others out', budget: 'twelve small offices cost more than one', sanitation: 'pipes and streets stop at the ward line', inertia: 'the council no longer blocks everything',
    }, '{place} has declared itself a free port, in chalk', '{who} in {place} say the loudest neighbor now runs everything'),
    less: w('City Hall decides, and the neighborhoods are told.', {
      voice: 'decisions are made downtown', solidarity: 'the ward meeting has nothing to decide', sphere: 'the ward hall stands empty', budget: 'one office costs less than twelve', sanitation: 'the same crews serve every street', separation: 'no ward can shut its gates alone', inertia: 'everything waits on one desk',
    }, 'The {place} ward meeting goes on without permission', '{who} in {place} nail their own notice over the city\'s'),
  },
  'steward-power': {
    more: w('You rule by decree, with fewer elections and fewer limits.', {
      capital: 'nobody can say no to you', voice: 'nobody can vote you out', sphere: 'there is nothing left to debate', patronage: 'everything now depends on pleasing you', trust: 'a rule can change overnight', standing: 'people stop asking and start waiting', anomie: 'people see that rules bind everyone but one', inertia: 'the council is swept aside',
    }, 'A {place} clock is set to "Steward\'s time", an hour slow', '{who} carry an empty ballot box through {place}'),
    less: w('Your own power is limited, and you can be voted out.', {
      voice: 'people can remove a bad Steward', sphere: 'every decision is argued in public', patronage: 'no one stays long enough to build a machine', standing: 'people respect a Steward who accepts limits', capital: 'you must ask more often', trust: 'the rules bind the ruler too', inertia: 'more people can say no',
    }, 'A {place} alderman finds a way to serve a third "second term"', '{who} in {place} say nothing will ever get done'),
  },
  schools: {
    more: w('Schools open to more children, at less cost to families.', {
      learning: 'more children learn to read, write and reckon', budget: 'teachers and schoolhouses cost money', wage: 'schooled children grow into better-paid work', jobs: 'employers come for skilled hands', voice: 'people who read the news speak up', dignity: 'a poor child sits beside a rich one', belong: 'families meet at the school gate', material: 'a child in school brings home no pay',
    }, 'Half a {place} classroom has gone fishing', '{who} in {place} will not pay for other people\'s children'),
    less: w('Schools close, cost more or shut some children out.', {
      learning: 'fewer children go to school', wage: 'unschooled children grow into poor work', voice: 'fewer people can read what they sign', dignity: 'a poor child is told school is not for them', budget: 'the city pays fewer teachers', anomie: 'children are on the street all day', jobs: 'employers look for skilled hands elsewhere',
    }, 'A {place} grandmother teaches thirty children in her kitchen', '{who} hold lessons on the City Hall steps for {place}\'s children'),
  },
  arts: {
    more: w('Libraries, theatres, music and museums open to everyone.', {
      sphere: 'people of every sort sit in the same room', belong: 'there is somewhere to go and something to talk about', learning: 'there are books to borrow', voice: 'plays and songs say what people think', budget: 'books and halls cost money', jobs: 'players, printers and painters find work',
    }, 'A {place} library book comes back after nineteen years', '{who} in {place} say a statue does not fill a stomach'),
    less: w('Theatres, libraries and music are closed or banned.', {
      sphere: 'there is nowhere to hear a new idea', belong: 'evenings are quiet and long', learning: 'the books are locked away', voice: 'nobody can say it in a song', jobs: 'players and printers are out of work', budget: 'the halls no longer cost a thing',
    }, 'A full play is performed in a {place} barn, very quietly', '{who} read banned books aloud under a {place} street lamp'),
  },
  festivals: {
    more: w('The city holds feasts and shared holidays.', {
      belong: 'everyone is invited', solidarity: 'neighbors plan it together all year', budget: 'somebody pays for the fireworks', anomie: 'the year has a shape again', sphere: 'streets that never meet dance together', sanitation: 'somebody has to sweep up after', safety: 'some people celebrate too hard',
    }, 'The {place} parade has been going for three days', '{who} in {place} would like to get some sleep'),
    less: w('Public celebrations are forbidden.', {
      belong: 'there is nothing to look forward to', solidarity: 'neighbors have no reason to meet', anomie: 'one week is just like the next', sphere: 'streets keep to themselves', dignity: 'people are fined for dancing at a wedding', budget: 'the city saves the cost of the fireworks',
    }, '{place} holds a "very large picnic" with drums', '{who} fill a {place} street with silent dancing'),
  },
  'family-support': {
    more: w('Parents, new babies and old people get help.', {
      health: 'mothers, babies and grandparents are looked after', material: 'a new baby no longer empties the purse', belong: 'families have time for each other', people: 'more babies live and more families stay', budget: 'the city pays the support', learning: 'children start school fed and ready',
    }, 'A {place} couple claim support for six children, two of them cats', '{who} in {place} ask why they should pay for cradles'),
    less: w('Births are limited, or families are burdened or broken up.', {
      belong: 'the law stands between parents and children', dignity: 'the city decides what a family may be', health: 'mothers hide and go without care', people: 'fewer children are born and families leave', anomie: 'people fear the knock at the door', material: 'families pay fines for their children',
    }, 'A {place} baby is introduced to the inspector as a cousin', '{who} fill a {place} street with cradles'),
  },
  transit: {
    more: w('Ferries, cars and trains run more often and cost less.', {
      access: 'people can reach work, school and each other', jobs: 'a worker can reach more jobs and a shop more customers', burden: 'families can live where it is cheaper and ride in', budget: 'fares no longer cover the cost', separation: 'the lines tie far streets together', sphere: 'everyone rides in the same car', people: 'the city can spread along the lines', rent: 'houses near a stop are wanted',
    }, 'A {place} man has ridden since breakfast because it is warm', '{who} in {place} say they pay for a line they never ride'),
    less: w('Rides are cut or cost more.', {
      access: 'people cannot get where they need to go', jobs: 'workers cannot reach the work', burden: 'people must pay to live close in', separation: 'far streets are cut off', budget: 'the city pays for fewer runs', sphere: 'people only meet their own street', wage: 'some must take worse work nearby',
    }, 'A {place} baker runs his own wagon with benches in it', '{who} walk from {place} to work in one long line'),
  },
  streets: {
    more: w('Streets are paved, lit and made easy to walk.', {
      safety: 'there are lamps, and you can see who is coming', sanitation: 'paved streets drain and can be swept', jobs: 'carts and customers can get through', budget: 'stone, lamps and crews cost money', health: 'people walk more and fall less', rent: 'people pay more to live on a good street',
    }, 'A {place} lamp lights one alderman\'s front door very well', '{who} in {place} have mud and dug-up stones for a third month'),
    less: w('The streets are left to go to mud and holes.', {
      safety: 'it is dark and full of holes', sanitation: 'the street does not drain', jobs: 'carts and customers stay away', health: 'people fall and fevers breed in the puddles', budget: 'the city saves on stone and lamps', quality: 'houses go down with the street',
    }, '{place} plants cabbages in the potholes', '{who} launch a small boat in a {place} pothole'),
  },
  'motor-traffic': {
    more: w('Roads and parking for cars come first.', {
      jobs: 'trucks and drivers can get everywhere', separation: 'the new road cuts neighborhoods apart', solidarity: 'streets people knew are cleared or cut in two', sanitation: 'exhaust and noise fill the streets', health: 'the air is worse and people walk less', homes: 'houses come down for lanes and parking', people: 'families can drive in from farther out, so they move out', budget: 'highways cost money every year', safety: 'fast traffic kills people',
    }, 'A {place} "loading zone" has not been loaded since spring', '{who} stand in front of the bulldozers in {place}',
    { idle: 'There are no motor cars yet. The law will wait for them.' }),
    less: w('Cars and trucks are limited or kept out.', {
      sanitation: 'there is less smoke and noise', health: 'the air is better and people walk', safety: 'children can cross the street', jobs: 'deliveries and drivers have a harder time', solidarity: 'people stop and talk in the road', sphere: 'the street is a place again', budget: 'drivers pay a charge', material: 'getting about by car costs more',
    }, 'A {place} car goes about dressed as a bus', '{who} in {place} say nobody can get to their shop',
    { idle: 'There are no motor cars yet. The law will wait for them.' }),
  },
  'common-ownership': {
    more: w('The city or its people own things that private owners used to.', {
      material: 'no one takes a profit on what everyone needs', burden: 'more homes and services are run at cost', wage: 'the old owners lose their profit', budget: 'the city buys it first and earns from it later', jobs: 'some investors stay away', solidarity: 'people share what they look after', sanitation: 'pipes and crews go to poor streets too', patronage: 'there are more city jobs to hand out',
    }, 'The {place} common has one hundred cows and no grass', '{who} in {place} want their works back'),
    less: w('Public things are sold to private owners.', {
      budget: 'the sale brings in money once', material: 'the new owner wants a profit', burden: 'public rooms are sold and let for more', wage: 'the buyers do well', sanitation: 'the new owner serves the streets that pay', solidarity: 'what was shared now has a gate', jobs: 'new owners invest where it pays',
    }, '{place} children go on swimming in the sold pond', '{who} chain themselves to a pump in {place}',
    { then: 'The money from the sale comes once. The bills come every year.' }),
  },
  animals: {
    more: w('Animals must be treated kindly and kept well.', {
      belong: 'people like to live among well-kept animals', sanitation: 'fewer dead and stray animals lie about', wage: 'carters and butchers must spend more on care', jobs: 'some stables and yards close', budget: 'somebody must check the stables',
    }, 'A {place} horse now has a day off and its owner does not', '{who} in {place} ask who will be kind to the carter'),
    less: w('Animals may be used, removed or got rid of freely.', {
      sanitation: 'carcasses and droppings are left where they fall', belong: 'people hate to see it', health: 'strays and rats spread sickness', jobs: 'yards and stables have fewer rules', safety: 'packs of strays roam at night',
    }, 'A {place} school has nineteen "stuffed" cats, all breathing', '{who} in {place} hide the dogs'),
  },
  symbol: {
    more: w('Everyone has one more odd duty to remember.', {
      belong: 'people tire of being told', voice: 'it feels foolish to be fined for this', standing: 'people wonder if you have too little to do', sphere: 'at least it gives everyone something to talk about', budget: 'somebody has to check',
    }, '{place} obeys in the silliest way it can find', '{who} in {place} hold a contest for doing it worst'),
    less: w('The city has a new custom.', {
      belong: 'it gives neighbors a reason to smile', solidarity: 'streets try to outdo each other', sphere: 'strangers have something to talk about', budget: 'it costs the city a little', standing: 'people like a Steward who can laugh',
    }, 'One {place} street does it on the wrong day, and better', '{who} in {place} think it beneath them, and are seen doing it'),
  },
};

export interface LeverWords {
  up: string;
  down: string;
  /** Which way is good for the people who feel it. 0 if it depends on who you are. */
  good: 1 | -1 | 0;
  /** A shift this large is worth a sentence. */
  worth: number;
}

/** How each number reads when it moves. */
export const LEVER_WORDS: Record<Lever, LeverWords> = {
  rent: { up: 'Land and rents get dearer', down: 'Land and rents get cheaper', good: -1, worth: 1.2 },
  burden: { up: 'Rent takes more of people\'s pay', down: 'Rent takes less of people\'s pay', good: -1, worth: 0.8 },
  wage: { up: 'Pay goes up', down: 'Pay goes down', good: 1, worth: 0.6 },
  material: { up: 'People have more to live on', down: 'People have less to live on', good: 1, worth: 0.7 },
  health: { up: 'People are healthier', down: 'More people are ill or hurt', good: 1, worth: 0.8 },
  belong: { up: 'People see more of each other', down: 'People see less of each other', good: 1, worth: 0.8 },
  dignity: { up: 'People are treated with more respect', down: 'People are treated with less respect', good: 1, worth: 0.8 },
  voice: { up: 'More people are heard', down: 'Fewer people are heard', good: 1, worth: 0.8 },
  access: { up: 'More doors are open to people', down: 'More doors are closed to people', good: 1, worth: 0.8 },
  exclusion: { up: 'More people are shut out', down: 'Fewer people are shut out', good: -1, worth: 0.8 },
  vote: { up: 'More people can vote', down: 'Fewer people can vote', good: 1, worth: 1 },
  people: { up: 'More people live here', down: 'Fewer people live here', good: 0, worth: 8 },
  homes: { up: 'There are more homes', down: 'There are fewer homes', good: 1, worth: 8 },
  jobs: { up: 'There is more work', down: 'There is less work', good: 1, worth: 6 },
  quality: { up: 'Houses are in better repair', down: 'Houses fall into disrepair', good: 1, worth: 0.8 },
  budget: { up: 'The treasury gains', down: 'The treasury pays', good: 1, worth: 2 },
  safety: { up: 'Streets are safer', down: 'Streets are more dangerous', good: 1, worth: 0.8 },
  sanitation: { up: 'Streets and water are cleaner', down: 'Streets and water are dirtier', good: 1, worth: 0.8 },
  learning: { up: 'Children learn more', down: 'Children learn less', good: 1, worth: 0.8 },
  ownership: { up: 'More families own their home', down: 'Fewer families own their home', good: 1, worth: 0.8 },
  anomie: { up: 'Life feels less settled', down: 'Life feels more settled', good: -1, worth: 0.8 },
  solidarity: { up: 'Neighbors help each other more', down: 'Neighbors help each other less', good: 1, worth: 0.8 },
  sphere: { up: 'People of different kinds meet more', down: 'People of different kinds meet less', good: 1, worth: 0.8 },
  trust: { up: 'People trust the city\'s order more', down: 'People trust the city\'s order less', good: 1, worth: 0.8 },
  separation: { up: 'People live farther apart by class and origin', down: 'People live closer together across class and origin', good: -1, worth: 0.8 },
  patronage: { up: 'More favors are traded at City Hall', down: 'Fewer favors are traded at City Hall', good: -1, worth: 1 },
  inertia: { up: 'City offices grow slower', down: 'City offices work faster', good: -1, worth: 1 },
  standing: { up: 'Your standing rises', down: 'Your standing falls', good: 1, worth: 0.4 },
  capital: { up: 'You can act more often', down: 'You can act less often', good: 1, worth: 1 },
};
