import { useState } from 'preact/hooks';
import { fmtDate } from './brew';
import { useStore } from './store';
import { ShotRow } from './ui';

const PAGE = 60;

export function ShotHistory() {
  const { shots, coffees } = useStore();
  const [limit, setLimit] = useState(PAGE);

  if (!shots.length) {
    return (
      <section class="empty">
        <div class="empty-mark" aria-hidden="true" />
        <h2>No shots yet</h2>
        <p>Pull one and log it. It'll show up here and on its coffee's page.</p>
        <a class="btn primary" href="#/">
          Log a shot
        </a>
      </section>
    );
  }

  const byId = new Map(coffees.map((c) => [c.id, c]));
  const groups: { day: string; items: typeof shots }[] = [];
  for (const s of shots.slice(0, limit)) {
    const day = fmtDate(s.at);
    const g = groups[groups.length - 1];
    if (g && g.day === day) g.items.push(s);
    else groups.push({ day, items: [s] });
  }

  return (
    <div class="history">
      {groups.map((g) => (
        <section key={g.day}>
          <h3 class="section-title">{g.day}</h3>
          <div class="list">
            {g.items.map((s) => (
              <ShotRow key={s.id} shot={s} coffee={byId.get(s.coffeeId)} />
            ))}
          </div>
        </section>
      ))}
      {shots.length > limit && (
        <button type="button" class="btn block" onClick={() => setLimit(limit + PAGE)}>
          Show more
        </button>
      )}
    </div>
  );
}
