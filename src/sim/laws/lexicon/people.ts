import type { DistrictId } from '../../types';
import type { InstrumentId, LawGroup, LawPlace } from '../types';

export interface People {
  group?: LawGroup;
  /** What a rule that singles these people out is about: women, women's rights. */
  standing?: InstrumentId;
  /** People already on top. "Only" for them shuts out these others. */
  shutsOut?: InstrumentId;
  /** Being hard on them is what `standing` promotes: a ban on landlords is ownership for others. */
  opposite?: true;
}

export const PEOPLE: readonly (readonly [People, string])[] = [
  [{ group: 'landlords', standing: 'rent-limits', opposite: true }, 'landlord, landlady, property owner, building owner, slumlord, letting agent, estate agent, house owner'],
  [{ group: 'merchants', standing: 'open-trade' }, 'merchant, shopkeeper, shop owner, trader, tradesman, storekeeper, store owner, employer, boss, business owner, factory owner, mill owner, manufacturer, banker, industrialist, seller, dealer, company owner, owner of ~ mill, owner of ~ factory, baker, butcher, grocer, brewer, tavern keeper, innkeeper, ship captain, shipowner, small business owner, ceo, capitalist'],
  [{ group: 'merchants', standing: 'general-tax', opposite: true, shutsOut: 'equal-treatment' }, 'rich, mansion owner, mansion, wealthy, rich people, wealthy people, millionaire, billionaire, the rich, aristocrat, nobleman, nobility, gentry, one percent, top 1 percent, top one percent, elite, trillionaire, heir, gentleman, gentlemen, gentlefolk'],
  [{ group: 'artisans', standing: 'training' }, 'artisan, painter, actor, craftsman, craftsmen, weaver, cobbler, shoemaker, carpenter, mason, bricklayer, blacksmith, cooper, tailor, seamstress, journeyman, printer man, silversmith, potter, plumber, electrician, mechanic, farmer, yeoman'],
  [{ group: 'laborers', standing: 'fair-pay' }, 'worker, home aide, farm hand, aide, home health aide, adjunct, delivery rider, courier, motorman, motormen, streetcar men, trolley men, ropewalk worker, weaver at, laborer, workman, workmen, working man, working men, working people, working class, workingman, working folk, dockworker, docker, stevedore, longshoreman, miner, millhand, mill hand, factory hand, sailor, seaman, mariner, porter, servant, maid, cook, employee, staff, day laborer, bricklayers, waiter, waitress, delivery driver, janitor, cleaner man, washerwoman, garbage man, trash collector, sanitation worker, teamster, warehouse worker, farmhand, hired hand, gig worker, intern, bus driver, unemployed, jobless'],
  [{ group: 'poor', standing: 'poor-relief' }, 'poor, the poor, poor people, poor folk, poor family, pauper, beggar, begging, beg, panhandle, panhandler, panhandling, vagrant, vagabond, homeless, homeless people, homeless person, needy, tramp, hobo, bum, destitute, low income, low income family, low income people, the hungry, debtor, squatter, urchin, ragged, down and out, unhoused, street people, on benefits, on welfare, welfare recipient, tenant on relief, have nots, less fortunate, those in need'],
  [{ group: 'excluded', standing: 'equal-treatment' }, 'black, black people, black man, black person, black citizen, negro, colored, colored people, african, african american, people of color, person of color, minority, minorities, nonwhite, free black, mulatto, moor, gay, gay people, homosexual, homosexuality, lesbian, bisexual, queer, trans, transgender, trans people, lgbt, lgbtq, disabled, disabled people, disability, handicapped, cripple, crippled, blind, deaf, deaf people, lame, romani, gypsy, outcast, ex con, ex convict, ex offender, former prisoner, felon, criminals, former slave, mixed race, puerto rican, latino, hispanic, redhead, red haired, left handed, short people, tall people, ugly people, fat people, stupid people'],
  [{ group: 'newcomers', standing: 'newcomers' }, 'immigrant, climate refugee, immigration, migrant, newcomer, foreigner, foreign born, stranger, refugee, alien, asylum seeker, acadian, irish, irishman, irishmen, irish people, german, italian, chinese, polish, russian, ukrainian, mexican, dutch, swede, swedish, scots, scottish, ulster, ulsterman, vietnamese, cambodian, indian immigrant, haitian, dominican, puerto ricans, venezuelan, syrian, foreign worker, foreign laborer, undocumented, undocumented people, illegal immigrant, illegals, illegal alien, outsider, settler, new arrival, new yorker, new yorkers, new jersey people, english people, french, spaniard, greek, japanese, korean, asian, arab, african immigrant, newly arrived, transplants, people from ~ jersey, people from new york, people from other country, anyone from ~ jersey, passenger off ship'],
  [{ group: 'women', standing: 'womens-rights' }, 'woman, women, lady, ladies, girl, wife, wives, female, daughter, widow, spinster, maiden, girlfriend, sister, unmarried woman, married woman, females'],
  [{ group: 'children' }, 'child, children, kid, teenager, minor, boy, infant, baby, toddler, student, pupil, schoolchild, schoolchildren, young people, young person, youngster, juvenile, son, orphan, grade schooler, middle schooler, high schooler'],
  [{ group: 'elders', standing: 'family-support' }, 'elder, old people, old person, old folk, old man, old woman, old men, old women, senior, senior citizen, aged, grandparent, grandma, grandpa, granny, pensioner, retiree, retired people, boomers'],
  [{ group: 'faith-minorities', standing: 'free-worship' }, 'catholic, roman catholic, papist, romanist, jesuit, jew, jewish, jewish people, muslim, moslem, mohammedan, hindu, sikh, buddhist, atheist, nonbeliever, non believer, baptist, methodist, mennonite, moravian, amish, dunker, presbyterian, dissenter, sect, mormon, jehovah witness, religious minority, non christian, non quaker, heathen, unbeliever, pagan people, evangelical'],
  [{ group: 'enslaved', standing: 'freedom-from-bondage' }, 'slave, enslaved, enslaved people, enslaved person, the enslaved, bondsman, bondsmen, bondswoman, bondman, indentured, indentured servant, bound servant, bound laborer, runaways, people in bondage, those in bondage, human property'],
  [{ group: 'lenape', standing: 'lenape-rights' }, 'lenape, lenni lenape, delaware indian, delawares, indian, native people, native american, the natives, native, indigenous, indigenous people, first people, first nations, original people, unami, tribes, susquehannock, conestoga'],
  [{ shutsOut: 'equal-treatment', group: 'excluded' }, 'white, white people, white man, white men, white person, white citizen, whites, white freemen, white freeman, landowner may, freeholder, man of property, men of property, property owners only'],
  [{ standing: 'family-support' }, 'family, mother, young family, new parents, single mother, large families'],
  [{ shutsOut: 'womens-rights', group: 'women' }, 'man, men, free man, freeman, freemen, male, gentlemen only, males, husband, father, fathers, boys only'],
  [{ shutsOut: 'newcomers', group: 'newcomers' }, 'citizen, native born, americans, american, true american, locals, real americans, philadelphians, native philadelphian, english speaker, englishman, englishmen, born here'],
  [{ shutsOut: 'free-worship', group: 'faith-minorities', standing: 'free-worship' }, 'quaker, friends of the meeting'],
  [{ shutsOut: 'free-worship', group: 'faith-minorities' }, 'christian, protestant, anglican, church member, believers, church of england, puritan, good christian'],
];

