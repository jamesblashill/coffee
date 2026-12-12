import { useState } from 'preact/hooks';
import type { Coffee, Roast } from './db';
import { uid } from './db';
import { coffeeStats, fmtDate, num } from './brew';
import { deleteCoffee, saveCoffee, useStore } from './store';
import { navigate } from './router';
import { Recipe, RoastPicker, RoastTag, ShotRow, StarIcon } from './ui';

function CoffeeCard({ coffee }: { coffee: Coffee }) {
  const { shots } = useStore();
  const st = coffeeStats(shots, coffee.id);
  return (
    <a class={coffee.archived ? 'coffee-card done' : 'coffee-card'} href={`#/coffees/${coffee.id}`}>
      <div class="coffee-card-head">
        <div>
          <h3>{coffee.name}</h3>
          {coffee.roaster && <p class="roaster">{coffee.roaster}</p>}
        </div>
        <RoastTag roast={coffee.roast} />
      </div>
      <dl class="plate">
        <div>
          <dt>Shots</dt>
          <dd>{st.count}</dd>
        </div>
        <div>
          <dt>Avg</dt>
          <dd>
            {st.avgRating ? (
              <>
                {st.avgRating.toFixed(1)} <StarIcon on />
              </>
            ) : (
              '–'
            )}
          </dd>
        </div>
        <div>
          <dt>Last</dt>
          <dd>{st.last ? fmtDate(st.last.at) : '–'}</dd>
        </div>
      </dl>
    </a>
  );
}

export function CoffeeList() {
  const { coffees } = useStore();
  const [showDone, setShowDone] = useState(false);
  const active = coffees.filter((c) => !c.archived);
  const done = coffees.filter((c) => c.archived);

  if (!coffees.length) {
    return (
      <section class="empty">
        <div class="empty-mark" aria-hidden="true" />
        <h2>No coffees yet</h2>
        <p>Add the beans you're pulling. Each one keeps its own shot history.</p>
        <a class="btn primary" href="#/coffees/new">
          Add coffee
        </a>
      </section>
    );
  }

  return (
    <div class="coffees">
      <a class="btn primary block" href="#/coffees/new">
        + Add coffee
      </a>
      {active.map((c) => (
        <CoffeeCard key={c.id} coffee={c} />
      ))}
      {done.length > 0 && (
        <>
          <button type="button" class="section-toggle" onClick={() => setShowDone(!showDone)} aria-expanded={showDone}>
            Finished ({done.length}) {showDone ? '▴' : '▾'}
          </button>
          {showDone && done.map((c) => <CoffeeCard key={c.id} coffee={c} />)}
        </>
      )}
    </div>
  );
}

export function CoffeeDetail({ id }: { id: string }) {
  const { coffees, shots } = useStore();
  const coffee = coffees.find((c) => c.id === id);
  if (!coffee) {
    return (
      <section class="empty">
        <p>That coffee no longer exists.</p>
        <a href="#/coffees">Back to coffees</a>
      </section>
    );
  }
  const mine = shots.filter((s) => s.coffeeId === id);
  const st = coffeeStats(shots, id);

  return (
    <div class="coffee-detail">
      <section class="panel hero">
        <div class="coffee-card-head">
          <div>
            <h2>{coffee.name}</h2>
            {coffee.roaster && <p class="roaster">{coffee.roaster}</p>}
          </div>
          <RoastTag roast={coffee.roast} />
        </div>
        {coffee.description && <p class="desc">{coffee.description}</p>}
        {coffee.archived && <p class="badge">Finished</p>}
        <dl class="plate">
          <div>
            <dt>Shots</dt>
            <dd>{st.count}</dd>
          </div>
          <div>
            <dt>Avg</dt>
            <dd>
              {st.avgRating ? (
                <>
                  {num(st.avgRating, 1)} <StarIcon on />
                </>
              ) : (
                '–'
              )}
            </dd>
          </div>
        </dl>
        {st.best && (
          <a class="best" href={`#/again/${st.best.id}`}>
            <span class="panel-label">
              <span>Best so far</span>
              <span class="link">Brew again ›</span>
            </span>
            <Recipe shot={st.best} />
          </a>
        )}
        <div class="row-actions">
          <a class="btn" href={`#/coffees/${id}/edit`}>
            Edit
          </a>
          <a class="btn primary" href={`#/pull/${id}`}>
            Pull a shot
          </a>
        </div>
      </section>

      <h3 class="section-title">Shot history</h3>
      {mine.length ? (
        <div class="list">
          {mine.map((s) => (
            <ShotRow key={s.id} shot={s} />
          ))}
        </div>
      ) : (
        <p class="hint">No shots with this coffee yet.</p>
      )}
    </div>
  );
}

