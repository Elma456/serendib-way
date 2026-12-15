import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import API from '../src/api/axios';
import { AuthProvider } from '../src/context/AuthContext';
import { ToastProvider } from '../src/context/ToastContext';
import Places from '../src/pages/Places';
import ResetPassword from '../src/pages/ResetPassword';

const open = (page, path) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <ToastProvider>{page}</ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  );

describe('resetting a password', () => {
  test('sends the code from the link and the new password', async () => {
    const post = vi.spyOn(API, 'post').mockResolvedValue({ data: { message: 'Changed.' } });
    const { container } = open(<ResetPassword />, '/reset-password#token=abc123');
    const [password, confirm] = container.querySelectorAll('input');
    const submit = () => fireEvent.click(screen.getByRole('button', { name: 'Change password' }));

    fireEvent.change(password, { target: { value: 'new-password' } });
    fireEvent.change(confirm, { target: { value: 'different' } });
    submit();
    expect(screen.getByRole('alert').textContent).toContain('do not match');
    expect(post).not.toHaveBeenCalled();

    fireEvent.change(confirm, { target: { value: 'new-password' } });
    submit();
    expect(await screen.findByText('Changed.')).toBeTruthy();
    expect(post).toHaveBeenCalledWith('/auth/reset-password', { token: 'abc123', password: 'new-password' });
  });

  test('offers a new link when there is no code', () => {
    open(<ResetPassword />, '/reset-password');
    expect(screen.getByRole('link', { name: 'Ask for a new link' })).toBeTruthy();
  });
});

describe('the destinations list', () => {
  test('goes back to page 1 when a filter changes', async () => {
    const get = vi.spyOn(API, 'get').mockImplementation((url, options) => {
      if (url === '/places/filters') return Promise.resolve({ data: { categories: ['beach'], regions: [] } });
      const place = { _id: `p${options.params.page}`, name: `Page ${options.params.page} place`, category: 'beach', images: [] };
      return Promise.resolve({ data: { places: [place], pages: 3, total: 30 } });
    });
    const lastParams = () => get.mock.calls.filter(([url]) => url === '/places').at(-1)[1].params;
    open(<Places />, '/places');

    await screen.findByText('Page 1 place');
    fireEvent.click(screen.getByRole('button', { name: 'Next →' }));
    await screen.findByText('Page 2 place');

    fireEvent.change(screen.getByDisplayValue('Newest'), { target: { value: 'name' } });
    await screen.findByText('Page 1 place');
    await waitFor(() => expect(lastParams()).toMatchObject({ sort: 'name', page: 1 }));
    // never asked for page 2 of the new order
    expect(get.mock.calls.some(([, o]) => o?.params?.sort === 'name' && o.params.page === 2)).toBe(false);
  });
});
