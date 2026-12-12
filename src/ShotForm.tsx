import { useEffect, useRef, useState } from 'preact/hooks';
import type { Shot } from './db';
import { uid } from './db';
import { defaultCoffee, fmtDate, prefill, ratio, round, toLocalInput, type Recipe as RecipeT } from './brew';
import { deleteShot, saveShot, useStore } from './store';
import { navigate } from './router';
import { Recipe, Stars, StarsInline, Stepper } from './ui';

/** Stopwatch for the shot. Tap to start when the pump starts, tap again to stop. */
function ShotTimer({ onStop }: { onStop: (seconds: number) => void }) {
  const [start, setStart] = useState<number | null>(null);
  const [, tick] = useState(0);
  const raf = useRef(0);

  useEffect(() => {
    if (start === null) return;
    const loop = () => {
      tick((n) => n + 1);
      raf.current = requestAnimationFrame(loop);
    };
    raf.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf.current);
  }, [start]);

  const elapsed = start === null ? 0 : (performance.now() - start) / 1000;

  const toggle = () => {
    if (start === null) {
      setStart(performance.now());
      navigator.vibrate?.(30);
    } else {
      onStop(round(elapsed, 1));
      setStart(null);
      navigator.vibrate?.([20, 40, 20]);
    }
  };

  return (
    <button type="button" class={start === null ? 'timer' : 'timer running'} onClick={toggle}>
      {start === null ? (
        <>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 2M10 2h4" />
          </svg>
          Start timer
        </>
      ) : (
        <>
          <span class="live">{elapsed.toFixed(1)}s</span>
          Tap to stop
        </>
      )}
    </button>
  );
}

