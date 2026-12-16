import { useState } from 'react';
import type {
  District,
  DistrictId,
  SociologicalLens,
  TransitCorridor,
} from '../sim/types';

interface PhillyMapProps {
  districts: Record<DistrictId, District>;
  corridors: TransitCorridor[];
  selectedDistrictId: DistrictId;
  activeLens: SociologicalLens;
  year: number;
  highlightDistrictId?: DistrictId | null;
  onSelectDistrict: (id: DistrictId) => void;
}

function getDistrictLensMetric(
  district: District,
  lens: SociologicalLens,
): { value: number; label: string; fill: string; textColor: string } {
  const pop = district.cohorts.reduce((s, c) => s + c.population, 0);
  const meanFlourishing =
    pop > 0
      ? Math.round(
          district.cohorts.reduce(
            (s, c) => s + c.flourishing.overall * c.population,
            0,
          ) / pop,
        )
      : 50;

  switch (lens) {
    case 'flourishing': {
      const fill =
        meanFlourishing >= 68
          ? '#82a67d'
          : meanFlourishing >= 56
            ? '#b6c79a'
            : meanFlourishing >= 44
              ? '#e4cd91'
              : '#d9937e';
      return {
        value: meanFlourishing,
        label: `Flr ${meanFlourishing}`,
        fill,
        textColor: '#1f1c18',
      };
    }
    case 'material': {
      const rent = Math.round(district.landRent);
      const fill =
        rent >= 65
          ? '#c97b63'
          : rent >= 45
            ? '#dfad7d'
            : rent >= 30
              ? '#ebcf9e'
              : '#dce2cb';
      return {
        value: rent,
        label: `Rent ${rent}`,
        fill,
        textColor: '#1f1c18',
      };
    }
    case 'cohesion': {
      const sol = Math.round(district.solidarity);
      const anm = Math.round(district.anomie);
      const fill =
        anm >= 40
          ? '#cf7d72'
          : sol >= 68
            ? '#7fa89b'
            : sol >= 55
              ? '#b7cfc3'
              : '#e3d5b8';
      return {
        value: sol,
        label: `Sol ${sol}/Anm ${anm}`,
        fill,
        textColor: '#1f1c18',
      };
    }
    case 'power': {
      const maxExcl = Math.round(
        Math.max(0, ...district.cohorts.map((c) => c.statusExclusion)),
      );
      const fill =
        district.policingMode === 'disciplinary'
          ? '#cf8d7e'
          : district.policingMode === 'biopolitical'
            ? '#9bb8c4'
            : '#dfd0b4';
      return {
        value: maxExcl,
        label: `${district.policingMode.slice(0, 3)}·Ex ${maxExcl}`,
        fill,
        textColor: '#1f1c18',
      };
    }
    case 'sorting': {
      const seg = Math.round(district.segregationIndex);
      const fill =
        seg >= 55
          ? '#cc856d'
          : seg >= 35
            ? '#e3ba85'
            : '#a5c4b0';
      return {
        value: seg,
        label: `Seg ${seg}/Pub ${Math.round(district.publicSphere)}`,
        fill,
        textColor: '#1f1c18',
      };
    }
  }
}

