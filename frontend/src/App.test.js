import { predictImage, getDiseases, getHealth, API_BASE } from './api/mediscan';

// Lightweight smoke tests that don't require rendering the full app
// (which depends on Supabase auth and browser storage).
test('API client exposes the expected functions', () => {
  expect(typeof predictImage).toBe('function');
  expect(typeof getDiseases).toBe('function');
  expect(typeof getHealth).toBe('function');
});

test('API base URL is defined', () => {
  expect(typeof API_BASE).toBe('string');
  expect(API_BASE.length).toBeGreaterThan(0);
});
