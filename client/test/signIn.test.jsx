import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import API from '../src/api/axios';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import useAddToTrip from '../src/hooks/useAddToTrip';
import useWishlistToggle from '../src/hooks/useWishlistToggle';
import Login from '../src/pages/Login';
import { returnPath } from '../src/utils/returnPath';

// a stand-in for any page with the Save and Add to trip buttons
function Destination() {
  const { pathname, search } = useLocation();
  const toggleSave = useWishlistToggle();
  const [addToTrip] = useAddToTrip();
  const place = { _id: '1', name: 'Ella', isSaved: false };
  return (
    <>
      <p>
        At {pathname}
        {search}
      </p>
      <button onClick={() => toggleSave(place)}>Save</button>
      <button onClick={() => addToTrip(place)}>Add to trip</button>
    </>
  );
}

const open = (path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/places" element={<Destination />} />
            <Route path="/login" element={<Login />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  );

const signIn = () => {
  fireEvent.change(screen.getByPlaceholderText('you@example.com'), { target: { value: 'a@b.com' } });
  fireEvent.change(screen.getByPlaceholderText('Your password'), { target: { value: 'secret123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
};

describe('a guest who has to sign in', () => {
  test.each(['Save', 'Add to trip'])('comes back to the same page after "%s"', async (button) => {
    vi.spyOn(API, 'post').mockResolvedValue({ data: { token: 't', user: { role: 'user' } } });
    open('/places?category=beach');

    fireEvent.click(screen.getByRole('button', { name: button }));
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeTruthy();
    signIn();

    expect(await screen.findByText('At /places?category=beach')).toBeTruthy();
  });
});

describe('returnPath', () => {
  test('keeps the query and hash, and falls back to home', () => {
    expect(returnPath({ from: { pathname: '/places', search: '?a=1', hash: '#b' } })).toBe('/places?a=1#b');
    expect(returnPath(null)).toBe('/');
  });
});
