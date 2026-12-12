import type { Coffee, Shot } from './db';
import { importData, updateSettings, useStore, type Theme } from './store';

const GRIND_STEPS = [1, 0.5, 0.25, 0.1];

function isStandalone() {
  return matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
}
function isIOS() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export function Settings() {
  const { settings, coffees, shots } = useStore();

  const exportJson = () => {
    const data = { app: 'coffee', version: 1, exportedAt: new Date().toISOString(), coffees, shots };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `coffee-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const importJson = async (e: Event) => {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const cs: Coffee[] = data.coffees;
      const ss: Shot[] = data.shots;
      if (data.app !== 'coffee' || !Array.isArray(cs) || !Array.isArray(ss)) throw new Error('Not a coffee backup');
      if (!confirm(`Replace everything on this device with ${cs.length} coffees and ${ss.length} shots from the backup?`)) return;
      await importData(cs, ss);
      alert('Backup restored.');
    } catch (err) {
      alert(`Couldn't read that file. ${(err as Error).message}`);
    }
  };

  return (
    <div class="settings">
      <section class="panel">
        <div class="panel-label">
          <span>Grinder</span>
        </div>
        <p class="hint">How far the grind − / + buttons move the setting.</p>
        <div class="seg" role="radiogroup" aria-label="Grind step">
          {GRIND_STEPS.map((s) => (
            <button
              type="button"
              role="radio"
              aria-checked={settings.grindStep === s}
              class={settings.grindStep === s ? 'on' : ''}
              onClick={() => updateSettings({ grindStep: s })}
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      <section class="panel">
        <div class="panel-label">
          <span>Appearance</span>
        </div>
        <div class="seg" role="radiogroup" aria-label="Theme">
          {(
            [
              ['system', 'Auto'],
              ['dark', 'Steel'],
              ['light', 'Kraft'],
            ] as [Theme, string][]
          ).map(([t, l]) => (
            <button
              type="button"
              role="radio"
              aria-checked={settings.theme === t}
              class={settings.theme === t ? 'on' : ''}
              onClick={() => updateSettings({ theme: t })}
            >
              {l}
            </button>
          ))}
        </div>
      </section>

      <section class="panel">
        <div class="panel-label">
          <span>Data</span>
        </div>
        <p class="hint">
          Everything stays in this browser on this device: {coffees.length} coffee{coffees.length === 1 ? '' : 's'}, {shots.length} shot
          {shots.length === 1 ? '' : 's'}. Export a backup now and then.
        </p>
        <div class="row-actions">
          <button type="button" class="btn" onClick={exportJson}>
            Export backup
          </button>
          <label class="btn">
            Import backup
            <input type="file" accept="application/json,.json" hidden onChange={importJson} />
          </label>
        </div>
      </section>

      {!isStandalone() && (
        <section class="panel">
          <div class="panel-label">
            <span>Install</span>
          </div>
          <p class="hint">
            {isIOS()
              ? 'In Safari, tap Share, then Add to Home Screen. It opens full screen and works offline.'
              : 'Use your browser menu and choose Install app or Add to Home screen. It opens full screen and works offline.'}
          </p>
        </section>
      )}
    </div>
  );
}
