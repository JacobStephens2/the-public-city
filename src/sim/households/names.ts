import type { Dice } from './dice';

/**
 * Given names by where and when a person was born. Every person built from these is invented.
 * A name says when someone was born and what their parents spoke. It says nothing else about them.
 */
export type Naming =
  | 'english' | 'quaker' | 'welsh' | 'swedish' | 'dutch' | 'german' | 'ulster' | 'irish' | 'lenape'
  | 'enslaved' | 'freeblack' | 'french' | 'sephardic' | 'italian' | 'yiddish' | 'polish' | 'lithuanian'
  | 'ukrainian' | 'chinese' | 'greek' | 'armenian' | 'westindian' | 'puertorican' | 'indian' | 'korean'
  | 'vietnamese' | 'cambodian' | 'russian' | 'ethiopian' | 'liberian' | 'mexican' | 'bangladeshi'
  | 'nigerian' | 'haitian' | 'syrian' | 'brazilian' | 'american' | 'blackamerican';

type Pool = [men: string, women: string];

const OWN: Record<Exclude<Naming, 'american' | 'blackamerican'>, Pool> = {
  english: ['Thomas John William Robert Edward Henry Richard Ralph Giles Humphrey', 'Alice Joan Margery Elizabeth Anne Susanna Ellen Frances Agnes Dorothy'],
  quaker: ['Joseph Caleb Isaac Josiah Samuel Nathan Amos Jonathan Enoch Joshua', 'Hannah Patience Deborah Rebecca Mercy Rachel Phebe Lydia Grace Tacy'],
  welsh: ['Evan Owen Griffith Rees Hugh Cadwalader Morgan Howell', 'Gwen Lowry Ellin Catrin Margaret Jane Sidney Gainor'],
  swedish: ['Anders Lars Måns Nils Olof Jonas Peter Erik', 'Brita Karin Ingrid Margareta Kerstin Annika Elsa Maria'],
  dutch: ['Jan Pieter Hendrick Cornelis Gerrit Dirck Claes Willem', 'Grietje Annetje Trijntje Maria Neeltje Aeltje Lysbet Geertje'],
  german: ['Johannes Heinrich Jacob Peter Matthias Conrad Georg Adam Philipp Valentin', 'Anna Barbara Katharina Margaretha Elisabeth Magdalena Christina Sophia Gertrud Eva'],
  ulster: ['James Samuel Robert Andrew Hugh Archibald David Alexander', 'Jean Martha Agnes Isabel Margaret Sarah Mary Elizabeth'],
  irish: ['Patrick Michael Dennis Daniel Cornelius Hugh James Timothy Bernard Owen', 'Bridget Mary Catherine Honora Margaret Ellen Rose Ann Winifred Johanna'],
  lenape: ['Ahtu Machk Moses Isaac Jacob Thomas Joshua Daniel', 'Alankw Nipahum Hannah Rachel Esther Jenny Margaret Lydia'],
  enslaved: ['Cuff Quaco Cato Caesar Tom Ned Primus Sam Dick Will', 'Dinah Phillis Venus Hagar Flora Chloe Sal Judith Bess Nan'],
  freeblack: ['James Samuel Peter Isaac Moses Jacob Charles Daniel Solomon Abraham', 'Hannah Sarah Maria Charlotte Rachel Harriet Leah Susan Lucretia Priscilla'],
  french: ['Jean-Baptiste Pierre Antoine Louis Étienne François', 'Marie Élise Jeanne Victoire Rosalie Marguerite'],
  sephardic: ['Isaac Jacob David Moses Aaron Solomon', 'Rebecca Esther Rachel Abigail Miriam Leah'],
  italian: ['Antonio Giuseppe Salvatore Domenico Vincenzo Pasquale Rocco Carmine Nicola Luigi', 'Maria Rosa Concetta Filomena Carmela Assunta Angelina Lucia Teresa Giovanna'],
  yiddish: ['Mendel Chaim Avrum Yankel Moishe Hersh Leib Shmuel', 'Rivka Chana Feiga Malka Sura Bluma Dvora Gittel Pesha'],
  polish: ['Stanisław Jan Józef Wojciech Kazimierz Antoni Franciszek Walenty', 'Zofia Marianna Katarzyna Helena Wanda Jadwiga Stefania Bronisława'],
  lithuanian: ['Jonas Kazys Juozas Antanas Petras Vincas', 'Ona Marija Agota Petronėlė Elena Barbora'],
  ukrainian: ['Ivan Vasyl Mykola Petro Stepan Andriy', 'Oksana Maria Olha Kateryna Iryna Halyna'],
  chinese: ['Wing Sing Kwong Yee Tak Hoi', 'Mei Lan Yuk Kam Suk Ling'],
  greek: ['Nikolaos Georgios Dimitrios Spyros Panagiotis', 'Eleni Vasiliki Katerina Sofia Despina'],
  armenian: ['Hagop Krikor Sarkis Garabed Aram', 'Araxie Siranoush Zabel Mariam Arpine'],
  westindian: ['Clifton Winston Egbert Rupert Desmond Vernon', 'Iris Millicent Enid Beryl Una Sylvia'],
  puertorican: ['Ramón Luis Ángel Efraín Rafael Héctor Miguel José', 'Carmen Ana Luz Migdalia Iris Awilda Rosa Milagros'],
  indian: ['Ramesh Suresh Vijay Anil Mathew Thomas', 'Lakshmi Sunita Usha Aleyamma Meena Annamma'],
  korean: ['Young-ho Sung-min Jae-won Dong-hyun Sang-woo', 'Soon-ja Mi-kyung Eun-ju Hye-jin Young-sook'],
  vietnamese: ['Minh Hùng Tuấn Quang Dũng Thành', 'Lan Hương Thu Mai Hoa Ngọc'],
  cambodian: ['Sokha Vuthy Samnang Rithy Phally', 'Sophea Chanthy Bopha Srey Kunthea'],
  russian: ['Boris Lev Grigory Semyon Mikhail Yakov', 'Raisa Ludmila Faina Galina Sofia Bella'],
  ethiopian: ['Tesfaye Dawit Bekele Yonas Haile', 'Almaz Tigist Hana Selam Genet'],
  liberian: ['Emmanuel Prince Augustus Moses Varney', 'Comfort Patience Fatu Hawa Musu'],
  nigerian: ['Tunde Emeka Segun Chidi Femi Uche', 'Ngozi Yetunde Amaka Folake Ada Bisi'],
  mexican: ['Juan Miguel Alejandro Fidel Ernesto Gerardo', 'Guadalupe Leticia Araceli Verónica Reyna Marisol'],
  bangladeshi: ['Rafiq Kamal Jahangir Anwar Shahid', 'Nasreen Shirin Fatema Rokeya Salma'],
  haitian: ['Jean Wilner Frantz Jude Emmanuel', 'Marie Guerline Nadège Rose Mirlande'],
  syrian: ['Khaled Omar Yousef Samir Tarek', 'Rana Hala Layla Nour Samar'],
  brazilian: ['João Marcos Wesley Rodrigo Paulo', 'Juliana Adriana Fernanda Luciana Patrícia'],
};

