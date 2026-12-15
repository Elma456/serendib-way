import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { samplePlace, signUp, startApi } from './helpers.js';

let api;
let owner;
let stranger;
let place;
before(async () => {
  api = await startApi();
  owner = (await signUp(api, 'owner@example.com')).token;
  stranger = (await signUp(api, 'stranger@example.com')).token;
  place = await api.Place.create(samplePlace());
});
after(() => api?.stop());

const create = (body, token = owner) => api.call('POST', '/api/trips', { token, body });

describe('trips', () => {
  test('need a signed-in traveller', async () => {
    assert.equal((await api.call('GET', '/api/trips')).status, 401);
  });

  test('can only be seen and changed by their owner', async () => {
    const { body } = await create({ title: 'South coast', days: 3 });
    const url = `/api/trips/${body.trip._id}`;

    assert.equal((await api.call('GET', url, { token: stranger })).status, 404);
    assert.equal((await api.call('PUT', url, { token: stranger, body: { title: 'Mine' } })).status, 404);
    assert.equal((await api.call('DELETE', url, { token: stranger })).status, 404);
    assert.equal(
      (await api.call('POST', `${url}/stops`, { token: stranger, body: { placeId: place.id } })).status,
      404
    );
    assert.equal((await api.call('GET', '/api/trips', { token: stranger })).body.count, 0);

    const mine = await api.call('GET', url, { token: owner });
    assert.equal(mine.body.trip.title, 'South coast');
    assert.equal((await api.call('DELETE', url, { token: owner })).status, 200);
  });

  test('check their name, length and dates', async () => {
    assert.equal((await create({ title: '' })).status, 400);
    assert.equal((await create({ title: 'Long', days: 31 })).status, 400);
    assert.equal((await create({ title: 'Bad date', startDate: '2026-02-30' })).status, 400);
  });

  test('take each place once, and move stops when shortened', async () => {
    const { body } = await create({ title: 'Hills', days: 3 });
    const url = `/api/trips/${body.trip._id}`;
    const add = () =>
      api.call('POST', `${url}/stops`, { token: owner, body: { placeId: place.id, day: 3 } });

    assert.equal((await add()).status, 201);
    assert.equal((await add()).status, 409);

    const shorter = await api.call('PUT', url, { token: owner, body: { days: 2 } });
    assert.equal(shorter.body.trip.stops[0].day, 2);
  });
});
