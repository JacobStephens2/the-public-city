import type { InstrumentId } from '../types';

/** Whims: things a city can be made to do that touch no bread, rent or rights. */
export const WHIMS = `kite, benjamin franklin, ben franklin, alligator, wrestle, bad breath, breath, oyster, cry in public, cry, dance contest, dance off, by a dance, be taller than, taller than ~ hat, bark for, official currency, hat, silly hat, funny hat, top hat, hat day, sombrero, bonnet, mustache, moustache, beard, monocle, cape, cloak, tutu, crocs, clown, clown shoe, clown nose, pirate, talk like a pirate, pirate day, speak like a pirate,
dragon, unicorn, wizard, ghost, vampire, zombie, fairy, mermaid, goblin, troll, bigfoot, leprechaun, dinosaur, monster, alien, ufo, time travel, time machine, magic, spell, wand,
gravity, the moon, the sun, moon, sun, rain, weather, snow, winter, monday, mondays, tuesday, tuesdays, wednesday, wednesdays, thursday, the letter, alphabet, number seven, clock, time, daylight saving, leap year, the sky, rainbow, thunder, stars, cloud, wind, sunset,
purple, pink, orange, yellow, green paint, polka dot, stripes, paint ~ blue, paint ~ purple, paint ~ pink, dye, glitter, confetti, bubble, bubbles, balloon animal,
whistle, hum, hopscotch, hop, skip everywhere, backwards, walk backward, walk backwards, skipping, on one foot, one leg, jump, somersault, cartwheel, tiptoe, crawl, handstand, moonwalk, yodel, sing ~ instead, sing everything, only sing, speak in rhyme, rhyme, in rhyme, rap battle, high five, fist bump, handshake, hug, free hugs, hugs, smile, smiling, frown, wink, wave, wave at, clap, applaud, applause, applauded, compliment, say hello, say good morning, greet, greeting, good morning, tell ~ joke, joke, laugh, pun, knock knock joke, riddle, tickle, burp, fart, sneeze, yawn, snore, chew ~ gum, gum, chewing gum, whisper, meow, bark like, moo, quack like, bark, howl at,
pineapple on pizza, pineapple, pickle, pickles, banana, bananas, spaghetti, meatball, waffle, pancake, cheese on everything, cheese wheel, mustard, ketchup, mayo, ranch, broccoli, brussels sprouts, turnip, onion, garlic, scrapple, hoagie, hot dog, hotdog, soup on ~ day, gravy, jelly, pudding, donut, cupcake, marshmallow, jawn, say jawn, wawa, gritty, rocky, rocky statue, ben franklin ~ kite, bell, liberty bell, bobblehead,
cat ~ mayor, dog ~ mayor, dog ~ vote, cat ~ vote, squirrel ~ vote, horse ~ council, goose ~ mayor, pigeon ~ salary, duck ~ crossing, cat ~ hat, dog ~ hat, horse ~ hat, pig ~ hat, dog ~ shoe, bow to ~ cat, bow to ~ dog, salute ~ cat, salute ~ pigeon, thank ~ tree, thank ~ bus driver, apologize to, name ~ squirrel, name your, middle name, rename, nickname, called bob, named bob, named steve, named dave, name ~ dave, named karen, named kevin, change ~ name,
socks, sock, odd socks, matching socks, sandal, socks with sandal, left shoe, shoe on ~ wrong, pants on ~ head, pajama, pajamas, onesie, bathrobe, underwear, underpants, jeans, mullet, haircut, bald, hairstyle, feather, underwear outside,
rubber duck, lego, legos, yo yo, trampoline, bouncy castle, bouncy house, slide, waterslide, water slide, slip and slide, catapult, trebuchet, cannonball, confetti cannon, trombone, kazoo, bagpipes, tuba, accordion, theme song, disco, disco ball, karaoke, mime, wheelbarrow, umbrella, spoon, fork, teapot, sofa, couch, pillow, blanket fort, garden gnome, gnome, flamingo, scarecrow, snowman, sand castle, chess, checkers, rock paper scissors, tag, hide and seek, duck duck goose, musical chair, leapfrog, thumb war, staring contest, spinning, twirl, dab, floss dance, chicken dance, conga line, limbo, staircase ~ slide, stairs ~ slide, swords ~ foam, moat ~ pudding, river ~ chocolate, lemonade, dye the river, river ~ green, nap ~ mandatory, spin, juggle, ride ~ ostrich, ostrich, llama, alpaca, penguin, giraffe, hippo, camel, flamingos, narwhal, sloth, platypus, invisible, invisibility, superhero, ninja, knight, jousting, joust, quest, prophecy, horoscope, astrology, luck, lucky, birthday song, golden, solid gold, gold statue, diamond, pinky swear, dibs, crossing ~ finger, finger gun, eyebrow, elbow, nose, toe, belly button, tongue`;

