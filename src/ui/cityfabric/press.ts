import { type SheetView, countrySteps, engraveSteps, newWork } from './engrave';
import { type CitySurvey, sameCity } from './survey';

/** Main-thread time spent drawing in any one frame, so a turn never holds up a tap or a scroll. */
const BUDGET_MS = 5;
/** The first sheet has nothing on screen to interrupt. */
const FIRST_BUDGET_MS = 14;
const TURN_MS = 1150;
const LENS_MS = 220;

const smooth = (t: number, from: number, to: number) => {
  const s = Math.max(0, Math.min(1, (t - from) / (to - from)));
  return s * s * (3 - 2 * s);
};

function blank(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext('2d', { alpha: false })!];
}

/** Prints surveys onto one canvas, and shows what changed between them. */
export class Press {
  private ctx: CanvasRenderingContext2D | null;
  private shown: { survey: CitySurvey; view: SheetView } | null = null;
  private country: { key: string; sheet: HTMLCanvasElement } | null = null;
  private frame = 0;

  constructor(private canvas: HTMLCanvasElement, private still: () => boolean) {
    this.ctx = canvas.getContext('2d');
  }

  stop() {
    cancelAnimationFrame(this.frame);
  }

  print(survey: CitySurvey, view: SheetView) {
    const { ctx, canvas, shown } = this;
    if (!ctx || view.width < 8 || view.height < 8) return;
    const sameSize = !!shown && shown.view.width === view.width && shown.view.height === view.height;
    const sameSheet = sameSize && shown.view.night === view.night && shown.view.scale === view.scale &&
      Object.entries(view.wash).every(([id, c]) => shown.view.wash[id as keyof SheetView['wash']] === c);
    const sameTown = !!shown && sameCity(shown.survey, survey);
    if (sameSheet && sameTown) return;
    this.stop();

    const [next, pen] = blank(view.width, view.height);
    const steps = this.steps(pen, survey, view);
    const before = shown;
    const budget = before ? BUDGET_MS : FIRST_BUDGET_MS;
    const finish = () => {
      this.shown = { survey, view };
      if (!sameSize) {
        canvas.width = view.width;
        canvas.height = view.height;
      }
      if (!before || !sameSize || this.still()) {
        this.lay(next);
        return;
      }
      const [last, copy] = blank(view.width, view.height);
      copy.drawImage(canvas, 0, 0);
      this.show(last, next, sameTown ? null : newWork(before.survey, survey, view), sameTown ? LENS_MS : TURN_MS);
    };
    const work = () => {
      const start = performance.now();
      while (performance.now() - start < budget) {
        if (steps.next().done) {
          finish();
          return;
        }
      }
      this.frame = requestAnimationFrame(work);
    };
    work();
  }

  private lay(sheet: HTMLCanvasElement, alpha = 1) {
    const { ctx } = this;
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = alpha;
    ctx.drawImage(sheet, 0, 0);
    ctx.globalAlpha = 1;
  }

  /** New work is outlined in red, the old sheet fades through to the new, then the red dries away. */
  private show(last: HTMLCanvasElement, next: HTMLCanvasElement, outline: ReturnType<typeof newWork>, length: number) {
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / length));
      // Drawing the new sheet over the old leaves everything they share perfectly still.
      const through = outline ? smooth(t, 0.22, 0.82) : smooth(t, 0, 1);
      this.lay(last);
      if (through > 0) this.lay(next, through);
      if (outline && t < 1) outline(this.ctx!, smooth(t, 0, 0.5), 1 - smooth(t, 0.62, 1));
      if (t < 1) this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  private *steps(pen: CanvasRenderingContext2D, survey: CitySurvey, view: SheetView): Generator<void, void> {
    // Farms and woods beyond the city are redrawn once a decade.
    const year = Math.max(1682, Math.floor(survey.year / 10) * 10);
    const key = [view.width, view.height, view.scale, view.left, view.top, view.night, survey.era, survey.seed, year].join();
    if (this.country?.key !== key) {
      const [sheet, land] = blank(view.width, view.height);
      yield* countrySteps(land, { ...survey, year }, view);
      this.country = { key, sheet };
    }
    yield* engraveSteps(pen, survey, view, this.country.sheet);
  }
}
