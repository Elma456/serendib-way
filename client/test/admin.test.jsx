import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, test, vi } from 'vitest';
import API from '../src/api/axios';
import ManagePlaces from '../src/pages/admin/ManagePlaces';
import ManageUsers from '../src/pages/admin/ManageUsers';

// the real map needs a browser that can measure things
vi.mock('../src/components/LocationPicker', () => ({ default: () => null }));

describe('the add place form', () => {
  const openForm = async () => {
    vi.spyOn(API, 'get').mockResolvedValue({ data: { places: [] } });
    const view = render(
      <MemoryRouter>
        <ManagePlaces />
      </MemoryRouter>
    );
    await screen.findByText(/No places yet/);
    fireEvent.click(screen.getByRole('button', { name: '+ Add place' }));
    return view;
  };
  const isOpen = () => Boolean(screen.queryByRole('heading', { name: 'Add a new place' }));

  test('stays open when you click beside it', async () => {
    const { container } = await openForm();
    fireEvent.mouseDown(container.querySelector('.modal'));
    fireEvent.click(container.querySelector('.modal'));
    expect(isOpen()).toBe(true);
  });

  test('closes at once when nothing was typed', async () => {
    const confirm = vi.spyOn(window, 'confirm');
    await openForm();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(isOpen()).toBe(false);
    expect(confirm).not.toHaveBeenCalled();
  });

  test.each([
    ['Cancel', () => fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))],
    ['Escape', () => fireEvent.keyDown(window, { key: 'Escape' })],
  ])('asks before %s throws away typed work', async (_, close) => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
    await openForm();
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Jaffna Fort' } });

    close();
    expect(isOpen()).toBe(true);

    confirm.mockReturnValue(true);
    close();
    expect(isOpen()).toBe(false);
  });
});

describe('managing users', () => {
  test('deactivates and activates an account', async () => {
    const user = { _id: 'u1', name: 'Nimal', email: 'n@example.com', createdAt: '2026-01-01', isActive: true };
    const stats = { activeUsers: 1, deactivatedUsers: 0, deletedUsers: 0 };
    vi.spyOn(API, 'get').mockResolvedValue({ data: { users: [user], stats } });
    const patch = vi.spyOn(API, 'patch').mockResolvedValue({ data: { stats } });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    render(<ManageUsers />);

    fireEvent.click(await screen.findByRole('button', { name: 'Deactivate' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Activate' })).toBeTruthy());
    expect(patch).toHaveBeenLastCalledWith('/admin/users/u1', { isActive: false });

    fireEvent.click(screen.getByRole('button', { name: 'Activate' }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Deactivate' })).toBeTruthy());
    expect(patch).toHaveBeenLastCalledWith('/admin/users/u1', { isActive: true });
  });
});
