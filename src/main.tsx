import { render } from 'preact';
import { App } from './app';
import { load } from './store';
import './styles.css';

render(<App />, document.getElementById('app')!);
load();

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('/sw.js');
}