/** People a rule may name who have no standing of their own; `standing` still says what helping them means. */
export const NEUTRAL_PEOPLE = 'from now on, city limits, lose money, losing money, make money, stay home, at home, go home, come home, take home, drive home, car horse, equal thirds, equal parts, common rate, usual rate, at ~ own cost, at ~ own expense, with full pay, with pay, pre flood, market value, municipally owned, union crew, union labor, parking money, parking revenue, people, person, everyone, anybody, anyone, somebody, someone, resident, neighbor, folk, household, soul, public, human, every man, whoever, those, owner, driver, official, politician, councilman, member, buyer, customer, police officer, soldier, teacher, tenant, renter, doctor, nurse, priest, guest, visitor, rich and poor, rich or poor, young and old, out loud, read aloud, loud and clear, read out loud';

const AREA = (place: LawPlace, words: string) => [place, words] as const;
const IN = (id: DistrictId, words: string): readonly [LawPlace, string] => [[id], words];

export const PLACES: readonly (readonly [LawPlace, string])[] = [
  IN('old-city', 'old city, dock ward, society hill, olde city, penns landing, front street, second street, head house, elfreths alley, old town, historic district of old city, dock street, independence hall, dock creek'),
  IN('center-square', 'center city, center square, city center square, rittenhouse, rittenhouse square, city hall area, logan square, chinatown, seventh ward, washington square west, market east, broad and market, the gayborhood, gayborhood, broad street, market street, reading terminal'),
  IN('southwark', 'southwark, queen village, bella vista, pennsport, wicaco, italian market, south street, headhouse'),
  IN('moyamensing', 'moyamensing, point breeze, hawthorne, grays ferry, graduate hospital, bainbridge street'),
  IN('northern-liberties', 'northern liberties, no libs, nolibs, callowhill, campington'),
  IN('kensington', 'kensington, kenzo, fishtown, shackamaxon, port richmond, kenso, kensignton, k and a, harrowgate, fishtown and kensington'),
  IN('spring-garden', 'spring garden, fairmount, francisville, brewerytown, north broad, poplar, girard avenue, art museum area, strawberry mansion, north philly, north philadelphia'),
  IN('germantown', 'germantown, gtown, mount airy, mt airy, chestnut hill, nicetown, northwest philly, west oak lane, germanton'),
  IN('frankford', 'frankford, frankfort, northeast philly, the northeast, northeast philadelphia, mayfair, tacony, bridesburg, holmesburg'),
  IN('manayunk', 'manayunk, roxborough, east falls, flat rock, yunk, mannayunk'),
  IN('west-philly', 'west philly, west philadelphia, university city, blockley, cobbs creek, hamilton village, powelton, clark park, mantua, west side, overbrook, black bottom, kingsessing, eastwick, southwest philly'),
  IN('passyunk', 'passyunk, south philly, south philadelphia, east passyunk, girard estate, the navy yard, navy yard, packer park, pashyunk, league island'),
  AREA('core', 'downtown, city center, in the center, inner city, central district, middle of town, center of town, center of the city, center of philadelphia, heart of the city, the core, business district, built up part, built up area, town center'),
  AREA('outer', 'outskirts, suburb, outer district, outer ward, edge of town, outlying, outlying district, countryside, out of town, uptown, far from ~ center, the liberties lands, outer neighborhood, rural, edge of the city, outside the city, outer part'),
  AREA('river', 'river ward, river wards, waterfront, riverfront, along ~ river, by the river, near the river, riverside, docks, the docks, wharves, the wharf, delaware waterfront, along the delaware, along the schuylkill, along ~ schuylkill, along ~ delaware, on the river, river district, harborside, port district'),
  AREA('poorest', 'poorest district, poorest neighborhood, poor neighborhood, poor part, poor district, poorest part, poorest ward, poor ward, worst neighborhood, worst off, slums, struggling neighborhood, low income neighborhood, low income area, poor area, most violent corner, rough neighborhood, rough part, bad neighborhood, wrong side of the tracks, neglected neighborhood, disinvested neighborhood, neediest, ghettos, bad part of town, poor block'),
];

