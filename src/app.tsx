import { useEffect } from 'preact/hooks';
import { useStore } from './store';
import { useRoute } from './router';
import { ShotForm } from './ShotForm';
import { CoffeeDetail, CoffeeEditor, CoffeeList } from './Coffees';
import { ShotHistory } from './Shots';
import { Settings } from './Settings';

const TABS = [
  { path: '/', label: 'Pull', icon: 'M5 8h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5zM16 9.5h1.5a2.5 2.5 0 0 1 0 5H15M4 21h14' },
  { path: '/shots', label: 'Shots', icon: 'M4 6h16M4 12h16M4 18h10' },
  { path: '/coffees', label: 'Coffees', icon: 'M12 3c4 0 7 4 7 9s-3 9-7 9-7-4-7-9 3-9 7-9zM12 3c-2 3-2 6 0 9s2 6 0 9' },
  { path: '/settings', label: 'Settings', icon: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4' },
] as const;

function useTheme() {
  const { settings } = useStore();
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
    const apply = () => {
      const bg = getComputedStyle(root).getPropertyValue('--bg').trim();
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg || '#16171a');
    };
    apply();
    const mq = matchMedia('(prefers-color-scheme: light)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [settings.theme]);
}

/** Maps the hash route to a view, the tab it belongs to, and a title. */
function resolve(path: string, coffees: { id: string; name: string }[]) {
  const [, a, b, c] = path.split('/');
  if (a === 'shot' && b) return { tab: '/shots', title: 'Edit shot', view: <ShotForm key={`e${b}`} editId={b} /> };
  if (a === 'again' && b) return { tab: '/', title: 'Pull a shot', view: <ShotForm key={`a${b}`} fromShotId={b} /> };
  if (a === 'pull' && b) return { tab: '/', title: 'Pull a shot', view: <ShotForm key={`p${b}`} coffeeId={b} /> };
  if (a === 'shots') return { tab: '/shots', title: 'Shots', view: <ShotHistory /> };
  if (a === 'coffees') {
    if (b === 'new') return { tab: '/coffees', title: 'New coffee', view: <CoffeeEditor key="new" thenPull={c === 'pull'} /> };
    if (b && c === 'edit') return { tab: '/coffees', title: 'Edit coffee', view: <CoffeeEditor key={b} id={b} /> };
    if (b) return { tab: '/coffees', title: coffees.find((x) => x.id === b) ? 'Coffee' : 'Coffees', view: <CoffeeDetail id={b} /> };
    return { tab: '/coffees', title: 'Coffees', view: <CoffeeList /> };
  }
  if (a === 'settings') return { tab: '/settings', title: 'Settings', view: <Settings /> };
  return { tab: '/', title: 'Pull a shot', view: <ShotForm key="new" /> };
}

export function App() {
  const { ready, coffees } = useStore();
  const path = useRoute();
  useTheme();
  const { tab, title, view } = resolve(path, coffees);

  return (
    <>
      <header class="top">
        <h1>{title}</h1>
        <span class="brand" aria-hidden="true">
          <i />
          coffee
        </span>
      </header>
      <main>{ready ? view : null}</main>
      <nav class="tabs" aria-label="Main">
        {TABS.map((t) => (
          <a href={`#${t.path}`} class={tab === t.path ? 'on' : ''} aria-current={tab === t.path ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={t.icon} />
            </svg>
            <span>{t.label}</span>
          </a>
        ))}
      </nav>
    </>
  );
}