export function ShotForm({ editId, fromShotId, coffeeId: presetCoffee }: { editId?: string; fromShotId?: string; coffeeId?: string }) {
  const { coffees, shots, settings } = useStore();
  const existing = editId ? shots.find((s) => s.id === editId) : undefined;
  const template = fromShotId ? shots.find((s) => s.id === fromShotId) : undefined;
  const active = coffees.filter((c) => !c.archived || c.id === existing?.coffeeId || c.id === template?.coffeeId);

  const initialCoffee = existing?.coffeeId ?? template?.coffeeId ?? presetCoffee ?? defaultCoffee(shots, coffees);
  const initialRecipe = (): RecipeT => {
    if (existing) return existing;
    if (template) return { dose: template.dose, grind: template.grind, yield: template.yield, time: template.time };
    return prefill(shots, initialCoffee).recipe;
  };

  const [coffeeId, setCoffeeId] = useState<string | undefined>(initialCoffee);
  const [recipe, setRecipe] = useState<RecipeT>(initialRecipe);
  const [rating, setRating] = useState<number | undefined>(existing?.rating);
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [at, setAt] = useState<number | null>(existing?.at ?? null);
  const [editTime, setEditTime] = useState(false);

  if (editId && !existing) {
    return (
      <section class="empty">
        <p>That shot no longer exists.</p>
        <a href="#/shots">Back to shots</a>
      </section>
    );
  }

  if (!coffees.length) {
    return (
      <section class="empty">
        <div class="empty-mark" aria-hidden="true" />
        <h2>Add a coffee first</h2>
        <p>Shots are logged against a coffee, so you can see how each bag dialed in.</p>
        <a class="btn primary" href="#/coffees/new/pull">
          Add coffee
        </a>
      </section>
    );
  }

  // Reference: the last shot of this coffee (other than the one being edited).
  const ref = coffeeId ? shots.find((s) => s.coffeeId === coffeeId && s.id !== existing?.id) : undefined;

  const pick = (id: string) => {
    setCoffeeId(id);
    // New shots follow the chosen coffee's last recipe. Edits keep what was recorded.
    if (!existing) setRecipe(prefill(shots, id).recipe);
  };

  const field = (k: keyof RecipeT) => (v: number | undefined) => setRecipe((r) => ({ ...r, [k]: v }));

  const submit = async (e: Event) => {
    e.preventDefault();
    if (!coffeeId) return;
    const s: Shot = {
      id: existing?.id ?? uid(),
      at: at ?? Date.now(),
      coffeeId,
      dose: recipe.dose,
      grind: recipe.grind,
      yield: recipe.yield,
      time: recipe.time,
      rating,
      notes: notes.trim() || undefined,
    };
    await saveShot(s);
    navigate(`/coffees/${coffeeId}`);
  };

  const remove = async () => {
    if (!existing || !confirm('Delete this shot?')) return;
    await deleteShot(existing.id);
    navigate(`/coffees/${existing.coffeeId}`);
  };

  const r = ratio(recipe.dose, recipe.yield);

  return (
    <form class="shot-form" onSubmit={submit}>
      <section class="panel">
        <div class="panel-label">
          <span>Coffee</span>
          <a href="#/coffees/new/pull" class="link">
            + New
          </a>
        </div>
        <div class="chips" role="radiogroup" aria-label="Coffee">
          {active.map((c) => (
            <button
              type="button"
              role="radio"
              aria-checked={coffeeId === c.id}
              class={coffeeId === c.id ? 'chip on' : 'chip'}
              onClick={() => pick(c.id)}
            >
              <span class="chip-name">{c.name}</span>
              {c.roaster && <span class="chip-sub">{c.roaster}</span>}
            </button>
          ))}
        </div>
        {!active.length && (
          <p class="hint">
            Every coffee is marked finished. <a href="#/coffees">Open one</a> to put it back in rotation, or add a new one.
          </p>
        )}
        {ref && (
          <div class="last">
            <div class="last-head">
              <span>Last shot · {fmtDate(ref.at)}</span>
              <StarsInline value={ref.rating} />
            </div>
            <Recipe shot={ref} />
            {ref.notes && <p class="last-notes">“{ref.notes}”</p>}
          </div>
        )}
      </section>

      <section class="gauges">
        <Stepper id="dose" label="Dose" unit="g" value={recipe.dose} step={0.1} places={2} onChange={field('dose')} />
        <Stepper id="grind" label="Grind" value={recipe.grind} step={settings.grindStep} places={2} onChange={field('grind')} />
        <Stepper id="yield" label="Yield" unit="g" value={recipe.yield} step={0.5} places={2} onChange={field('yield')} />
        <Stepper id="time" label="Time" unit="s" value={recipe.time} step={1} places={1} onChange={field('time')}>
          <ShotTimer onStop={field('time')} />
        </Stepper>
      </section>
      <div class="ratio-bar" aria-live="polite">
        <span>Ratio</span>
        <strong>{r || '–'}</strong>
      </div>

      <section class="panel">
        <div class="panel-label">
          <span>Tasting</span>
        </div>
        <Stars value={rating} onChange={setRating} />
        <textarea
          rows={3}
          aria-label="Tasting notes"
          placeholder="Sour, bitter, syrupy, chocolate… what to change next time"
          value={notes}
          onInput={(e) => setNotes((e.currentTarget as HTMLTextAreaElement).value)}
        />
      </section>

      <div class="when">
        {editTime || existing ? (
          <input
            type="datetime-local"
            aria-label="Shot time"
            value={toLocalInput(at ?? Date.now())}
            onInput={(e) => {
              const t = new Date((e.currentTarget as HTMLInputElement).value).getTime();
              if (Number.isFinite(t)) setAt(t);
            }}
          />
        ) : (
          <button type="button" class="link" onClick={() => setEditTime(true)}>
            Pulled now · change time
          </button>
        )}
      </div>

      <div class="actions sticky">
        {existing && (
          <>
            <button type="button" class="btn danger" onClick={remove}>
              Delete
            </button>
            <a class="btn" href={`#/again/${existing.id}`}>
              Brew again
            </a>
          </>
        )}
        <button type="submit" class="btn primary" disabled={!coffeeId}>
          {existing ? 'Save' : 'Log shot'}
        </button>
      </div>
    </form>
  );
}
