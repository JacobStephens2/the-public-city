export type VisualEraPhase = 'proprietary' | 'federal' | 'industrial';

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
  return {
    id: 'industrial',
    label: 'Industrial Civic Survey',
    period: '1825–1854',
    motifNote: 'Hydrographic stone lithograph · Du Bois tabular ledger styling',
  };
}
