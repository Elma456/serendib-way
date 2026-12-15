import { mkdtempSync, rmSync } from 'fs';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

// The tests run against a throwaway database and upload folder. They never read
// server/.env, so they cannot touch real data.
const uploads = mkdtempSync(path.join(os.tmpdir(), 'serendib-test-'));
process.env.UPLOAD_DIR = uploads;
process.env.JWT_SECRET = 'a-secret-used-only-by-the-tests';
process.env.CLIENT_URL = 'http://localhost:5173';
process.env.SMTP_HOST = '';

// the database program is downloaded once, outside the project folder
process.env.MONGOMS_DOWNLOAD_DIR ||= path.join(os.homedir(), '.cache', 'mongodb-binaries');

export const PASSWORD = 'test-password-1';

/** Starts the API on a free port. Returns { call, sentMail, User, Place, stop }. */
export const startApi = async () => {
  const database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());

  const { default: createApp } = await import('../app.js');
  const { default: User } = await import('../models/User.js');
  const { default: Place } = await import('../models/Place.js');
  const { mailer } = await import('../utils/mailer.js');
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));

  const sentMail = [];
  mailer.send = async (message) => {
    sentMail.push(message);
  };

  const server = createApp().listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  /** call('POST', '/api/trips', { token, body }) -> { status, body } */
  const call = async (method, url, { token, body, form } = {}) => {
    const headers = {};
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + url, {
      method,
      headers,
      body: form || (body ? JSON.stringify(body) : undefined),
    });
    return { status: res.status, body: await res.json().catch(() => null) };
  };

  const stop = async () => {
    server.closeAllConnections();
    server.close();
    await mongoose.disconnect();
    await database.stop();
    rmSync(uploads, { recursive: true, force: true });
  };

  return { call, sentMail, User, Place, stop };
};

/** Registers a traveller and returns { token, user }. */
export const signUp = async (api, email) => {
  const { status, body } = await api.call('POST', '/api/auth/register', {
    body: { name: 'Test Traveller', email, password: PASSWORD },
  });
  if (status !== 201) throw new Error(`Could not register ${email}: ${body?.message}`);
  return body;
};

/** Creates an admin directly in the database and signs in. */
export const signInAdmin = async (api) => {
  const email = 'test-owner@example.test';
  await api.User.create({ name: 'Admin', email, password: PASSWORD, role: 'admin' });
  const { body } = await api.call('POST', '/api/auth/login', { body: { email, password: PASSWORD } });
  return body.token;
};

export const samplePlace = (name = 'Galle Fort') => ({
  name,
  description: 'A fortified old town.',
  category: 'cultural',
  region: 'Southern Province',
  location: 'Galle',
  coordinates: { lat: 6.0269, lng: 80.2167 },
});

/** Waits for something the server does after it has already replied. */
export const until = async (check, ms = 3000) => {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error('Timed out');
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
};
