import { ROASTS, type Coffee, type Roast, type Shot } from './db';
import { ROAST_LABEL, fmtDate, fmtTime, grams, num, ratio } from './brew';

/**
 * Plain numeric entry with the decimal keypad. Keeps the raw text so "18." or "36,5" can be typed;
 * the caller parses it with parseNum when saving.
 */
export function NumField({
  id,
  label,
  unit,
  value,
  placeholder = '–',
  onChange,
}: {
  id: string;
  label: string;
  unit?: string;
  value: string;
  placeholder?: string;
  onChange: (v: string) => void;
}) {
  return (
    <div class="gauge">
      <label for={id}>{label}</label>
      <div class="readout">
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          enterKeyHint="next"
          placeholder={placeholder}
          value={value}
          onFocus={(e) => (e.currentTarget as HTMLInputElement).select()}
          onInput={(e) => onChange((e.currentTarget as HTMLInputElement).value.replace(/[^\d.,]/g, ''))}
        />
        {unit && <span class="unit">{unit}</span>}
      </div>
    </div>
  );
}

const STAR = 'M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z';

export function StarIcon({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" class={on ? 'star on' : 'star'} aria-hidden="true">
      <path d={STAR} />
    </svg>
  );
}

export function Stars({ value, onChange }: { value?: number; onChange: (v: number | undefined) => void }) {
  return (
    <div class="stars" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? 's' : ''}`}
          onClick={() => onChange(value === n ? undefined : n)}
        >
          <StarIcon on={!!value && n <= value} />
        </button>
      ))}
    </div>
  );
}

export function StarsInline({ value }: { value?: number }) {
  if (!value) return null;
  return (
    <span class="stars-inline" aria-label={`${value} of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon on={n <= value} />
      ))}
    </span>
  );
}

export function RoastPicker({ value, onChange }: { value?: Roast; onChange: (v: Roast | undefined) => void }) {
  return (
    <div class="roast-picker" role="radiogroup" aria-label="Roast level">
      {ROASTS.map((r, i) => (
        <button
          type="button"
          role="radio"
          aria-checked={value === r}
          class={value === r ? 'on' : ''}
          style={{ '--roast': `var(--roast-${i})` }}
          onClick={() => onChange(value === r ? undefined : r)}
        >
          <span class="bean" aria-hidden="true" />
          {ROAST_LABEL[r]}
        </button>
      ))}
    </div>
  );
}

export function RoastTag({ roast }: { roast?: Roast }) {
  if (!roast) return null;
  return (
    <span class="roast-tag" style={{ '--roast': `var(--roast-${ROASTS.indexOf(roast)})` }}>
      <span class="bean" aria-hidden="true" />
      {ROAST_LABEL[roast]}
    </span>
  );
}

/** "18 → 36g · 1:2.0 · 28s · #12" */
export function Recipe({ shot }: { shot: Shot }) {
  const parts: string[] = [];
  if (shot.dose !== undefined || shot.yield !== undefined) parts.push(`${grams(shot.dose)} → ${grams(shot.yield)}g`);
  const r = ratio(shot.dose, shot.yield);
  if (r) parts.push(r);
  if (shot.time !== undefined) parts.push(`${num(shot.time, 1)}s`);
  if (shot.grind !== undefined) parts.push(`#${num(shot.grind)}`);
  return <span class="recipe">{parts.join(' · ') || 'No measurements'}</span>;
}

/** Titled with the coffee's name when given (history), otherwise the date (a coffee's own page). */
export function ShotRow({ shot, coffee }: { shot: Shot; coffee?: Coffee }) {
  return (
    <a class="shot-row" href={`#/shot/${shot.id}`}>
      <div class="shot-head">
        <span class="shot-title">{coffee ? coffee.name : fmtDate(shot.at)}</span>
        <span class="shot-when">{fmtTime(shot.at)}</span>
      </div>
      <div class="shot-sub">
        <Recipe shot={shot} />
        <StarsInline value={shot.rating} />
      </div>
      {shot.notes && <p class="shot-notes">{shot.notes}</p>}
    </a>
  );
}
