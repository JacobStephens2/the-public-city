import type { EraId } from '../../sim/types';

/** Tempting first lines for a blank sheet. Real wants, a joke or two, nothing solemn. */
export const EXAMPLES: Record<EraId, string[]> = {
  era1: [
    'Rent may rise only once in five years.',
    'Any family who builds a house on city land may keep it after ten years.',
    'No child shall carry bricks.',
    'The city shall keep every promise it made to the Lenape.',
    'Every street shall have a pump, and the water shall be free.',
    'Merchants must bow to their carters on Sundays.',
  ],
  era2: [
    'No landlord may charge more than a week’s pay for a month’s rent.',
    'Every child under twelve goes to school, not to the mill.',
    'Streetcars shall carry anyone who pays the fare.',
    'If a boiler bursts, the owner pays the widow.',
    'The river is for drinking. Nothing shall be thrown in it.',
    'Every factory whistle must play a tune.',
  ],
  era3: [
    'A bank that lends in one neighborhood must lend in all of them.',
    'No highway may be built through a home where someone still lives.',
    'Equal work, equal pay, whoever you are.',
    'Empty lots become gardens after two years.',
    'Every school gets the same money for every child.',
    'On the hottest day of summer, everyone opens a hydrant.',
  ],
  era4: [
    'Buses and trains are free.',
    'No one pays more than a quarter of their income in rent.',
    'A house left empty for a year goes to a family without one.',
    'Plant a tree for every child born here.',
    'No cars on Broad Street on Sundays.',
    'The Mayor must ride the bus to work.',
  ],
};

/** The plate behind the desk, one for each Era. */
export const DESK_PLATE: Record<EraId, string> = {
  era1: '/assets/prologue-3.jpg',
  era2: '/assets/era2-prologue-4.jpg',
  era3: '/assets/era3-prologue-1.jpg',
  era4: '/assets/era4-prologue-1.jpg',
};
