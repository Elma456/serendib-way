import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// jsdom has no media queries
window.matchMedia ||= () => ({ matches: false, addEventListener() {}, removeEventListener() {} });

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});
