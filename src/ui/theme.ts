export type VisualEraPhase =
  | 'proprietary'
  | 'federal'
  | 'industrial'
  | 'workshop'
  | 'redline'
  | 'modernist'
  | 'postindustrial'
  | 'commons';

export interface EraVisualProfile {
  id: VisualEraPhase;
  label: string;
  period: string;
  motifNote: string;
}

export function getVisualEraPhase(year: number): EraVisualProfile {
  if (year < 1765) {
    return {
      id: 'proprietary',
      label: 'Proprietary Copperplate',
      period: '1682–1764',
      motifNote: 'Holme survey copperplate · Penn green-square rag paper',
    };
  }
  if (year < 1825) {
    return {
      id: 'federal',
      label: 'Federal Broadsheet & Brick',
      period: '1765–1824',
      motifNote: 'Franklin press broadsheet · Philadelphia clay-brick editorial rules',
    };
  }
  if (year < 1854) {
    return {
      id: 'industrial',
      label: 'Pre-Consolidation Lithograph',
      period: '1825–1853',
      motifNote: 'Hydrographic stone lithograph · Ante-bellum ward boundaries',
    };
  }
  if (year < 1920) {
    return {
      id: 'workshop',
      label: 'Workshop Foundry & Tabular Folio',
      period: '1854–1919',
      motifNote: 'Baldwin iron-brick sepia · Du Bois Seventh Ward schedule ledger',
    };
  }
  if (year < 1951) {
    return {
      id: 'redline',
      label: 'Federal Survey & Credit Map',
      period: '1920–1950',
      motifNote: 'Interwar drafting linen · Contested redline & transit plates',
    };
  }
  if (year < 1980) {
    return {
      id: 'modernist',
      label: 'Home Rule Charter Blueprint',
      period: '1951–1979',
      motifNote: 'Bacon Center City blueprint · Mid-century civic planning stock',
    };
  }
  if (year < 2020) {
    return {
      id: 'postindustrial',
      label: 'Eds & Meds Anchor Gazette',
      period: '1980–2019',
      motifNote: 'Clean archival rag paper · Post-industrial institutional atlas',
    };
  }
  return {
    id: 'commons',
    label: 'Public Commons & Canopy Atlas',
    period: '2020–2050',
    motifNote: 'River-green & slate civic commons · Climate-resilient broadsheet',
  };
}
