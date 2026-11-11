import { dev } from 'astro';

console.log('Starting Astro dev server programmatically...');
try {
  const server = await dev({ root: '.' });
  console.log('Astro dev server is running at http://localhost:4321');
} catch (err) {
  console.error('Failed to start Astro server:', err);
  process.exit(1);
}
