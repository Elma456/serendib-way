import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { PASSWORD, signUp, startApi } from './helpers.js';

let api;
before(async () => {
  api = await startApi();
});
after(() => api?.stop());

const login = (email, password = PASSWORD) =>
  api.call('POST', '/api/auth/login', { body: { email, password } });

describe('creating an account', () => {
  test('always makes a traveller, never an admin', async () => {
    const { status, body } = await api.call('POST', '/api/auth/register', {
      body: { name: 'Sneaky', email: 'sneaky@example.com', password: PASSWORD, role: 'admin' },
    });
    assert.equal(status, 201);
    assert.equal(body.user.role, 'user');
    assert.equal(body.user.password, undefined);
  });

  test('refuses a short password and a repeated address', async () => {
    const short = await api.call('POST', '/api/auth/register', {
      body: { name: 'A', email: 'short@example.com', password: '123' },
    });
    assert.equal(short.status, 400);

    await signUp(api, 'twice@example.com');
    const again = await api.call('POST', '/api/auth/register', {
      body: { name: 'B', email: 'TWICE@example.com', password: PASSWORD },
    });
    assert.equal(again.status, 400);
  });
});

describe('signing in', () => {
  test('works with the right password only', async () => {
    await signUp(api, 'sign@example.com');
    assert.equal((await login('sign@example.com')).status, 200);
    assert.equal((await login('sign@example.com', 'wrong-password')).status, 401);
    assert.equal((await login('nobody@example.com')).status, 401);
  });

  test('does not accept a query in place of a value', async () => {
    const { status } = await api.call('POST', '/api/auth/login', {
      body: { email: { $ne: null }, password: PASSWORD },
    });
    assert.equal(status, 400);
  });

  test('is needed to see who you are', async () => {
    assert.equal((await api.call('GET', '/api/auth/me')).status, 401);
    assert.equal((await api.call('GET', '/api/auth/me', { token: 'made-up' })).status, 401);

    const { token } = await signUp(api, 'me@example.com');
    const me = await api.call('GET', '/api/auth/me', { token });
    assert.equal(me.status, 200);
    assert.equal(me.body.user.email, 'me@example.com');
    assert.equal(me.body.user.resetTokenHash, undefined);
  });

  test('is blocked after eight wrong passwords', async () => {
    await signUp(api, 'guess@example.com');
    for (let i = 0; i < 8; i += 1) await login('guess@example.com', 'wrong-password');
    assert.equal((await login('guess@example.com')).status, 429);
  });
});
