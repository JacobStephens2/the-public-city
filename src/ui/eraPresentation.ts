import type { EraId } from '../sim/types';
import { PROLOGUE_SLIDES, type PrologueSlide } from './prologueSlides';
import type { TutorialHighlightTarget } from './TutorialGuide';

export interface EraTourStep {
  id: number;
  title: string;
  target: TutorialHighlightTarget;
  text: string;
  taskLabel: string;
  audioSrc: string;
}

export interface EraQuizOption {
  id: string;
  text: string;
  correct: boolean;
  feedback: string;
}

export interface EraGuideProfile {
  id: 'holme' | 'dubois' | 'alexander' | 'osei';
  name: string;
  shortName: string;
  dates: string;
  role: string;
  portraitSrc: string;
  portraitAlt: string;
  initials: string;
  ttsVoice: 'charon' | 'orus' | 'kore' | 'aoede';
  voiceLabel: string;
  quote: string;
  closingSalutation: string;
  defaultFocusDistrictId: 'old-city' | 'moyamensing' | 'spring-garden' | 'west-philly';
  tourSteps: EraTourStep[];
  quizQuestion: string;
  quizOptions: EraQuizOption[];
  suggestedQuestions: string[];
}

export interface EraInflectionPreview {
  year: string;
  title: string;
  summary: string;
}

export interface EraPresentation {
  id: EraId;
  roman: string;
  startYear: number;
  endYear: number;
  yearsLabel: string;
  title: string;
  subtitle: string;
  eyebrow: string;
  tagline: string;
  prologueTitle: string;
  prologueSubtitle: string;
  description: string;
  backdropSrc: string;
  backdropPosition: string;
  startingTreasuryLabel: string;
  inflectionCountLabel: string;
  inflectionPreviews: [EraInflectionPreview, EraInflectionPreview, EraInflectionPreview];
  guide: EraGuideProfile;
  prologueSlides: PrologueSlide[];
}