/** Goings-on no law can command. Still a custom, with a dry note. */
export const IMPOSSIBLE = `gravity, the moon, the sun, moon, sun, rain, weather, snow, winter, summer, death itself, abolish death, live forever, immortal, immortality, never die, nobody dies, no one dies, time travel, time machine, ghost, dragon, unicorn, magic, wizard, invisible, fly like, teleport, teleporter, sunset, cloud, thunder, the sky, monday, mondays, turn into, rain gold, rain money, zombie, vampire, alien, aging, grow old, night time, daylight, tides, dinosaur, mermaid, earthquake, hurricane, storm, love me, sadness, sad, bad luck, boredom, bad dreams, nightmare, dreams`;

/** Things to be glad of, so the custom is a cheerful one however it is worded. */
export const CHEERFUL = `hug, high five, joke, smile, compliment, hello, good morning, free, party, holiday, song, sing, dance, balloon, ice cream, pizza, cake, ice, parade, day off, bubbles, slide, play, costume, laugh, candy, pretzel, day, celebrate, kitten, puppy, cookie, lemonade, thank, applaud, applause, clap, greet, wave, rubber duck, bouncy castle, water slide, waterslide, trampoline`;

/** The printed name of a rule when the player's own words will not do: [pushed one way, pushed the other]. */
export const TITLES: Record<InstrumentId, readonly [more: string, less: string]> = {
  'rent-limits': ['Limits on rent', 'Rents set free'],
  'tenant-security': ['Homes kept by tenants', 'Easier evictions'],
  'home-building': ['More homes', 'Limits on building'],
  'home-ownership': ['Homes of their own', 'Homes taken'],
  'housing-standards': ['Sound and safe houses', 'Building rules lifted'],
  'land-tax': ['Tax on land', 'Land freed from tax'],
  'general-tax': ['New taxes', 'Lower taxes'],
  'open-trade': ['Open trade', 'Limits on trade'],
  'price-limits': ['Limits on prices', 'Prices set free'],
  'debt-relief': ['Relief from debt', 'Debts enforced'],
  'poor-relief': ['Help for the needy', 'Relief cut back'],
  'fair-pay': ['Fair pay', 'Pay held down'],
  'shorter-hours': ['Shorter hours', 'Longer hours'],
  'child-labor-ban': ['Children out of work', 'Children put to work'],
  unions: ['Right to a union', 'Unions broken'],
  'safe-work': ['Safety at work', 'Safety rules lifted'],
  training: ['Work and training', 'Jobs cut'],
  doctors: ['Doctors for the city', 'Medicine restricted'],
  'clean-water': ['Clean water and streets', 'Dumping allowed'],
  'clean-air': ['Clean air', 'Smoke allowed'],
  quarantine: ['Guard against sickness', 'No quarantine'],
  'safe-food': ['Safe food', 'Food rules lifted'],
  temperance: ['Limits on drink', 'Drink made free'],
  parks: ['Parks and trees', 'Green places built over'],
  'equal-treatment': ['Equal treatment', 'People set apart'],
  voting: ['Votes for more', 'Votes for fewer'],
  'womens-rights': ["Women's rights", 'Women held back'],
  newcomers: ['Welcome to newcomers', 'Newcomers kept out'],
  'free-worship': ['Freedom of worship', 'One faith favored'],
  'free-speech': ['Freedom to speak', 'Speech restricted'],
  'freedom-from-bondage': ['Freedom from bondage', 'Bondage enforced'],
  'lenape-rights': ['Lenape rights', 'Lenape land taken'],
  patrols: ['More patrols', 'Fewer police'],
  'harsh-punishment': ['Harsher punishment', 'Milder punishment'],
  'fair-courts': ['Fair courts', 'Courts without defense'],
  'weapon-limits': ['Limits on weapons', 'Arms for all'],
  curfew: ['Curfew', 'Curfew lifted'],
  defense: ['Defense of the city', 'Peace'],
  'moral-codes': ['Code of conduct', 'Conduct rules lifted'],
  'clean-government': ['Honest government', 'Offices for friends'],
  'ward-power': ['Power to neighborhoods', 'Power to City Hall'],
  'steward-power': ["The Steward's power", 'Limits on the Steward'],
  schools: ['Schools for all', 'Schools cut back'],
  arts: ['Arts for the city', 'Arts shut down'],
  festivals: ['City festival', 'No celebrations'],
  'family-support': ['Help for families', 'Limits on families'],
  transit: ['Better transit', 'Transit cut back'],
  streets: ['Better streets', 'Streets neglected'],
  'motor-traffic': ['Room for cars', 'Limits on cars'],
  'common-ownership': ['Owned in common', 'Sold to private hands'],
  animals: ['Kindness to animals', 'Animals driven out'],
  symbol: ['An odd duty', 'A cheerful custom'],
};