/** Places a clause names only as the setting: "no smoking in parks". */
export const SETTINGS = 'for, in, at, near, on, inside, around, outside, within, by, under, across, along, beside, through, from, into, during, next, upon, about, over, past, beyond, against';

/** Things not yet in the world, or gone from it: [first year, words, last year]. */
export const ERAS: readonly (readonly [first: number, words: string, last?: number])[] = [
  [1900, 'car, cars, motorist, parking, parking lot, parking garage, gas station, truck, motorcycle, taxi, uber, lyft, parking meter, speed camera, motor vehicle, traffic jam, highway, expressway, suv, congestion charge, congestion pricing'],
  [1832, 'train, trains, railroad, railway, locomotive'],
  [1858, 'streetcar'],
  [1907, 'subway, elevated train, el train'],
  [1831, 'bus, buses'],
  [1905, 'bus lane, airplane, plane'],
  [1880, 'electricity, electric light, light bulb'],
  [1878, 'phone, telephone, phones'],
  [1995, 'internet, wifi, website, email, online, social media, smartphone, phone camera, facebook, twitter, tiktok, instagram, video game, amazon, laptop, text message'],
  [1950, 'television, tv, computer, computers, plastic, plastic bag, plastic straw, credit card, microwave, nuclear, nuclear weapon, nuclear bomb'],
  [1920, 'radio'],
  [2010, 'vape, vaping, airbnb, e scooter, gig worker, crypto, bitcoin, robotaxi, waymo, drone, drones'],
  [2022, 'ai, artificial intelligence, chatgpt, chatbot'],
  [1970, 'solar panel, solar panels, wind turbine, video camera, security camera, cctv, surveillance camera'],
  [1897, 'movie, cinema, film'],
  [1798, 'vaccine, vaccination, vaccinate, vaccine mandate'],
  [1945, 'fluoride'],
  [1845, 'police officer, police force, police station'],
  [1801, 'waterworks, water main'],
  [1869, 'bicycle, bike, bike lane'],
  [1960, 'charter school, airplane ticket, birth control pill, the pill, heat pump'],
  [1880, 'cigarette'],
  [1885, 'skyscraper, high rise'],
  [1902, 'air conditioning'],
  [1682, 'slave, slavery, enslaved, slave trade, slave market, slave catcher, runaway slave, indentured servant', 1865],
];
