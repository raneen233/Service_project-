// Creates a test login token (JWT) until the team has a Users & Auth service.
// Every service checks tokens with the same JWT_SECRET, so this token works everywhere.
//
// Usage (from the enrollment-service folder):
//   node scripts/make-token.mjs student            -> token for a new random student
//   node scripts/make-token.mjs student <userId>   -> token for a specific student
//   node scripts/make-token.mjs instructor
import { createHmac, randomBytes } from 'crypto';
import { readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const [role = 'student', userId = randomBytes(12).toString('hex')] = process.argv.slice(2);
if (!['student', 'instructor'].includes(role)) {
  console.error('Role must be "student" or "instructor"');
  process.exit(1);
}

const envFile = join(dirname(fileURLToPath(import.meta.url)), '..', '.env');
const secret = readFileSync(envFile, 'utf8').match(/^JWT_SECRET=(.*)$/m)?.[1]?.trim();
if (!secret) {
  console.error(`JWT_SECRET not found in ${envFile}`);
  process.exit(1);
}

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const unsigned = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ userId, role, iat: now, exp: now + 24 * 3600 })}`;
const token = `${unsigned}.${createHmac('sha256', secret).update(unsigned).digest('base64url')}`;

console.error(`userId: ${userId}  role: ${role}  (valid 24 hours)`);
console.log(token);