export function PhillyMap({
  districts,
  corridors,
  selectedDistrictId,
  activeLens,
  year,
  highlightDistrictId,
  onSelectDistrict,
}: PhillyMapProps) {
  const [hoveredDistrictId, setHoveredDistrictId] = useState<DistrictId | null>(
    null,
  );
  const districtList = Object.values(districts);
  const hovered = hoveredDistrictId ? districts[hoveredDistrictId] : null;
  const hoveredPop = hovered
    ? hovered.cohorts.reduce((s, c) => s + c.population, 0)
    : 0;

  return (
    <div className="atlas-card rounded-lg p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
        <span className="font-atlas font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
          Survey of Philadelphia County · {year}
        </span>
        <span className="truncate max-w-full font-mono-data text-[11px]">
          {hovered
            ? `${hovered.name}: Pop ${hoveredPop} · Rent ${Math.round(hovered.landRent)} · Sol ${Math.round(hovered.solidarity)} · Anm ${Math.round(hovered.anomie)}`
            : 'Click any District to inspect Cohorts & Institutions'}
        </span>
      </div>

      <div className="rounded border-2 border-[var(--paper-rule)] p-1 bg-[var(--paper-inset)]">
        <svg
          viewBox="0 0 680 620"
          className="w-full h-auto rounded-xs border border-[#9f9177] bg-[#efe7d6]"
          role="img"
          aria-label="Interactive historical atlas map of Philadelphia districts and rivers"
        >
        {/* Subtle engraved graticule */}
        <defs>
          <pattern
            id="atlas-grid"
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="#dfd4bf"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>
        <rect width="680" height="620" fill="url(#atlas-grid)" />

        {/* Schuylkill River (West) */}
        <path
          d="M 192 15 C 186 85, 204 165, 202 255 C 200 345, 204 435, 212 520 C 216 560, 232 595, 246 618"
          fill="none"
          stroke="#9db9c7"
          strokeWidth="18"
          strokeLinecap="round"
        />
        <path
          d="M 192 15 C 186 85, 204 165, 202 255 C 200 345, 204 435, 212 520 C 216 560, 232 595, 246 618"
          fill="none"
          stroke="#7293a3"
          strokeWidth="1.5"
        />
        <text
          x="170"
          y="232"
          transform="rotate(-88 170 232)"
          className="fill-[#476878] text-[10px] font-serif italic tracking-widest"
        >
          SCHUYLKILL RIVER
        </text>

        {/* Delaware River (East) */}
        <path
          d="M 548 15 C 522 105, 500 200, 484 295 C 472 370, 464 445, 434 525 C 414 575, 386 602, 360 618"
          fill="none"
          stroke="#9db9c7"
          strokeWidth="26"
          strokeLinecap="round"
        />
        <path
          d="M 548 15 C 522 105, 500 200, 484 295 C 472 370, 464 445, 434 525 C 414 575, 386 602, 360 618"
          fill="none"
          stroke="#6b8d9e"
          strokeWidth="1.8"
        />
        <text
          x="520"
          y="330"
          transform="rotate(-77 520 330)"
          className="fill-[#3f5f6f] text-[11px] font-serif italic tracking-widest"
        >
          DELAWARE RIVER
        </text>

        {/* District Polygons (clickable base layer) */}
        {districtList.map((d) => {
          const isSelected = d.id === selectedDistrictId;
          const isHighlighted = d.id === highlightDistrictId && !isSelected;
          const metric = getDistrictLensMetric(d, activeLens);

          return (
            <g
              key={d.id}
              role="button"
              tabIndex={0}
              aria-label={`Select ${d.name}`}
              aria-pressed={isSelected}
              data-district-id={d.id}
              onClick={() => onSelectDistrict(d.id)}
              onMouseEnter={() => setHoveredDistrictId(d.id)}
              onMouseLeave={() =>
                setHoveredDistrictId((prev) => (prev === d.id ? null : prev))
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDistrict(d.id);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <path
                d={d.svgPath}
                fill={metric.fill}
                fillOpacity={d.settled ? 0.92 : 0.68}
                stroke={isSelected ? '#1f1c18' : isHighlighted ? '#2c4c3e' : '#736552'}
                strokeWidth={isSelected ? 3.2 : isHighlighted ? 3.4 : 1.3}
                strokeDasharray={
                  isHighlighted
                    ? '6 3'
                    : d.jurisdiction === 'lenape-treaty'
                      ? '5 3'
                      : undefined
                }
              />
            </g>
          );
        })}

        {/* Transit Corridors rendered above polygons but beneath District labels */}
        {corridors.map((c) => {
          const from = districts[c.from].labelPos;
          const to = districts[c.to].labelPos;
          const unlocked = year >= c.unlockYear;
          if (!c.built && !unlocked) return null;

          return (
            <line
              key={c.id}
              x1={from.x}
              y1={from.y + 18}
              x2={to.x}
              y2={to.y + 18}
              stroke={c.built ? '#2c4c3e' : '#8a7a62'}
              strokeWidth={c.built ? 2.4 : 1.3}
              strokeDasharray={c.built ? undefined : '4 4'}
              strokeOpacity={c.built ? 0.72 : 0.45}
              className="pointer-events-none"
            />
          );
        })}

        {/* District Labels (always legible on top) */}
        {districtList.map((d) => {
          const metric = getDistrictLensMetric(d, activeLens);
          const shortName = d.name
            .replace(' (Shackamaxon)', '')
            .replace(' (Dock Ward)', '')
            .replace(' (Blockley)', '')
            .replace(' (The Neck)', '');

          return (
            <g key={`label-${d.id}`} className="pointer-events-none select-none">
              <text
                x={d.labelPos.x}
                y={d.labelPos.y - 6}
                textAnchor="middle"
                className="fill-[#1f1c18] text-[11px] font-semibold font-serif"
              >
                {shortName}
              </text>
              <text
                x={d.labelPos.x}
                y={d.labelPos.y + 8}
                textAnchor="middle"
                className="fill-[#3b352c] text-[9px]"
              >
                {metric.label}
              </text>
            </g>
          );
        })}

        {/* Engraved Cartouche */}
        <g transform="translate(22, 542)" className="pointer-events-none select-none">
          <rect
            x="0"
            y="0"
            width="162"
            height="58"
            rx="3"
            fill="#faf6ed"
            fillOpacity="0.92"
            stroke="#8a7a62"
            strokeWidth="1.2"
          />
          <rect
            x="3"
            y="3"
            width="156"
            height="52"
            rx="2"
            fill="none"
            stroke="#c6b79b"
            strokeWidth="0.7"
          />
          <text
            x="10"
            y="20"
            className="fill-[#1d1a16] text-[10px] font-bold font-serif"
          >
            THE PUBLIC CITY
          </text>
          <text x="10" y="34" className="fill-[#56524b] text-[8.5px]">
            Penn-Holme Survey Grid
          </text>
          <text x="10" y="46" className="fill-[#943724] text-[8px] font-semibold">
            {year < 1765
              ? 'Phase I · Proprietary'
              : year < 1825
                ? 'Phase II · Federal Brick'
                : 'Phase III · Civic Survey'}
          </text>
        </g>

        {/* Compass rose & Holme grid callout */}
        <g transform="translate(592, 540)" className="pointer-events-none">
          <circle cx="0" cy="0" r="24" fill="#faf6ed" fillOpacity="0.88" stroke="#8a7a62" />
          <path d="M 0 -18 L 4 0 L 0 18 L -4 0 Z" fill="#943724" />
          <path d="M -18 0 L 0 -4 L 18 0 L 0 4 Z" fill="#26473a" />
          <text x="0" y="-27" textAnchor="middle" className="fill-[#1d1a16] text-[10px] font-serif font-bold">
            N
          </text>
        </g>
        </svg>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-secondary)]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 bg-[#2c4c3e]" />
            Built Corridor
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 border-t-2 border-dashed border-[#8a7a62]" />
            Available Corridor
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-4 border border-dashed border-[#736552] bg-[#e3d5b8]" />
            Lenape Treaty Territory
          </span>
        </div>
        <span className="font-mono-data text-[10px]">
          {activeLens === 'flourishing' && 'Plate Key: Sage ≥68 · Ochre 44–55 · Clay <44'}
          {activeLens === 'material' && 'Plate Key: Terracotta ≥65 Rent · Parchment <30'}
          {activeLens === 'cohesion' && 'Plate Key: Pine ≥68 Solidarity · Brick ≥40 Anomie'}
          {activeLens === 'power' && 'Plate Key: Disciplinary · Biopolitical · Sovereign'}
          {activeLens === 'sorting' && 'Plate Key: Seg ≥55 Terracotta · <35 Integrated'}
        </span>
      </div>
    </div>
  );
}
