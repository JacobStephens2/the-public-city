import { useMemo, useRef } from 'react';
import type { DistrictId, GameState } from '../../sim/types';
import { shortDistrictName } from '../actionFeedback';
import { ATLAS_VIEW, CityFabric, surveyCity } from '../cityfabric';
import { getDistrictLensMetric } from '../PhillyMap';

/** The city as it stands, printed to be looked at: nothing to press. */
export function CityPlate({ state, caption }: { state: GameState; caption: string }) {
  const over = useRef<SVGSVGElement>(null);
  const survey = useMemo(() => surveyCity(state), [state]);
  const districts = Object.values(state.districts);
  const wash = useMemo(() => Object.fromEntries(Object.values(state.districts).map((d) => [d.id, getDistrictLensMetric(d, 'flourishing').fill])) as Record<DistrictId, string>, [state.districts]);
  return (
    <figure className="city-plate">
      <div>
        <CityFabric survey={survey} city={state} wash={wash} over={over} />
        <svg ref={over} viewBox={`${ATLAS_VIEW.left} ${ATLAS_VIEW.top} ${ATLAS_VIEW.width} ${ATLAS_VIEW.height}`} role="img" aria-label={caption}>
          {districts.map((d) => <path key={d.id} d={d.svgPath} fill="none" stroke="#736552" strokeWidth={1} />)}
          <g textAnchor="middle" fontWeight={700} fill="#1f1c18" stroke="#f5efe2" strokeWidth={3} strokeLinejoin="round" style={{ paintOrder: 'stroke' }}>
            {districts.map((d) => {
              const [name, second] = shortDistrictName(d.name).split(/ (?=& |\()/);
              return (
                <text key={d.id} x={d.labelPos.x - (d.id === 'southwark' ? 4 : 0)} y={d.labelPos.y + (second ? -2 : 5)} fontSize={d.id === 'northern-liberties' ? 12 : 13.5}>
                  {name}{second && <tspan x={d.labelPos.x - (d.id === 'southwark' ? 4 : 0)} dy={14} fontSize={11.5} fontWeight={500}>{second}</tspan>}
                </text>
              );
            })}
          </g>
        </svg>
      </div>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