export const ERA_PRESENTATIONS: Record<EraId, EraPresentation> = {
  era1: {
    id: 'era1',
    roman: 'I',
    startYear: 1682,
    endYear: 1854,
    yearsLabel: '1682–1854',
    title: 'Between Two Rivers',
    subtitle: 'Proprietary Grid vs. Emergent Ward Life',
    eyebrow: 'PENN–HOLME PROPRIETARY DRAUGHT (1682)',
    tagline: 'Colonial port, Lenape borderlands, textile villages & 1854 consolidation.',
    prologueTitle: 'Between Two Rivers',
    prologueSubtitle: 'Philadelphia · 1682–1854 · A Sociological Atlas',
    description:
      'Before streets touched this peninsula, the Lenape held council beneath the river elms at Shackamaxon while William Penn and Thomas Holme drew a two-river draught. As Quakers, Lenape custodians, Swedish mariners, and Palatine weavers gather, rents, guilds, and churches collide across twenty-eight divided townships.',
    backdropSrc: '/assets/prologue-1.jpg',
    backdropPosition: '50% 22%',
    startingTreasuryLabel: '£220 Treasury',
    inflectionCountLabel: '5 Inflections',
    inflectionPreviews: [
      {
        year: '1737',
        title: 'Walking Purchase',
        summary: 'Treaty honor vs. land speculation',
      },
      {
        year: '1793',
        title: 'Yellow Fever',
        summary: 'Quarantine vs. mutual-aid relief',
      },
      {
        year: '1854',
        title: 'Consolidation',
        summary: 'Unifying 28 warring jurisdictions',
      },
    ],
    guide: {
      id: 'holme',
      name: 'Thomas Holme',
      shortName: 'Holme',
      dates: '1624–1695',
      role: 'Surveyor-General of Pennsylvania',
      portraitSrc: '/assets/thomas-holme-portrait.jpg',
      portraitAlt: 'Engraved portrait of Surveyor-General Thomas Holme',
      initials: 'TH',
      ttsVoice: 'charon',
      voiceLabel: 'Charon (Surveyor)',
      quote:
        '“A map lays down only lines; it is the civic life between the Delaware and Schuylkill that determines who gets to flourish.”',
      closingSalutation: 'Friend Steward',
      defaultFocusDistrictId: 'old-city',
      tourSteps: [
        {
          id: 0,
          title: '1. Survey the Two-River Grid',
          target: 'kensington',
          text: 'Well met, Friend Steward. I am Thomas Holme, Surveyor-General of this Province under William Penn—it was my hand that drew this draught of Philadelphia between the Delaware and Schuylkill. Our true reckoning is Human Flourishing across every Cohort, especially the Equity Floor of our humblest neighbors. Begin by clicking Kensington (Shackamaxon) on the atlas map.',
          taskLabel: 'Click Kensington (Shackamaxon) on the map',
          audioSrc: '/audio/tour-step-1.mp3',
        },
        {
          id: 1,
          title: '2. Put On a Sociological Lens',
          target: 'lens-bar',
          text: 'Bare figures on a surveyor’s parchment reveal little until viewed through a clearer frame, as Peter Berger reminds us. Switch the Sociological Lens bar above the map—try Cohesion & Plausibility or Material & Rent—to bring the social forces shaping each ward into light.',
          taskLabel: 'Switch to another Sociological Lens above the map',
          audioSrc: '/audio/tour-step-2.mp3',
        },
        {
          id: 2,
          title: '3. Charter a Civic Institution',
          target: 'charter-btn',
          text: 'When newcomers arrive faster than a parish’s shared customs can mend, fellowship frays into what Durkheim names Anomie. Look to Levers on the bottom right and Charter a Civic Institution—such as a Mutual-Aid Society or Civic School—to steady the commonwealth.',
          taskLabel: 'Choose Show Levers if closed, then click Charter',
          audioSrc: '/audio/tour-step-3.mp3',
        },
        {
          id: 3,
          title: '4. How a Turn Works & Advance Time',
          target: 'advance-btn',
          text: 'Each Turn spans two years of Philadelphia’s life. Before advancing, spend your Political Capital on as many Levers as you wish; when you click Advance 2 Years, taxes arrive minus upkeep, Political Capital refills (+2 or +3), Cohorts grow and migrate, rents and Anomie shift, and Street Voices answer back. Click Advance 2 Years above (or +10 Years for five turns, pausing at major historical inflections).',
          taskLabel: 'Click "Advance 2 Years" in the top bar (1 Turn = 2 years)',
          audioSrc: '/audio/tour-step-4.mp3',
        },
        {
          id: 4,
          title: '5. Quick Mastery Check',
          target: null,
          text: 'Before I return to my drafting table, Friend Steward, weigh one brief question: when rapid migration surges into a District faster than local norms adapt, what buffers Anomie best?',
          taskLabel: 'Answer the retrieval check below',
          audioSrc: '/audio/tour-step-5.mp3',
        },
      ],
      quizQuestion:
        'When migration outpaces local customs in a ward, what best stabilizes Anomie and lifts the Equity Floor?',
      quizOptions: [
        {
          id: 'a',
          text: 'Raising port tariffs to discourage poorer families from crossing ward lines',
          correct: false,
          feedback:
            'Not quite—raising barriers shifts burdens and exclusion upward without building shared norms.',
        },
        {
          id: 'b',
          text: 'Chartering inclusive local Civic Institutions that anchor solidarity and shared expectations',
          correct: true,
          feedback:
            'Well reasoned! Civic institutions lower Anomie and repair Plausibility Structures while lifting excluded Cohorts.',
        },
        {
          id: 'c',
          text: 'Imposing disciplinary curfews alone while leaving housing and guild closure untouched',
          correct: false,
          feedback:
            'Curfews suppress unrest briefly, yet exclusion and rent stress continue pulling down the Equity Floor.',
        },
      ],
      suggestedQuestions: [
        'Which district needs help most right now?',
        'Why is Equity Floor below Mean Flourishing?',
        'How should I prepare for the next Inflection?',
      ],
    },
    prologueSlides: PROLOGUE_SLIDES,
  },

  era2: {
    id: 'era2',
    roman: 'II',
    startYear: 1854,
    endYear: 1920,
    yearsLabel: '1854–1920',
    title: 'Workshop of the World',
    subtitle: 'Consolidated Metropolis, Ward Machines & The Seventh Ward',
    eyebrow: 'CONSOLIDATED METROPOLIS · SEVENTH WARD (1854)',
    tagline: 'Baldwin locomotives, Octavius Catto’s streetcar fight & Du Bois’s survey.',
    prologueTitle: 'Workshop of the World',
    prologueSubtitle: 'Philadelphia · 1854–1920 · Consolidated Industrial City',
    description:
      'The 1854 Consolidation stitches twenty-eight jurisdictions into one industrial colossus of Baldwin locomotives, Kensington looms, and Southwark wharves. As Octavius Catto fights segregated streetcars and contractor bosses rule the wards, W.E.B. Du Bois begins his door-to-door survey of the Seventh Ward.',
    backdropSrc: '/assets/era2-prologue-1.jpg',
    backdropPosition: '50% 34%',
    startingTreasuryLabel: '$260 Treasury',
    inflectionCountLabel: '5 Inflections',
    inflectionPreviews: [
      {
        year: '1867',
        title: 'Streetcar Act',
        summary: 'Catto’s desegregation victory',
      },
      {
        year: '1896',
        title: 'Seventh Ward',
        summary: 'Du Bois vs. contractor machine',
      },
      {
        year: '1918',
        title: '1918 Influenza',
        summary: 'Quarantine vs. wartime crowded wards',
      },
    ],
    guide: {
      id: 'dubois',
      name: 'W.E.B. Du Bois',
      shortName: 'Du Bois',
      dates: '1868–1963',
      role: 'Sociologist · Author of The Philadelphia Negro',
      portraitSrc: '/assets/dubois-portrait.jpg',
      portraitAlt: 'Portrait of sociologist W.E.B. Du Bois at work in 1899 Philadelphia',
      initials: 'WD',
      ttsVoice: 'orus',
      voiceLabel: 'Orus (Sociologist)',
      quote:
        '“A slum is not a simple fact; it is a symptom—and here in the Seventh Ward, survey numbers must answer to human dignity.”',
      closingSalutation: 'Citizen Steward',
      defaultFocusDistrictId: 'moyamensing',
      tourSteps: [
        {
          id: 0,
          title: '1. Walk the Industrial Wards',
          target: 'kensington',
          text: 'Good day, Steward. I am W.E.B. Du Bois. Here at the Settlement on Lombard Street—and north through the textile mills of Kensington—a consolidated city boasts smoky prosperity while concealing sharp color lines and crowded tenements. Click Kensington on the atlas to inspect our industrial working wards.',
          taskLabel: 'Click Kensington (Shackamaxon) on the map',
          audioSrc: '/audio/era2-tour-step-1.mp3',
        },
        {
          id: 1,
          title: '2. Measure What Averages Conceal',
          target: 'lens-bar',
          text: 'Citywide totals flatter the broad boulevards while masking distress behind the alleys. Toggle the Sociological Lens above the map to examine Cohesion & Plausibility or Status Exclusion—seeing how opportunity and closure diverge block by block.',
          taskLabel: 'Switch to another Sociological Lens above the map',
          audioSrc: '/audio/era2-tour-step-2.mp3',
        },
        {
          id: 2,
          title: '3. Build Mediating Institutions',
          target: 'charter-btn',
          text: 'Across the Seventh Ward and Southwark, mutual-aid lodges, Black churches, trade halls, and clinics hold households together against industrial churn. Open Levers below to Charter a Civic Institution or open a closed guild barrier.',
          taskLabel: 'Choose Show Levers if closed, then click Charter',
          audioSrc: '/audio/era2-tour-step-3.mp3',
        },
        {
          id: 3,
          title: '4. Advance Two Industrial Years',
          target: 'advance-btn',
          text: 'Each turn spans two rapid years of streetcar expansion, arriving dockworkers, and machine politics. Spend your Political Capital thoughtfully, then click Advance 2 Years above to collect tax revenue, watch Cohorts adapt, and weigh the historical inflections ahead.',
          taskLabel: 'Click "Advance 2 Years" in the top bar (1 Turn = 2 years)',
          audioSrc: '/audio/era2-tour-step-4.mp3',
        },
        {
          id: 4,
          title: '5. Sociological Verification',
          target: null,
          text: 'Before I resume my door-to-door schedule interviews, answer one question: what is the danger of judging Philadelphia solely by mean wealth along Broad Street?',
          taskLabel: 'Answer the retrieval check below',
          audioSrc: '/audio/era2-tour-step-5.mp3',
        },
      ],
      quizQuestion:
        'Why does W.E.B. Du Bois urge tracking the Equity Floor and Status Exclusion alongside citywide wealth?',
      quizOptions: [
        {
          id: 'a',
          text: 'Because Broad Street mansions generate more property tax when excluded wards shrink',
          correct: false,
          feedback:
            'Look closer: Du Bois’s survey proves aggregate wealth often obscures racial closure and fragile housing.',
        },
        {
          id: 'b',
          text: 'Because citywide averages hide color-line exclusion and steep rent strain on excluded cohorts',
          correct: true,
          feedback:
            'Precisely right. Disaggregating by cohort exposes the real Equity Floor hidden behind city totals.',
        },
        {
          id: 'c',
          text: 'Because ward contractor bosses distribute equal patronage jobs regardless of neighborhood ties',
          correct: false,
          feedback:
            'Patronage machines selectively reward loyal wards while deepening status closure for excluded groups.',
        },
      ],
      suggestedQuestions: [
        'Where is Status Exclusion steepest in the Seventh Ward & Southwark?',
        'How does Patronage Machine power affect reform?',
        'What is driving industrial Anomie in Kensington?',
      ],
    },
    prologueSlides: [
      {
        id: 'era2-1',
        eraBadge: '1854 · Act of Consolidation',
        title: 'One City of Iron & Smoke',
        imageSrc: '/assets/era2-prologue-1.jpg',
        audioSrc: '/audio/era2-prologue-1.mp3',
        subtitle:
          'In 1854, Consolidation binds twenty-eight boroughs and townships into one industrial colossus. From Baldwin’s locomotive foundries to Kensington’s brick mills, workshop smoke rises above one hundred thousand new rowhouses.',
        motionClass: 'kb-in',
        fallbackDurationMs: 20550,
        cues: [
          {
            startFrac: 0,
            text: 'In 1854, Consolidation binds twenty-eight boroughs and townships into one industrial colossus.',
          },
          {
            startFrac: 0.43,
            text: 'From Baldwin’s locomotive foundries to Kensington’s brick mills, workshop smoke rises above one hundred thousand new rowhouses.',
          },
        ],
      },
      {
        id: 'era2-2',
        eraBadge: '1867 · Streetcar Desegregation',
        title: 'The Streetcar Line & Catto’s Stand',
        imageSrc: '/assets/era2-prologue-2.jpg',
        audioSrc: '/audio/era2-prologue-2.mp3',
        subtitle:
          'Equal transit does not yield without struggle. Octavius Catto, Caroline LeCount, and Pennsylvania Equal Rights organizers board segregated horsecars until the 1867 statute tears down the color bar—only for the 1871 election riot to test the city’s nerve.',
        motionClass: 'kb-pan-right',
        fallbackDurationMs: 23200,
        cues: [
          {
            startFrac: 0,
            text: 'Equal transit does not yield without struggle.',
          },
          {
            startFrac: 0.19,
            text: 'Octavius Catto, Caroline LeCount, and Pennsylvania Equal Rights organizers board segregated horsecars until the 1867 statute tears down the color bar—',
          },
          {
            startFrac: 0.78,
            text: 'only for the 1871 election riot to test the city’s nerve.',
          },
        ],
      },
      {
        id: 'era2-3',
        eraBadge: '1896 · The Philadelphia Negro',
        title: 'Door-to-Door in the Seventh Ward',
        imageSrc: '/assets/era2-prologue-3.jpg',
        audioSrc: '/audio/era2-prologue-3.mp3',
        subtitle:
          'From a room over the College Settlement on Lombard Street, W.E.B. Du Bois interviews five thousand Black Philadelphians across Ward Seven. His maps prove a lasting truth: urban distress is forged by closed trades, steep alleys, and contractor machines.',
        motionClass: 'kb-pan-left',
        fallbackDurationMs: 20710,
        cues: [
          {
            startFrac: 0,
            text: 'From a room over the College Settlement on Lombard Street, W.E.B. Du Bois interviews five thousand Black Philadelphians across Ward Seven.',
          },
          {
            startFrac: 0.55,
            text: 'His maps prove a lasting truth: urban distress is forged by closed trades, steep alleys, and contractor machines.',
          },
        ],
      },
      {
        id: 'era2-4',
        eraBadge: '1854–1920 · Workshop of the World',
        title: 'The Stewards of the Machine Age',
        imageSrc: '/assets/era2-prologue-4.jpg',
        audioSrc: '/audio/era2-prologue-4.mp3',
        subtitle:
          'Between William Penn’s statue atop City Hall and the crowded docks of Southwark, immigration waves, textile strikes, and wartime contagion collide. Guide Philadelphia from 1854 to 1920—and judge whose neighborhood rises.',
        motionClass: 'kb-out',
        fallbackDurationMs: 19510,
        cues: [
          {
            startFrac: 0,
            text: 'Between William Penn’s statue atop City Hall and the crowded docks of Southwark, immigration waves, textile strikes, and wartime contagion collide.',
          },
          {
            startFrac: 0.67,
            text: 'Guide Philadelphia from 1854 to 1920—and judge whose neighborhood rises.',
          },
        ],
      },
    ],
  },

  era3: {
    id: 'era3',
    roman: 'III',
    startYear: 1920,
    endYear: 1980,
    yearsLabel: '1920–1980',
    title: 'Lines on the Map',
    subtitle: 'Great Migration, Redlining & Urban Renewal',
    eyebrow: 'GREAT MIGRATION · HOLC REDLINES (1920)',
    tagline: 'Sadie Alexander’s migration studies, 1937 HOLC grades, 1951 Charter & I-695.',
    prologueTitle: 'Lines on the Map',
    prologueSubtitle: 'Philadelphia · 1920–1980 · Redlining, Reform & Renewal',
    description:
      'Great Migration trains fill North and West Philadelphia while federal 1937 HOLC appraisers ink D-grade redlines over Black and immigrant rowhouse blocks. Sadie Tanner Mossell Alexander champions civil rights and the 1951 Home Rule Charter as deindustrialization and the Crosstown Expressway collide.',
    backdropSrc: '/assets/era3-prologue-1.jpg',
    backdropPosition: '50% 34%',
    startingTreasuryLabel: '$300 Treasury',
    inflectionCountLabel: '5 Inflections',
    inflectionPreviews: [
      {
        year: '1937',
        title: 'HOLC Redlines',
        summary: 'Mortgage freeze vs. fair credit',
      },
      {
        year: '1951',
        title: 'Home Rule Charter',
        summary: 'Merit civil service & CHR launch',
      },
      {
        year: '1971',
        title: 'Crosstown I-695',
        summary: 'South St. corridor vs. clearance',
      },
    ],
    guide: {
      id: 'alexander',
      name: 'Sadie T.M. Alexander',
      shortName: 'Alexander',
      dates: '1898–1989',
      role: 'Economist, Attorney & 1951 Charter Advocate',
      portraitSrc: '/assets/alexander-portrait.jpg',
      portraitAlt: 'Portrait of economist and civil-rights attorney Sadie Tanner Mossell Alexander',
      initials: 'SA',
      ttsVoice: 'kore',
      voiceLabel: 'Kore (Economist & Jurist)',
      quote:
        '“Red lines drawn on a lender’s map compound across generations unless our civic charters, fair-housing rules, and public corridors dismantle them.”',
      closingSalutation: 'Counselor & Steward',
      defaultFocusDistrictId: 'spring-garden',
      tourSteps: [
        {
          id: 0,
          title: '1. Inspect Redlined & Transitioning Wards',
          target: 'kensington',
          text: 'Welcome, Steward. I am Sadie Tanner Mossell Alexander. Whether surveying Black migrant households in the Twenty-Ninth Ward or defending equal employment on the 1951 Home Rule Charter, I have learned that lines on credit maps become facts in brick and rent. Click Kensington on the map to examine factory closure and housing strain.',
          taskLabel: 'Click Kensington (Shackamaxon) on the map',
          audioSrc: '/audio/era3-tour-step-1.mp3',
        },
        {
          id: 1,
          title: '2. Read the Structural Forces',
          target: 'lens-bar',
          text: 'Switch the Sociological Lens above the map to compare Cohesion & Plausibility, Status Exclusion, and Material & Rent. You will see immediately where redlining starves mortgages while subsidized suburban corridors pull capital outward.',
          taskLabel: 'Switch to another Sociological Lens above the map',
          audioSrc: '/audio/era3-tour-step-2.mp3',
        },
        {
          id: 2,
          title: '3. Reform Law & Curb Closure',
          target: 'charter-btn',
          text: 'Civil-service rules, fair-housing ordinances, and community training centers dismantle legal closure before highways split neighborhoods in two. Open Levers on the lower right and Charter a Civic Institution or Open Guilds & Trades.',
          taskLabel: 'Choose Show Levers if closed, then click Charter',
          audioSrc: '/audio/era3-tour-step-3.mp3',
        },
        {
          id: 3,
          title: '4. Navigate 1920–1980',
          target: 'advance-btn',
          text: 'Each turn advances Philadelphia two years through depression, wartime transit strikes, Charter reform, and urban renewal. Once your Political Capital is spent, click Advance 2 Years above to watch policy collide with demographic currents.',
          taskLabel: 'Click "Advance 2 Years" in the top bar (1 Turn = 2 years)',
          audioSrc: '/audio/era3-tour-step-4.mp3',
        },
        {
          id: 4,
          title: '5. Legal & Economic Check',
          target: null,
          text: 'Before I head back to the Commission on Human Relations, weigh this question: when federal credit maps redline older rowhouse wards, what policy counters compounding decay?',
          taskLabel: 'Answer the retrieval check below',
          audioSrc: '/audio/era3-tour-step-5.mp3',
        },
      ],
      quizQuestion:
        'When 1937 HOLC grades freeze mortgage credit in older wards while factory jobs decline, what best protects the Equity Floor?',
      quizOptions: [
        {
          id: 'a',
          text: 'Clearing entire Black and working rowhouse blocks for expressways without relocation',
          correct: false,
          feedback:
            'Mass clearance shatters social cohesion and deepens segregation for displaced households.',
        },
        {
          id: 'b',
          text: 'Combining anti-discrimination charters, fair credit, and connected public transit corridors',
          correct: true,
          feedback:
            'Exact counsel. Equal legal access, neighborhood investment, and regional transit counter redlining’s trap.',
        },
        {
          id: 'c',
          text: 'Restricting union apprenticeships to longtime ward-machine loyalists across the core',
          correct: false,
          feedback:
            'Closed patronage trades deepen exclusion while starving transitioning wards of stable household incomes.',
        },
      ],
      suggestedQuestions: [
        'Which wards suffer most from HOLC D-grade housing decay?',
        'How does Civil Service Reform weaken machine inertia?',
        'What are the tradeoffs of the Crosstown Expressway battle?',
      ],
    },
    prologueSlides: [
      {
        id: 'era3-1',
        eraBadge: '1920 · Great Migration',
        title: 'Northbound from Broad Street Station',
        imageSrc: '/assets/era3-prologue-1.jpg',
        audioSrc: '/audio/era3-prologue-1.mp3',
        subtitle:
          'Trains from Virginia, Georgia, and the Carolinas pour thousands into Philadelphia during the Great Migration. Economist Sadie Tanner Mossell Alexander steps onto North Philly stoops to trace every family’s struggle for decent housing and fair wages.',
        motionClass: 'kb-in',
        fallbackDurationMs: 18170,
        cues: [
          {
            startFrac: 0,
            text: 'Trains from Virginia, Georgia, and the Carolinas pour thousands into Philadelphia during the Great Migration.',
          },
          {
            startFrac: 0.44,
            text: 'Economist Sadie Tanner Mossell Alexander steps onto North Philly stoops to trace every family’s struggle for decent housing and fair wages.',
          },
        ],
      },
      {
        id: 'era3-2',
        eraBadge: '1937 · HOLC Redlining Maps',
        title: 'Red Ink Over Rowhouse Blocks',
        imageSrc: '/assets/era3-prologue-2.jpg',
        audioSrc: '/audio/era3-prologue-2.mp3',
        subtitle:
          'In 1937, federal Home Owners’ Loan Corporation appraisers shade Southwark, West Philadelphia, and Spring Garden in red—Grade D, Hazardous. Credit dries up inside the lines while suburban highways subsidize Tiebout exit outward.',
        motionClass: 'kb-pan-right',
        fallbackDurationMs: 20780,
        cues: [
          {
            startFrac: 0,
            text: 'In 1937, federal Home Owners’ Loan Corporation appraisers shade Southwark, West Philadelphia, and Spring Garden in red—Grade D, Hazardous.',
          },
          {
            startFrac: 0.6,
            text: 'Credit dries up inside the lines while suburban highways subsidize Tiebout exit outward.',
          },
        ],
      },
      {
        id: 'era3-3',
        eraBadge: '1951 · Home Rule Charter',
        title: 'The 1951 Home Rule Charter',
        imageSrc: '/assets/era3-prologue-3.jpg',
        audioSrc: '/audio/era3-prologue-3.mp3',
        subtitle:
          'Voters dismantle seventy years of machine patronage with the 1951 Home Rule Charter, creating an independent Civil Service and the Commission on Human Relations. Soon, Leon Sullivan’s OIC and selective patronage force closed shops to open.',
        motionClass: 'kb-pan-left',
        fallbackDurationMs: 19700,
        cues: [
          {
            startFrac: 0,
            text: 'Voters dismantle seventy years of machine patronage with the 1951 Home Rule Charter, creating an independent Civil Service and the Commission on Human Relations.',
          },
          {
            startFrac: 0.68,
            text: 'Soon, Leon Sullivan’s OIC and selective patronage force closed shops to open.',
          },
        ],
      },
      {
        id: 'era3-4',
        eraBadge: '1920–1980 · Renewal vs. Solidarity',
        title: 'Bacon’s Grid or Crosstown Revolt',
        imageSrc: '/assets/era3-prologue-4.jpg',
        audioSrc: '/audio/era3-prologue-4.mp3',
        subtitle:
          'As factories shed two hundred thousand jobs, planners propose sweeping towers in Society Hill and an expressway trench along South Street. Between displacement and civic solidarity, trace Philadelphia’s twentieth-century crossroads.',
        motionClass: 'kb-out',
        fallbackDurationMs: 18280,
        cues: [
          {
            startFrac: 0,
            text: 'As factories shed two hundred thousand jobs, planners propose sweeping towers in Society Hill and an expressway trench along South Street.',
          },
          {
            startFrac: 0.59,
            text: 'Between displacement and civic solidarity, trace Philadelphia’s twentieth-century crossroads.',
          },
        ],
      },
    ],
  },

  era4: {
    id: 'era4',
    roman: 'IV',
    startYear: 1980,
    endYear: 2050,
    yearsLabel: '1980–2050',
    title: 'The Public Commons',
    subtitle: 'Post-Industrial Reinvention, Eds & Meds & Climate Futures',
    eyebrow: 'POST-INDUSTRIAL REINVENTION (1980–2050)',
    tagline: 'University hospitals, 10-year tax abatements, LOOP, SEPTA & urban canopy.',
    prologueTitle: 'The Public Commons',
    prologueSubtitle: 'Philadelphia · 1980–2050 · Reinvention & Shared Futures',
    description:
      'Factory shells yield to university hospitals, Reading Terminal commons, and booming Center City towers—even as fiscal crises, 10-year tax abatements, and unequal urban heat split prospering corridors from struggling neighborhoods. Steer Philadelphia from 1980 toward a climate-resilient 2050 compact.',
    backdropSrc: '/assets/era4-prologue-1.jpg',
    backdropPosition: '50% 34%',
    startingTreasuryLabel: '$340 Treasury',
    inflectionCountLabel: '5 Inflections',
    inflectionPreviews: [
      {
        year: '1985',
        title: 'Osage & Legitimacy',
        summary: 'Community oversight vs. containment',
      },
      {
        year: '2014',
        title: 'Abatement & LOOP',
        summary: 'Market infill vs. longtime owners',
      },
      {
        year: '2026',
        title: 'SEPTA & Heat Cliff',
        summary: 'Transit lifeline & 30% tree canopy',
      },
    ],
    guide: {
      id: 'osei',
      name: 'Dr. Mara Osei',
      shortName: 'Osei',
      dates: '1980–2050',
      role: 'City Archivist & Urban Sociologist',
      portraitSrc: '/assets/archivist-portrait.jpg',
      portraitAlt: 'Portrait of City Archivist Dr. Mara Osei in the Philadelphia municipal archives',
      initials: 'MO',
      ttsVoice: 'aoede',
      voiceLabel: 'Aoede (City Archivist)',
      quote:
        '“Canopies, transit lifelines, and land trusts decide whether post-industrial reinvention welcomes longtime neighbors or prices them out.”',
      closingSalutation: 'Steward',
      defaultFocusDistrictId: 'west-philly',
      tourSteps: [
        {
          id: 0,
          title: '1. Survey the Uneven Post-Industrial Map',
          target: 'kensington',
          text: 'Welcome to the Municipal Archive, Steward. I am Dr. Mara Osei. After 1980, Philadelphia reinvented itself around Eds and Meds anchors and vibrant immigrant corridors—yet blight, addiction, and gentrification divide neighboring blocks. Click Kensington on the map to examine post-industrial strain up close.',
          taskLabel: 'Click Kensington (Shackamaxon) on the map',
          audioSrc: '/audio/era4-tour-step-1.mp3',
        },
        {
          id: 1,
          title: '2. Compare Prosperity & Displacement',
          target: 'lens-bar',
          text: 'Use the Sociological Lens bar above the map to toggle between Material & Rent and Cohesion & Plausibility. You will spot the gap between Center City infill booms and rising rent pressure on longtime working families.',
          taskLabel: 'Switch to another Sociological Lens above the map',
          audioSrc: '/audio/era4-tour-step-2.mp3',
        },
        {
          id: 2,
          title: '3. Fund Anchors of the Commons',
          target: 'charter-btn',
          text: 'Community land trusts, neighborhood health clinics, and connected regional transit corridors keep growth from displacing longstanding residents. Use Levers below to Charter a Civic Institution or upgrade Housing & Transit.',
          taskLabel: 'Choose Show Levers if closed, then click Charter',
          audioSrc: '/audio/era4-tour-step-3.mp3',
        },
        {
          id: 3,
          title: '4. Steer Toward 2050',
          target: 'advance-btn',
          text: 'Each turn moves two years closer to Philadelphia’s 2050 compact. Balance anchor PILOTs, LOOP homeowner protection, and SEPTA lifelines, then click Advance 2 Years above to track the city’s trajectory.',
          taskLabel: 'Click "Advance 2 Years" in the top bar (1 Turn = 2 years)',
          audioSrc: '/audio/era4-tour-step-4.mp3',
        },
        {
          id: 4,
          title: '5. Policy Synthesis Check',
          target: null,
          text: 'Before returning to the archive stacks, weigh one question: how does a post-industrial city harness infill growth without displacing longtime Black, Latino, Asian, and working-class residents?',
          taskLabel: 'Answer the retrieval check below',
          audioSrc: '/audio/era4-tour-step-5.mp3',
        },
      ],
      quizQuestion:
        'What policy mix best balances Eds & Meds and infill growth with anti-displacement in modern Philadelphia?',
      quizOptions: [
        {
          id: 'a',
          text: 'Cutting transit frequency while keeping unlimited abatements with no owner relief',
          correct: false,
          feedback:
            'Service cuts isolate workers from anchor jobs while untempered assessments price out longtime residents.',
        },
        {
          id: 'b',
          text: 'Pairing anchor PILOTs and LOOP homeowner protections with land trusts and regional transit',
          correct: true,
          feedback:
            'Spot on. Capturing shared value while shielding longtime households turns growth into common flourishing.',
        },
        {
          id: 'c',
          text: 'Halting all new housing permits across every corridor regardless of vacancy levels',
          correct: false,
          feedback:
            'Freezing housing supply leaves existing shortage unaddressed while failing to protect tenant solidarity.',
        },
      ],
      suggestedQuestions: [
        'Which neighborhoods face the sharpest rent vs. vacancy split?',
        'How should we resolve the Eds & Meds PILOT debate?',
        'What happens if SEPTA service drops before 2026?',
      ],
    },
    prologueSlides: [
      {
        id: 'era4-1',
        eraBadge: '1980 · Post-Industrial Shift',
        title: 'After the Smokestacks',
        imageSrc: '/assets/era4-prologue-1.jpg',
        audioSrc: '/audio/era4-prologue-1.mp3',
        subtitle:
          'In the 1980s, Center City lifts above William Penn’s hat even as vacant factories haunt Kensington and a fractured 1985 Osage Avenue crisis shakes civic legitimacy to its core.',
        motionClass: 'kb-in',
        fallbackDurationMs: 14250,
        cues: [
          {
            startFrac: 0,
            text: 'In the 1980s, Center City lifts above William Penn’s hat even as vacant factories haunt Kensington',
          },
          {
            startFrac: 0.53,
            text: 'and a fractured 1985 Osage Avenue crisis shakes civic legitimacy to its core.',
          },
        ],
      },
      {
        id: 'era4-2',
        eraBadge: '1994–2014 · Eds, Meds & LOOP',
        title: 'Eds, Meds & Abated Rowhouses',
        imageSrc: '/assets/era4-prologue-2.jpg',
        audioSrc: '/audio/era4-prologue-2.mp3',
        subtitle:
          'Universities and hospitals become Philadelphia’s economic anchor, followed by a ten-year construction abatement that sparks rowhouse infill—forcing a high-stakes choice between unbridled speculation and Longtime Owner protections.',
        motionClass: 'kb-pan-right',
        fallbackDurationMs: 15630,
        cues: [
          {
            startFrac: 0,
            text: 'Universities and hospitals become Philadelphia’s economic anchor, followed by a ten-year construction abatement that sparks rowhouse infill—',
          },
          {
            startFrac: 0.6,
            text: 'forcing a high-stakes choice between unbridled speculation and Longtime Owner protections.',
          },
        ],
      },
      {
        id: 'era4-3',
        eraBadge: '2010–2024 · Cosmopolitan Canopy',
        title: 'Canopy Under One Roof',
        imageSrc: '/assets/era4-prologue-3.jpg',
        audioSrc: '/audio/era4-prologue-3.mp3',
        subtitle:
          'Beneath Reading Terminal’s iron shed and along Southeast Asian and Latin American corridors in South Philadelphia, Elijah Anderson’s cosmopolitan canopy thrives wherever public commons knit strangers together.',
        motionClass: 'kb-pan-left',
        fallbackDurationMs: 14560,
        cues: [
          {
            startFrac: 0,
            text: 'Beneath Reading Terminal’s iron shed and along Southeast Asian and Latin American corridors in South Philadelphia,',
          },
          {
            startFrac: 0.54,
            text: 'Elijah Anderson’s cosmopolitan canopy thrives wherever public commons knit strangers together.',
          },
        ],
      },
      {
        id: 'era4-4',
        eraBadge: '2026–2050 · The Public Commons',
        title: '2050: Transit, Canopy & The Commons',
        imageSrc: '/assets/era4-prologue-4.jpg',
        audioSrc: '/audio/era4-prologue-4.mp3',
        subtitle:
          'At Philadelphia’s 2026 Semiquincentennial, SEPTA lifelines and scorching summer heat islands hang in the balance. Chart the path to 2050—and build a public city where every ward can breathe and belong.',
        motionClass: 'kb-out',
        fallbackDurationMs: 14370,
        cues: [
          {
            startFrac: 0,
            text: 'At Philadelphia’s 2026 Semiquincentennial, SEPTA lifelines and scorching summer heat islands hang in the balance.',
          },
          {
            startFrac: 0.56,
            text: 'Chart the path to 2050—and build a public city where every ward can breathe and belong.',
          },
        ],
      },
    ],
  },
};

export const ERA_PRESENTATION_LIST: EraPresentation[] = [
  ERA_PRESENTATIONS.era1,
  ERA_PRESENTATIONS.era2,
  ERA_PRESENTATIONS.era3,
  ERA_PRESENTATIONS.era4,
];

export function getEraPresentation(eraId: EraId | undefined): EraPresentation {
  if (eraId && eraId in ERA_PRESENTATIONS) {
    return ERA_PRESENTATIONS[eraId];
  }
  return ERA_PRESENTATIONS.era1;
}
