/**
 * Prints a bcrypt hash for a user's passwordHash (users.json or MongoDB).
 * Usage: npm run hash-password -- "your-password"
 * Wrap the printed value in single quotes when pasting it into .env files.
 */

import bcrypt from 'bcrypt';

const password = process.argv[2];
if (!password) {
  console.error('Usage: npm run hash-password -- "<password>"');
  process.exit(1);
}

const rounds = Number(process.env.BCRYPT_ROUNDS) || 12;
console.log(await bcrypt.hash(password, rounds));