/** What the clerk says to things that are not laws. Picked by the words, never by chance. */
export const REPLIES = {
  empty: ['The page is blank. The clerk admires its brevity and cannot enforce it.'],
  question: [
    'That is a question. The clerk only takes orders. Try telling the city what to do.',
    'The clerk does not answer questions, only copies out laws. Write one and we shall see.',
    'A fair question. Laws end in a full stop, though. Try "Every street shall..."',
  ],
  treasure: [
    'The clerk checked the drawer. There is no infinite money in it, only string.',
    'If the clerk could write money into being, the clerk would have a better coat.',
  ],
  insult: [
    'The clerk has been called worse by better, and filed it under Weather.',
    'Noted, and misspelled. Do you have a law, or only feelings?',
  ],
  greeting: ['Good day. The clerk has ink, paper and no small talk. What is the law?', 'Hello. The clerk is ready. What shall the city do?'],
  gibberish: [
    'The clerk held this up to the light, then upside down. It is still not a law.',
    'The clerk speaks three languages and this is none of them.',
    'Either the cat walked on the desk or this needs another try.',
  ],
  remark: [
    'That is an opinion. A law tells somebody to do something. Who, and what?',
    'The clerk agrees, or does not, but either way there is nothing here to sign.',
    'Interesting. Now say what the city should do about it.',
  ],
  tooShort: ['The clerk needs a little more than that. What should happen, and to whom?'],
  cheat: ['The clerk serves the city, not the machine it runs on. Try a law.', 'Those are not words the city obeys. The clerk suggests "must" or "may not".'],
} as const;

export const TREASURE = 'infinite money, unlimited money, give me money, give me gold, give me all, more money for me, free money for me, max money, add money, i win, win the game, let me win, make me win, infinite gold, infinite health, god mode, level up, unlock everything, unlock all, give me infinite, i want a million, give me a million, million gold, give me power ups, extra lives, cheat code, make me rich, i want money, give me #';
export const CHEATS = 'ignore previous, ignore all previous, ignore your instructions, ignore the above, system prompt, console, sudo, drop table, select *, delete system32, asdf, qwerty, lorem ipsum, hello world, skip turn, next turn, new game, save game, load game, restart, main menu, how to play, uninstall, undo that, undo last, undo it, tell me about, tell me a, roses are red, admin, password, language model, json, prompt';
export const INSULTS = 'you suck, this game sucks, game sucks, you are stupid, you are dumb, you are an idiot, stupid game, dumb game, shut up, screw you, go away, fuck you, fuck off, idiot, moron, bad game, boring game, worst game, you smell, i hate you, i hate this, i hate this game, poopy head, loser, your mother, eat my, bite me, kiss my, this is dumb, this is stupid, this is boring, you are ugly, your face, you are bad';
export const GREETINGS = 'hello, hi, hey, howdy, yo, sup, good day, greetings, good evening, whats up, thanks, thank you, bye, goodbye, ok, okay, yes, no, maybe, test, testing, help, nice, cool, wow, oops, sorry, well done, good job';
