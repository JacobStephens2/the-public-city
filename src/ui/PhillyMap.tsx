import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type {
  AutonomousCivicEvent,
  District,
  DistrictId,
  SociologicalLens,
  StreetVoice,
  TransitCorridor,
  TurnMigrationFlow,
} from '../sim/types';
import { type ActionReceipt, shortDistrictName } from './actionFeedback';
import { CityFabric, type FabricCity, institutionSites, surveyCity } from './cityfabric';

interface PhillyMapProps {
  /** The whole game, so the drawing can show Laws and past fires. */
  city?: FabricCity;
  districts: Record<DistrictId, District>;
  corridors: TransitCorridor[];
  seals: Set<DistrictId>;
  pledgeId?: DistrictId;
  /** The calm map of the Simple view: names and colors, no readings. */
  petitionMap?: { requests: DistrictId[] };
  selectedDistrictId: DistrictId;
  activeLens: SociologicalLens;
  year: number;
  highlightDistrictId?: DistrictId | null;
  recentAction?: ActionReceipt | null;
  lastTurnEvents?: AutonomousCivicEvent[];
  lastTurnMigrations?: TurnMigrationFlow[];
  streetVoices?: Record<DistrictId, StreetVoice[]>;
  ambientPaused?: boolean;
  murmursEnabled?: boolean;
  speakingDistrictId?: DistrictId | null;
  onSelectDistrict: (id: DistrictId) => void;
  /** Residents as every screen writes them, from the simulation's own count. */
  people?: (count: number) => string;
}

export function getDistrictLensMetric(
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
        label: `Sol ${sol} · Anm ${anm}`,
        fill,
        textColor: '#1f1c18',
      };
    }
    case 'power': {
      const maxExcl = Math.round(
        Math.max(0, ...district.cohorts.map((c) => c.statusExclusion)),
      );
      const modeShort =
        district.policingMode === 'disciplinary'
          ? 'Dis'
          : district.policingMode === 'biopolitical'
            ? 'Bio'
            : 'Sov';
      const fill =
        district.policingMode === 'disciplinary'
          ? '#cf8d7e'
          : district.policingMode === 'biopolitical'
            ? '#9bb8c4'
            : '#dfd0b4';
      return {
        value: maxExcl,
        label: `${modeShort} · Excl ${maxExcl}`,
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
        label: `Seg ${seg} · Sph ${Math.round(district.publicSphere)}`,
        fill,
        textColor: '#1f1c18',
      };
    }
  }
}