/** Names given in the city, by year of birth. */
const HERE: [until: number, men: string, women: string][] = [
  [1780, 'John William Thomas Joseph Samuel George James Benjamin Daniel Jacob Peter Henry', 'Mary Elizabeth Sarah Hannah Ann Rebecca Catherine Margaret Rachel Susanna Martha Esther'],
  [1840, 'John William James George Charles Joseph Samuel Henry Robert David Jacob Edward', 'Mary Ann Elizabeth Sarah Margaret Jane Eliza Harriet Caroline Emily Maria Amelia'],
  [1885, 'William Charles George Frank Harry Albert Edward Walter James Louis Theodore Horace', 'Mary Emma Clara Ida Annie Minnie Cora Lizzie Florence Bertha Ella Laura'],
  [1915, 'Joseph Walter Raymond Harold Edward Francis Leo Clarence Earl Albert Russell Howard', 'Helen Margaret Mildred Ruth Florence Marie Gertrude Edna Mabel Anna Irene Esther'],
  [1940, 'Robert Richard Eugene Donald Francis Leonard Raymond Ralph Edward Joseph Norman Vincent', 'Dorothy Betty Doris Jean Marie Shirley Eleanor Lorraine Frances Rita Theresa Norma'],
  [1962, 'Michael Thomas Kenneth Dennis Ronald Stephen Gary Joseph Larry Raymond Bruce Alan', 'Linda Patricia Kathleen Carol Barbara Diane Sharon Maryanne Donna Janice Deborah Susan'],
  [1982, 'Michael David Brian Kevin Mark Eric Anthony Jason Christopher Scott Steven Todd', 'Lisa Kimberly Michelle Tracy Denise Jennifer Christine Dawn Stacey Renee Heather Angela'],
  [2003, 'Matthew Justin Ryan Kyle Tyler Brandon Zachary Andrew Sean Nicholas Alex Jordan', 'Ashley Jessica Amanda Brittany Lauren Samantha Nicole Alyssa Courtney Rachel Megan Danielle'],
  [2025, 'Liam Noah Mason Elijah Lucas Julian Isaiah Owen Dylan Ezra Mateo Miles', 'Olivia Ava Sophia Maya Zoe Nora Layla Chloe Naomi Ruby Camila Hazel'],
  [9999, 'Arlo Kai Silas Theo Amir Rowan Ellis Jude August Leo Ravi Otis', 'Wren Iris Juniper Amara Nova Mae Ines Opal Lena June Thea Willa'],
];

