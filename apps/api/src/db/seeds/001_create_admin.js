/**
 * Seed: Create admin user
 * 
 * Run: pnpm --filter api exec knex seed:run --specific=001_create_admin.js
 * 
 * Creates an admin user if it doesn't exist.
 */

const crypto = require('crypto');
const argon2 = require('argon2');
require('dotenv').config();

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

/**
 * @param { import("knex").Knex } knex
 * @returns { Promise<void> }
 */
exports.seed = async function(knex) {
  // check if admin credentials are provided
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Admin email and password must be provided');
  }

  // Normalize admin email
  const normalizedAdminEmail = ADMIN_EMAIL.trim().toLowerCase();

  // Check if admin already exists
  const existing = await knex('users')
    .where({ email: normalizedAdminEmail })
    .first();

  if (existing) {
    throw new Error(`Admin user already exists: ${normalizedAdminEmail}`);
  }

  // Create admin user
  const userId = crypto.randomUUID();
  const passwordHash = await argon2.hash(ADMIN_PASSWORD);
  const now = new Date();

  await knex('users').insert({
    user_id: userId,
    email: normalizedAdminEmail,
    password_hash: passwordHash,
    role: 'admin',
    email_verified: true, // Admin is pre-verified
    created_at: now,
    updated_at: now,
  });

  console.log(`Admin user created: ${normalizedAdminEmail}`);
};
