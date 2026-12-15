import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { PASSWORD, samplePlace, signInAdmin, signUp, startApi } from './helpers.js';

let api;
let admin;
before(async () => {
  api = await startApi();
  admin = await signInAdmin(api);
});
after(() => api?.stop());

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46]);
const photos = (count) => {
  const form = new FormData();
  for (let i = 0; i < count; i += 1) {
    form.append('images', new Blob([JPEG], { type: 'image/jpeg' }), `${i}.jpg`);
  }
  return form;
};

describe('permissions', () => {
  test('admin pages refuse guests and travellers', async () => {
    const { token } = await signUp(api, 'plain@example.com');
    for (const url of ['/api/admin/users', '/api/admin/places']) {
      assert.equal((await api.call('GET', url)).status, 401);
      assert.equal((await api.call('GET', url, { token })).status, 403);
      assert.equal((await api.call('GET', url, { token: admin })).status, 200);
    }
  });
});

describe('deactivating a traveller', () => {
  const setActive = (id, isActive, token = admin) =>
    api.call('PATCH', `/api/admin/users/${id}`, { token, body: { isActive } });
  const login = (email) => api.call('POST', '/api/auth/login', { body: { email, password: PASSWORD } });

  test('blocks the account until it is activated again', async () => {
    const { token, user } = await signUp(api, 'pause@example.com');

    const off = await setActive(user.id, false);
    assert.equal(off.status, 200);
    assert.equal(off.body.user.isActive, false);
    assert.equal(off.body.stats.deactivatedUsers, 1);
    assert.equal((await api.call('GET', '/api/auth/me', { token })).status, 401);
    assert.equal((await login('pause@example.com')).status, 403);

    const on = await setActive(user.id, true);
    assert.equal(on.body.stats.deactivatedUsers, 0);
    assert.equal((await login('pause@example.com')).status, 200);
  });

  test('is for admins only, and not for admin accounts', async () => {
    const { token, user } = await signUp(api, 'other@example.com');
    assert.equal((await setActive(user.id, false, token)).status, 403);

    const owner = await api.User.findOne({ role: 'admin' });
    assert.equal((await setActive(owner.id, false)).status, 403);
    assert.equal((await setActive(user.id, 'false')).status, 400);
    assert.equal((await setActive('not-an-id', false)).status, 400);
  });

  test('a deleted account cannot be brought back this way', async () => {
    const { user } = await signUp(api, 'gone@example.com');
    assert.equal((await api.call('DELETE', `/api/admin/users/${user.id}`, { token: admin })).status, 200);
    assert.equal((await setActive(user.id, true)).status, 404);
  });
});

describe('place photos', () => {
  test('a place never ends up with more than six', async () => {
    const place = await api.Place.create({
      ...samplePlace(),
      images: ['/images/1.jpg', '/images/2.jpg', '/images/3.jpg', '/images/4.jpg'],
    });
    const url = `/api/admin/places/${place.id}`;

    const tooMany = await api.call('PUT', url, { token: admin, form: photos(3) });
    assert.equal(tooMany.status, 400);
    assert.equal((await api.Place.findById(place.id)).images.length, 4);

    const fits = await api.call('PUT', url, { token: admin, form: photos(2) });
    assert.equal(fits.status, 200);
    assert.equal(fits.body.place.images.length, 6);

    // removing one makes room for one
    const swap = photos(1);
    swap.append('removeImages', JSON.stringify(['/images/1.jpg']));
    const swapped = await api.call('PUT', url, { token: admin, form: swap });
    assert.equal(swapped.status, 200);
    assert.equal(swapped.body.place.images.length, 6);
  });

  test('a place that already has too many can still be edited', async () => {
    const images = Array.from({ length: 8 }, (_, i) => `/images/${i}.jpg`);
    const place = await api.Place.create({ ...samplePlace('Old place'), images });
    const res = await api.call('PUT', `/api/admin/places/${place.id}`, {
      token: admin,
      body: { name: 'Renamed place' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.place.images.length, 8);
  });
});
