import bcrypt from 'bcryptjs';
import { config } from './config.js';

export const retiredEmails = ['admin@blueprintai.dev', 'rufaro@blueprintai.dev'];

export async function initialAdmin() {
  const email = config.INITIAL_ADMIN_EMAIL;
  const password = config.INITIAL_ADMIN_PASSWORD;
  if (!email && !password) return null;
  if (!email || !password || retiredEmails.includes(email)) {
    throw new Error('Set both INITIAL_ADMIN_EMAIL and INITIAL_ADMIN_PASSWORD using a new administrator address.');
  }
  return {
    name: 'Blueprint Administrator',
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'ADMIN' as const,
    emailVerified: true,
  };
}
