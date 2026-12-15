import { after, before, beforeEach, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { PASSWORD, signUp, startApi, until } from './helpers.js';

const NEW_PASSWORD = 'a-brand-new-password';

let api;
before(async () => {
  api = await startApi();
});
after(() => api?.stop());
beforeEach(() => {
  api.sentMail.length = 0;
});

const forgot = (email) => api.call('POST', '/api/auth/forgot-password', { body: { email } });
const reset = (token, password = NEW_PASSWORD) =>
  api.call('POST', '/api/auth/reset-password', { body: { token, password } });
const login = (email, password) => api.call('POST', '/api/auth/login', { body: { email, password } });

const pause = () => new Promise((resolve) => setTimeout(resolve, 300));

// asks for a link and reads the code out of the email
const requestToken = async (email) => {
  const before = api.sentMail.length;
  await forgot(email);
  await until(() => api.sentMail.length > before);
  return api.sentMail.at(-1).text.match(/reset-password#token=([a-f0-9]{64})/)[1];
};

describe('forgotten password', () => {
  test('answers the same whether or not the account exists', async () => {
    await signUp(api, 'real@example.com');
    const known = await forgot('real@example.com');
    await until(() => api.sentMail.length === 1);
    const unknown = await forgot('ghost@example.com');
    await pause();

    assert.equal(known.status, 200);
    assert.deepEqual(unknown, known);
    assert.equal(api.sentMail.length, 1);
    assert.equal(api.sentMail[0].to, 'real@example.com');
  });

  test('keeps only a fingerprint of the code', async () => {
    await signUp(api, 'hash@example.com');
    const token = await requestToken('hash@example.com');
    const user = await api.User.findOne({ email: 'hash@example.com' }).select('+resetTokenHash');
    assert.ok(user.resetTokenHash);
    assert.notEqual(user.resetTokenHash, token);
  });

  test('changes the password once and signs out older sessions', async () => {
    const { token: session } = await signUp(api, 'change@example.com');
    const token = await requestToken('change@example.com');
    await new Promise((resolve) => setTimeout(resolve, 1100)); // sessions are timed in seconds

    assert.equal((await reset(token)).status, 200);
    assert.equal((await login('change@example.com', PASSWORD)).status, 401);
    assert.equal((await login('change@example.com', NEW_PASSWORD)).status, 200);
    assert.equal((await api.call('GET', '/api/auth/me', { token: session })).status, 401);
    assert.equal((await reset(token, 'yet-another-password')).status, 400);
  });

  test('lets the owner in again after too many wrong guesses', async () => {
    await signUp(api, 'locked@example.com');
    for (let i = 0; i < 8; i += 1) await login('locked@example.com', 'wrong-password');
    assert.equal((await login('locked@example.com', PASSWORD)).status, 429);

    await reset(await requestToken('locked@example.com'));
    assert.equal((await login('locked@example.com', NEW_PASSWORD)).status, 200);
  });

  test('refuses an expired code, a replaced code, a wrong code and a short password', async () => {
    await signUp(api, 'old@example.com');
    const first = await requestToken('old@example.com');
    const second = await requestToken('old@example.com');
    assert.equal((await reset(first)).status, 400);
    assert.equal((await reset('0'.repeat(64))).status, 400);
    assert.equal((await reset('')).status, 400);
    assert.equal((await reset(second, '123')).status, 400);

    await api.User.updateOne({ email: 'old@example.com' }, { resetTokenExpires: new Date(Date.now() - 1000) });
    assert.equal((await reset(second)).status, 400);
  });

  test('is cancelled when the signed-in owner changes the password', async () => {
    const { token: session } = await signUp(api, 'cancel@example.com');
    const token = await requestToken('cancel@example.com');
    const changed = await api.call('PUT', '/api/users/profile/password', {
      token: session,
      body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD },
    });
    assert.equal(changed.status, 200);
    assert.equal((await reset(token, 'yet-another-password')).status, 400);
  });

  test('sends nothing to a deactivated account', async () => {
    await signUp(api, 'off@example.com');
    await api.User.updateOne({ email: 'off@example.com' }, { isActive: false });
    await forgot('off@example.com');
    await pause();
    assert.equal(api.sentMail.length, 0);
  });

  test('limits how many emails one address can be sent', async () => {
    for (let i = 0; i < 5; i += 1) assert.equal((await forgot('many@example.com')).status, 200);
    assert.equal((await forgot('many@example.com')).status, 429);
  });
});
