import jwt from 'jsonwebtoken';

export const MIN_PASSWORD = 6;
export const MAX_PASSWORD = 128;

export const signToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

/**
 * A trimmed string from user input, or '' for anything else. Never pass raw
 * request values to the database: an object such as {"$ne": null} is a query.
 */
export const text = (value) => (typeof value === 'string' ? value.trim() : '');
