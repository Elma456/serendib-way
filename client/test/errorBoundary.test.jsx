import { fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import ErrorBoundary from '../src/components/ErrorBoundary';

function Broken() {
  throw new Error('boom');
}

function Site() {
  const { pathname } = useLocation();
  return (
    <>
      <Link to="/broken">go to broken</Link>
      <Link to="/">go home</Link>
      <ErrorBoundary resetKey={pathname}>
        <Routes>
          <Route path="/" element={<p>Home page</p>} />
          <Route path="/broken" element={<Broken />} />
        </Routes>
      </ErrorBoundary>
    </>
  );
}

describe('ErrorBoundary', () => {
  test('shows a message in place of a page that crashes, until you leave it', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <MemoryRouter>
        <Site />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByText('go to broken'));
    expect(screen.getByRole('alert').textContent).toContain('Something went wrong');
    expect(screen.getByText('go home')).toBeTruthy(); // the rest of the site is still there

    fireEvent.click(screen.getByText('go home'));
    expect(screen.getByText('Home page')).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('can show nothing at all', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { container } = render(
      <ErrorBoundary fallback={null}>
        <Broken />
      </ErrorBoundary>
    );
    expect(container.innerHTML).toBe('');
  });
});