export function PhillyMap({
  city,
  districts,
  corridors,
  seals, pledgeId, selectedDistrictId, petitionMap,
  activeLens,
  year,
  highlightDistrictId,
  recentAction = null,
  lastTurnEvents = [],
  lastTurnMigrations = [],
  streetVoices,
  ambientPaused = false,
  murmursEnabled = true,
  speakingDistrictId = null,
  onSelectDistrict,
  people = String,
}: PhillyMapProps) {
  const [hoveredDistrictId, setHoveredDistrictId] = useState<DistrictId | null>(
    null,
  );
  const [ambientMurmur, setAmbientMurmur] = useState<{
    key: number;
    districtId: DistrictId;
    districtShort: string;
    cohortLabel: string;
    quote: string;
  } | null>(null);
  const [murmurHovered, setMurmurHovered] = useState(false);
  const murmurHoveredRef = useRef(false);
  const murmurClearTimerRef = useRef<number | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [murmurPos, setMurmurPos] = useState<{
    left: number;
    top: number;
    width: number;
    placeBelow: boolean;
  } | null>(null);
  const districtList = Object.values(districts);
  const fabricCity = useMemo<FabricCity>(() => city ?? { year, districts, corridors }, [city, year, districts, corridors]);
  const survey = useMemo(() => surveyCity(fabricCity), [fabricCity]);

  useEffect(() => {
    if (!murmursEnabled || ambientPaused || recentAction || !streetVoices) {
      setAmbientMurmur(null);
      return;
    }
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const eventDistrictIds = lastTurnEvents.map((ev) => ev.districtId);
    const voiceDistricts = Object.values(districts)
      .filter((d) => d.settled && (streetVoices[d.id]?.length ?? 0) > 0)
      .sort((a, b) => {
        const aEv = eventDistrictIds.includes(a.id) ? 0 : 1;
        const bEv = eventDistrictIds.includes(b.id) ? 0 : 1;
        return aEv - bEv;
      });
    if (voiceDistricts.length === 0) return;

    let idx = 0;

    const scheduleClear = (delayMs: number) => {
      if (murmurClearTimerRef.current !== null) {
        window.clearTimeout(murmurClearTimerRef.current);
      }
      murmurClearTimerRef.current = window.setTimeout(() => {
        if (!murmurHoveredRef.current) {
          setAmbientMurmur(null);
        }
      }, delayMs);
    };

    const triggerNext = () => {
      if (murmurHoveredRef.current) return;
      const target = voiceDistricts[idx % voiceDistricts.length];
      const pool = streetVoices[target.id] ?? [];
      const voice = pool[idx % pool.length];
      idx += 1;
      if (!voice) return;
      const cleaned = voice.quote.replace(/^"|"$/g, '').trim();
      setAmbientMurmur({
        key: Date.now() + idx,
        districtId: target.id,
        districtShort: shortDistrictName(target.name),
        cohortLabel: voice.cohortLabel,
        quote: cleaned,
      });
      scheduleClear(8500);
    };

    const startTimer = window.setTimeout(triggerNext, 3200);
    const interval = window.setInterval(triggerNext, 11500);
    return () => {
      window.clearTimeout(startTimer);
      window.clearInterval(interval);
      if (murmurClearTimerRef.current !== null) {
        window.clearTimeout(murmurClearTimerRef.current);
      }
    };
  }, [murmursEnabled, ambientPaused, recentAction, streetVoices, districts, lastTurnEvents]);

  useEffect(() => {
    if (!ambientMurmur) {
      setMurmurPos(null);
      return;
    }
    const updatePos = () => {
      const target = districts[ambientMurmur.districtId];
      const svg = svgRef.current;
      if (!target || !svg) return;
      const transform = svg.getScreenCTM();
      if (!transform) return;
      const { x: anchorX, y: anchorY } = new DOMPoint(
        target.labelPos.x, target.labelPos.y,
      ).matrixTransform(transform);
      const width = Math.min(320, Math.max(220, window.innerWidth - 24));
      const halfW = width / 2;
      const left = Math.max(
        12 + halfW,
        Math.min(window.innerWidth - 12 - halfW, anchorX),
      );
      const placeBelow = anchorY < 165;
      const top = placeBelow
        ? Math.min(window.innerHeight - 16, anchorY + 22)
        : Math.max(76, anchorY - 22);
      setMurmurPos({ left, top, width, placeBelow });
    };
    updatePos();
    const ro =
      typeof ResizeObserver !== 'undefined' && mapContainerRef.current
        ? new ResizeObserver(updatePos)
        : null;
    if (ro && mapContainerRef.current) {
      ro.observe(mapContainerRef.current);
    }
    window.addEventListener('resize', updatePos);
    window.addEventListener('scroll', updatePos, true);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updatePos);
      window.removeEventListener('scroll', updatePos, true);
    };
  }, [ambientMurmur, districts]);
  const plainMap = Boolean(petitionMap);
  // The map shrinks with its frame, but its words must stay readable.
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const box = mapContainerRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const r = svgRef.current?.getBoundingClientRect();
      if (r?.width) setScale(Math.round(Math.min(r.width / 556, r.height / 620) * 50) / 50);
    });
    ro.observe(box);
    return () => ro.disconnect();
  }, []);
  const size = (units: number) => Math.max(units, Math.min(16.5, 11.2 / scale));
  const wash = Object.fromEntries(districtList.map((d) => [d.id,
    getDistrictLensMetric(d, activeLens).fill,
  ])) as Record<DistrictId, string>;
  const hovered = hoveredDistrictId ? districts[hoveredDistrictId] : null;
  const living = (d: District) => people(d.cohorts.reduce((s, c) => s + c.population, 0));
  const hoveredPop = hovered ? living(hovered) : '';

  return (
    <div className="atlas-card rounded-lg p-2.5 flex flex-col flex-1 min-h-0">
      {!petitionMap && <div className="mb-1.5 hidden sm:flex [@media(max-height:820px)]:lg:hidden h-5 flex-nowrap items-center justify-between gap-3 overflow-hidden text-xs text-[var(--ink-secondary)] shrink-0">
        <span className="shrink-0 whitespace-nowrap font-atlas font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
          Survey of Philadelphia County · {year}
        </span>
        <span
          title={
            hovered
              ? `${hovered.name}: ${hoveredPop} people · Rent ${Math.round(hovered.landRent)} · Solidarity ${Math.round(hovered.solidarity)} · Anomie ${Math.round(hovered.anomie)}`
              : undefined
          }
          className="min-w-0 flex-1 truncate text-right font-mono-data text-[11px]"
        >
          {hovered
            ? `${shortDistrictName(hovered.name)}: ${hoveredPop} people · Rent ${Math.round(hovered.landRent)} · Solidarity ${Math.round(hovered.solidarity)} · Anomie ${Math.round(hovered.anomie)}`
            : 'Select a District to use its Inspector or Levers'}
        </span>
      </div>}

      <div
        ref={mapContainerRef}
        className="relative flex-1 min-h-0 flex items-center justify-center rounded border-2 border-[var(--paper-rule)] p-1 bg-[var(--paper-inset)] overflow-hidden"
      >
        <CityFabric survey={survey} city={fabricCity} wash={wash} over={svgRef} />
        <svg
          ref={svgRef}
          viewBox="14 0 556 620"
          preserveAspectRatio="xMidYMid meet"
          className="relative w-full h-full max-h-full rounded-xs border border-[#9f9177]"
          role="group"
          aria-label="Interactive historical atlas map of Philadelphia districts and rivers"
        >
        {/* Paper, rivers, streets and buildings are drawn beneath by CityFabric. */}
        <text
          x="198"
          y="232"
          transform="rotate(-88 198 232)"
          className="fill-[var(--map-river-label)] font-serif font-semibold italic tracking-widest pointer-events-none select-none"
          fontSize={size(11)}
        >
          SCHUYLKILL RIVER
        </text>

        <text
          x="490"
          y="352"
          transform="rotate(-80 490 352)"
          className="fill-[var(--map-river-label)] font-serif italic tracking-widest"
          fontSize={size(11.5)}
        >
          DELAWARE RIVER
        </text>

        {/* District Polygons (clickable base layer) */}
        {districtList.map((d) => {
          const isSelected = d.id === selectedDistrictId;
          const requested = petitionMap?.requests.includes(d.id);
          const isHighlighted = d.id === highlightDistrictId && !isSelected;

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
              className="cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1f1c18]"
            >
              <title>
                {petitionMap ? d.name : `${d.name} — ${living(d)} people, Land Rent ${Math.round(d.landRent)}, Solidarity ${Math.round(d.solidarity)}, Anomie ${Math.round(d.anomie)}, Segregation ${Math.round(d.segregationIndex)}, Public Sphere ${Math.round(d.publicSphere)}, Mode: ${d.policingMode}`}
              </title>
              <path
                d={d.svgPath}
                fill="transparent"
                stroke={requested ? '#943724' : isSelected ? '#1f1c18' : isHighlighted ? '#2c4c3e' : '#736552'}
                strokeWidth={requested ? 3.6 : isSelected ? 3.2 : isHighlighted ? 3.4 : 1}
                strokeDasharray={
                  isHighlighted
                    ? '6 3'
                    : d.jurisdiction === 'lenape-treaty'
                      ? '5 3'
                      : undefined
                }
              />
              {institutionSites(survey, d.id).map((site) => (
                <circle key={site.id} cx={site.x} cy={site.y - 4} r="6.5" fill="transparent">
                  <title>{site.founded ? `${site.name} (founded by you)` : site.name}</title>
                </circle>
              ))}
            </g>
          );
        })}

        {/* Transit Corridors rendered above polygons but beneath District labels */}
        {!petitionMap && corridors.map((c) => {
          const from = districts[c.from].labelPos;
          const to = districts[c.to].labelPos;
          const unlocked = year >= c.unlockYear;
          if (!c.built && !unlocked) return null;

          const flow = lastTurnMigrations.find(
            (m) =>
              (m.fromId === c.from && m.toId === c.to) ||
              (m.fromId === c.to && m.toId === c.from),
          );
          const mx = (from.x + to.x) / 2;
          const my = (from.y + to.y) / 2 + 18;
          const flowArrow = flow
            ? flow.fromId === c.from
              ? `→ +${people(flow.amount)}`
              : `+${people(flow.amount)} ←`
            : null;

          return (
            <g key={c.id} className="pointer-events-none">
              {!c.built && (
                <line
                  x1={from.x}
                  y1={from.y + 18}
                  x2={to.x}
                  y2={to.y + 18}
                  stroke="#4b3a26"
                  strokeWidth={1.3}
                  strokeDasharray="4 4"
                  strokeOpacity={0.6}
                />
              )}
              {c.built && flowArrow && (
                <g>
                  <rect
                    x={mx - size(10) * 2.6}
                    y={my - size(10) * 0.8}
                    width={size(10) * 5.2}
                    height={size(10) * 1.45}
                    rx="3"
                    fill="#1f3b2e"
                    fillOpacity="0.9"
                    stroke="#faf6ed"
                    strokeWidth="0.8"
                  />
                  <text
                    x={mx}
                    y={my + 2}
                    textAnchor="middle"
                    className="fill-[#faf6ed] font-mono-data font-semibold"
                    fontSize={size(10)}
                  >
                    {flowArrow}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* District names and lens readings share a centered stack inside the polygon. */}
        {districtList.map((d) => {
          const metric = getDistrictLensMetric(d, activeLens);
          const [name, second] = shortDistrictName(d.name).split(/ (?=& |\()/);
          const requested = pledgeId === d.id || petitionMap?.requests.includes(d.id);
          const marked = seals.has(d.id) || requested;
          const nameSize = d.id === 'northern-liberties' ? 12 : d.id === 'west-philly' ? 13 : 14;
          // A small map keeps the name and the reading, and lets the rest go.
          const small = 11.5 * scale < 11;
          const text = size(nameSize);
          const names = small && name.length > 14 ? name.split(' ') : [name];
          const reading = plainMap ? [] : small && metric.label.length * size(11.5) > 170 ? metric.label.split(' · ') : [metric.label];
          const lines = [
            ...names.map((words) => ({ words, fontSize: text, fontWeight: 700, step: text })),
            ...(second && !small ? [{ words: second, fontSize: 11.5, fontWeight: 500, step: 14 }] : []),
            ...reading.map((words) => ({ words, fontSize: size(words.length > 15 ? 10 : 11.5), fontWeight: 600, step: size(14.5) })),
          ];
          // Southwark narrows toward the Delaware at the bottom of its polygon.
          const x = d.labelPos.x - (d.id === 'southwark' ? 4 : 0);
          const top = 5 - lines.slice(1).reduce((h, l) => h + l.step, 0) / 2 + (marked ? 6 : 0);
          return (
            <g
              key={d.id}
              transform={`translate(${x} ${d.labelPos.y})`}
              className="pointer-events-none select-none"
              textAnchor="middle"
            >
              <g
                data-map-label={d.id}
                paintOrder="stroke"
                stroke="#f5efe2"
                strokeWidth="2.8"
                strokeLinejoin="round"
                fill="#1f1c18"
              >
                {lines.map((l, i) => (
                  <text key={l.words} y={top + lines.slice(1, i + 1).reduce((h, b) => h + b.step, 0)} fontSize={l.fontSize} fontWeight={l.fontWeight} letterSpacing="-0.2">
                    {l.words}
                  </text>
                ))}
              </g>
              {marked && (
                <g transform="translate(0 -25)" aria-hidden="true">
                  <circle r="8.5" fill={requested ? '#923821' : '#203f35'} stroke="#ffda92" strokeWidth="2" />
                  <text y="5" fontSize="14" fontWeight="bold" fill="#ffda92">
                    {requested ? '!' : '✦'}
                  </text>
                </g>
              )}
            </g>
          );
        })}

        {/* Autonomous Civic Event Map Beacons */}
        {speakingDistrictId && districts[speakingDistrictId] && (() => {
          const speaking = districts[speakingDistrictId];
          return (
            <circle
              data-testid="street-voice-ring"
              cx={speaking.labelPos.x}
              cy={speaking.labelPos.y}
              r="22"
              fill="none"
              stroke="#9b7034"
              strokeWidth="2.2"
              strokeDasharray="4 3"
              className="atlas-event-beacon pointer-events-none"
            />
          );
        })()}
        {lastTurnEvents.map((ev) => {
          const target = districts[ev.districtId];
          if (!target) return null;
          const px = target.labelPos.x + 36;
          const py = Math.max(24, target.labelPos.y - 28);
          const positive = ev.kind === 'grassroots' || ev.kind === 'boom';
          const fill = positive ? '#26473a' : '#943724';
          return (
            <g
              key={ev.id}
              role="button"
              tabIndex={0}
              aria-label={`Autonomous event in ${shortDistrictName(target.name)}: ${ev.headline}`}
              data-testid="autonomous-event-pin"
              onClick={() => onSelectDistrict(ev.districtId)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDistrict(ev.districtId);
                }
              }}
              className="cursor-pointer focus:outline-none"
            >
              <title>{`${ev.headline} (${ev.deltaLabel}) — ${ev.detail}`}</title>
              <circle
                cx={px}
                cy={py}
                r="7.5"
                fill="none"
                stroke={fill}
                strokeWidth="1.6"
                className="atlas-event-beacon pointer-events-none"
              />
              <circle
                cx={px}
                cy={py}
                r="4.2"
                fill={fill}
                stroke="#faf6ed"
                strokeWidth="1.2"
              />
            </g>
          );
        })}

        {/* Action confirmation pulse & rising metric callout */}
        {recentAction?.districtId &&
          districts[recentAction.districtId] &&
          (() => {
            const target = districts[recentAction.districtId!];
            const calloutX = Math.max(144, target.labelPos.x);
            const calloutY = Math.max(44, target.labelPos.y - 36);
            const pillWidth = Math.min(
              250,
              Math.max(148, recentAction.mapCallout.length * 5.6 + 22),
            );
            return (
              <g
                key={`action-fx-${recentAction.id}`}
                className="pointer-events-none select-none"
              >
                <circle
                  cx={target.labelPos.x}
                  cy={target.labelPos.y}
                  r="14"
                  fill="none"
                  stroke="#26473a"
                  strokeWidth="2.5"
                  className="animate-atlas-pulse-ring"
                />
                <g
                  className="animate-atlas-float-up"
                  data-testid="map-action-callout"
                >
                  <rect
                    x={calloutX - pillWidth / 2}
                    y={calloutY - 12}
                    width={pillWidth}
                    height="22"
                    rx="4"
                    fill="#1f3b2e"
                    fillOpacity="0.95"
                    stroke="#d6c5a3"
                    strokeWidth="1.2"
                  />
                  <text
                    x={calloutX}
                    y={calloutY + 2.5}
                    textAnchor="middle"
                    className="fill-[#faf6ed] font-semibold font-sans"
                    fontSize={size(10.5)}
                  >
                    {recentAction.mapCallout}
                  </text>
                </g>
              </g>
            );
          })()}

        {/* Engraved Cartouche */}
        {scale >= 1 && <g transform="translate(22, 542)" className="pointer-events-none select-none">
          <rect
            x="0"
            y="0"
            width="162"
            height="58"
            rx="3"
            fill="var(--paper-card)"
            stroke="var(--paper-rule)"
            strokeWidth="1.2"
          />
          <rect
            x="3"
            y="3"
            width="156"
            height="52"
            rx="2"
            fill="none"
            stroke="var(--paper-rule)"
            strokeWidth="0.7"
          />
          <text
            x="10"
            y="19"
            fontSize="12"
            className="fill-[var(--ink-primary)] font-bold font-serif"
          >
            THE PUBLIC CITY
          </text>
          <text x="10" y="33" fontSize="11" className="fill-[var(--ink-secondary)]">
            Penn-Holme Survey Grid
          </text>
          <text x="10" y="47" fontSize="11" className="fill-[var(--philly-brick)] font-semibold">
            {year < 1765
              ? 'Phase I · Proprietary'
              : year < 1825
                ? 'Phase II · Federal Brick'
                : 'Phase III · Civic Survey'}
          </text>
        </g>}

        {/* Compass rose & Holme grid callout */}
        <g transform="translate(519, 540)" className="pointer-events-none">
          <circle cx="0" cy="0" r="24" fill="#faf6ed" fillOpacity="0.88" stroke="#8a7a62" />
          <path d="M 0 -18 L 4 0 L 0 18 L -4 0 Z" fill="#943724" />
          <path d="M -18 0 L 0 -4 L 18 0 L 0 4 Z" fill="#26473a" />
          <text x="0" y="-27" textAnchor="middle" fontSize={size(11)} className="fill-[#1d1a16] font-serif font-bold">
            N
          </text>
        </g>
        </svg>

        {/* Full-text hover-to-pause Street Voice murmur card (portaled above adjacent panels) */}
        {typeof document !== 'undefined' &&
          ambientMurmur &&
          !recentAction &&
          murmurPos &&
          createPortal(
            <div
              key={ambientMurmur.key}
              data-testid="ambient-map-murmur"
              onMouseEnter={() => {
                murmurHoveredRef.current = true;
                setMurmurHovered(true);
                if (murmurClearTimerRef.current !== null) {
                  window.clearTimeout(murmurClearTimerRef.current);
                  murmurClearTimerRef.current = null;
                }
              }}
              onMouseLeave={() => {
                murmurHoveredRef.current = false;
                setMurmurHovered(false);
                if (murmurClearTimerRef.current !== null) {
                  window.clearTimeout(murmurClearTimerRef.current);
                }
                murmurClearTimerRef.current = window.setTimeout(() => {
                  if (!murmurHoveredRef.current) {
                    setAmbientMurmur(null);
                  }
                }, 1800);
              }}
              onClick={() => onSelectDistrict(ambientMurmur.districtId)}
              role="button"
              tabIndex={0}
              aria-label={`Read Street Voice from ${ambientMurmur.districtShort} and inspect ward`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectDistrict(ambientMurmur.districtId);
                }
              }}
              style={{
                left: `${murmurPos.left}px`,
                top: `${murmurPos.top}px`,
                width: `${murmurPos.width}px`,
                transform: murmurPos.placeBelow
                  ? `translate(-50%, 0%)${murmurHovered ? ' scale(1.02)' : ''}`
                  : `translate(-50%, -100%)${murmurHovered ? ' scale(1.02)' : ''}`,
              }}
              className={`atlas-ambient-murmur fixed z-30 rounded-lg border bg-[#faf6ed]/98 px-3 py-2 shadow-2xl text-left cursor-pointer transition-all duration-150 ${
                murmurHovered
                  ? 'border-[#26473a] ring-2 ring-[#26473a]/35'
                  : 'border-[#8f7e63] hover:border-[#26473a]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-semibold text-[#26473a]">
                  {ambientMurmur.districtShort} ·{' '}
                  <span className="font-normal text-[#585046]">
                    {ambientMurmur.cohortLabel}
                  </span>
                </span>
                <span className="shrink-0 flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#26473a] underline">
                    Inspect →
                  </span>
                  <button
                    type="button"
                    aria-label="Dismiss street voice"
                    onClick={(e) => {
                      e.stopPropagation();
                      murmurHoveredRef.current = false;
                      setMurmurHovered(false);
                      setAmbientMurmur(null);
                    }}
                    className="rounded px-1 text-[#6e6457] hover:bg-[#e5dcc9] hover:text-[#1f1c18] cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              </div>
              <p className="mt-1 text-sm italic font-atlas leading-snug text-[#1f1c18] whitespace-normal">
                “{ambientMurmur.quote}”
              </p>
              {murmurHovered && (
                <div className="mt-1 border-t border-[#e2d7c1] pt-1 text-xs font-medium text-[#26473a]">
                  Paused while reading · Click card to inspect {ambientMurmur.districtShort}
                </div>
              )}
            </div>,
            document.body,
          )}
      </div>

      {!petitionMap && <div className="mt-2.5 space-y-1.5 text-[11px] text-[var(--ink-secondary)]">
        {/* Active Lens Shorthand & Color-Swatched Key (all bands covered, zero cryptic terms) */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-[var(--paper-rule)] bg-[var(--paper-bg)] px-2.5 py-1.5">
          <div className="font-medium text-[var(--ink-primary)]">
            {activeLens === 'flourishing' && (
              <span>
                <strong>Key:</strong> Flr = Human Flourishing (0–100 · ↑ higher is better)
              </span>
            )}
            {activeLens === 'material' && (
              <span>
                <strong>Key:</strong> Rent = Land &amp; Housing Cost (0–100 · ↓ lower eases rent)
              </span>
            )}
            {activeLens === 'cohesion' && (
              <span>
                <strong>Key:</strong> Sol = Solidarity (↑) · Anm = Anomie (↓ lower is better)
              </span>
            )}
            {activeLens === 'power' && (
              <span>
                <strong>Key:</strong> Sov/Dis/Bio = Mode · Excl = Peak Cohort Exclusion (↓ lower is better; ≥35 hurts Dignity)
              </span>
            )}
            {activeLens === 'sorting' && (
              <span>
                <strong>Key:</strong> Seg = Segregation (↓) · Sph = Public Sphere (↑)
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-[11px]">
            {activeLens === 'flourishing' && (
              <>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#82a67d]" />≥68</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#b6c79a]" />56–67</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#e4cd91]" />44–55</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#d9937e]" />&lt;44</span>
              </>
            )}
            {activeLens === 'material' && (
              <>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#c97b63]" />≥65 High</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#dfad7d]" />45–64</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#ebcf9e]" />30–44</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#dce2cb]" />&lt;30 Low</span>
              </>
            )}
            {activeLens === 'cohesion' && (
              <>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#7fa89b]" />Sol ≥68</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#b7cfc3]" />55–67</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#e3d5b8]" />&lt;55</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#cf7d72]" />Anm ≥40</span>
              </>
            )}
            {activeLens === 'power' && (
              <>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#dfd0b4]" />Sovereign</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#cf8d7e]" />Disciplinary</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#9bb8c4]" />Biopolitical</span>
              </>
            )}
            {activeLens === 'sorting' && (
              <>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#a5c4b0]" />&lt;35 Integrated</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#e3ba85]" />35–54 Mixed</span>
                <span className="inline-flex items-center gap-1"><span className="h-2.5 w-3 rounded-xs border border-[#736552] bg-[#cc856d]" />≥55 Sorted</span>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 [@media(max-height:820px)]:lg:hidden">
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
              <span className="inline-block h-2.5 w-3 rounded-t-sm bg-[#b0381f]" />
              Founded by you
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-3 w-4 border border-dashed border-[#736552] bg-[#e3d5b8]" />
              Lenape Treaty Territory
            </span>
          </div>
          <span>12 Historic Districts · Delaware–Schuylkill Peninsula</span>
        </div>
      </div>}
    </div>
  );
}