export function CoffeeEditor({ id, thenPull }: { id?: string; thenPull?: boolean }) {
  const { coffees, shots } = useStore();
  const existing = id ? coffees.find((c) => c.id === id) : undefined;
  const [name, setName] = useState(existing?.name ?? '');
  const [roaster, setRoaster] = useState(existing?.roaster ?? '');
  const [roast, setRoast] = useState<Roast | undefined>(existing?.roast);
  const [description, setDescription] = useState(existing?.description ?? '');
  const [archived, setArchived] = useState(!!existing?.archived);

  if (id && !existing) {
    return (
      <section class="empty">
        <p>That coffee no longer exists.</p>
        <a href="#/coffees">Back to coffees</a>
      </section>
    );
  }

  // Suggest roasters already used, for quick entry.
  const roasters = [...new Set(coffees.map((c) => c.roaster).filter(Boolean))].sort();

  const submit = async (e: Event) => {
    e.preventDefault();
    if (!name.trim()) return;
    const c: Coffee = {
      id: existing?.id ?? uid(),
      name: name.trim(),
      roaster: roaster.trim(),
      roast,
      description: description.trim(),
      archived: archived || undefined,
      createdAt: existing?.createdAt ?? Date.now(),
    };
    await saveCoffee(c);
    navigate(thenPull ? `/pull/${c.id}` : `/coffees/${c.id}`);
  };

  const remove = async () => {
    if (!existing) return;
    const n = shots.filter((s) => s.coffeeId === existing.id).length;
    const msg = n ? `Delete ${existing.name} and its ${n} shot${n > 1 ? 's' : ''}? This can't be undone.` : `Delete ${existing.name}?`;
    if (!confirm(msg)) return;
    await deleteCoffee(existing.id);
    navigate('/coffees');
  };

  return (
    <form class="coffee-form" onSubmit={submit}>
      <div class="field">
        <label for="c-name">Name</label>
        <input
          id="c-name"
          required
          autoFocus={!existing}
          autoComplete="off"
          placeholder="e.g. Ethiopia Guji"
          value={name}
          onInput={(e) => setName((e.currentTarget as HTMLInputElement).value)}
        />
      </div>
      <div class="field">
        <label for="c-roaster">Roaster</label>
        <input
          id="c-roaster"
          list="roasters"
          autoComplete="off"
          placeholder="e.g. Heart"
          value={roaster}
          onInput={(e) => setRoaster((e.currentTarget as HTMLInputElement).value)}
        />
        <datalist id="roasters">
          {roasters.map((r) => (
            <option value={r} />
          ))}
        </datalist>
      </div>
      <div class="field">
        <label id="c-roast-l">Roast level</label>
        <RoastPicker value={roast} onChange={setRoast} />
      </div>
      <div class="field">
        <label for="c-desc">Description</label>
        <textarea
          id="c-desc"
          rows={4}
          placeholder="Origin, process, tasting notes on the bag…"
          value={description}
          onInput={(e) => setDescription((e.currentTarget as HTMLTextAreaElement).value)}
        />
      </div>
      {existing && (
        <label class="toggle">
          <input type="checkbox" checked={archived} onChange={(e) => setArchived((e.currentTarget as HTMLInputElement).checked)} />
          <span>
            <strong>Finished</strong>
            <small>Hide from the shot picker. History is kept.</small>
          </span>
        </label>
      )}
      <div class="actions sticky">
        {existing && (
          <button type="button" class="btn danger" onClick={remove}>
            Delete
          </button>
        )}
        <button type="submit" class="btn primary" disabled={!name.trim()}>
          {existing ? 'Save' : thenPull ? 'Save & pull a shot' : 'Add coffee'}
        </button>
      </div>
    </form>
  );
}