const HERE_BLACK: [until: number, men: string, women: string][] = [
  [1840, 'James Peter Isaac Moses Samuel Charles Solomon Jacob', 'Hannah Sarah Maria Harriet Charlotte Rachel Leah Susan'],
  [1885, 'Isaiah William Robert Cyrus Alfred Theodore Levi Nathaniel', 'Emmeline Josephine Cora Ida Addie Lucinda Hattie Henrietta'],
  [1915, 'Clarence Leroy Nathaniel Roosevelt Willie Percy Ulysses Alonzo', 'Bessie Ethel Beatrice Lucille Pearl Mattie Viola Essie'],
  [1940, 'Leroy Otis Curtis Melvin Harold Clyde Nathaniel Calvin', 'Ernestine Gloria Delores Thelma Marva Bernice Yvonne Geraldine'],
  [1962, 'Reginald Darryl Maurice Ronald Gregory Vernon Wendell Kenneth', 'Brenda Gwendolyn Cheryl Jacqueline Sheila Marlene Valerie Charlene'],
  [1982, 'Darnell Jamal Malik Terrence Kareem Andre Rasheed Tyrone', 'Tamika Aisha Monique Keisha Nicole Latanya Kia Yolanda'],
  [2003, 'Khalil Marcus Isaiah Jabari Devon Tariq Xavier Andre', 'Jasmine Kiara Imani Ebony Aaliyah Brianna Tiara Raven'],
  [2025, 'Josiah Zaire Amir Micah Elijah Kamari Langston Nasir', 'Nia Zuri Journey Amira Skylar Ada Laila Nyla'],
  [9999, 'Ellis Omari Theo Amir Ezra Silas Kofi Miles', 'Amara Zora Opal Imani Naomi Ada Nova Sade'],
];

/** Men and women of note whose names a made-up person must not carry. */
const TAKEN = new Set([
  'Hannah Bird', 'John Bird', 'James Holloway', 'Charles Holloway', 'Daniel Boone', 'Isaac Mendes', 'Joseph Marsh',
  'Mary Marsh', 'Thomas Wister', 'George Washington Tate', 'Larry Tate', 'Robert Lark', 'William Tyndall', 'Henry Marsh',
  'George Marsh', 'Sharon Tate', 'Frank Costa', 'John Shaw', 'Robert Shaw', 'Michael Curry', 'Elijah Pitts',
]);

const split = (s: string) => s.split(' ');

export const BLACK_NAMING: ReadonlySet<Naming> = new Set(['enslaved', 'freeblack', 'blackamerican', 'westindian']);

export function givenName(
  naming: Naming,
  born: number,
  woman: boolean,
  bornHere: boolean,
  surname: string,
  avoid: ReadonlySet<string>,
  d: Dice,
): string {
  const side = woman ? 1 : 0;
  const table = BLACK_NAMING.has(naming) && !(naming === 'westindian' && born < 1940) ? HERE_BLACK : HERE;
  const own = naming in OWN ? split(OWN[naming as keyof typeof OWN][side]) : undefined;
  const row = table.find(([until]) => born < until) ?? table[table.length - 1];
  const here = split(row[side + 1] as string);
  const pool = own && (!bornHere || d.chance(0.12)) ? own : here;
  for (let i = 0; i < 12; i += 1) {
    const name = d.pick(pool);
    if (!avoid.has(name) && !TAKEN.has(`${name} ${surname}`)) return name;
  }
  return pool.find((n) => !avoid.has(n)) ?? pool[0];
}
