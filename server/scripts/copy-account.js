// Copies the owner's account, companies and documents from the old shared database into this app's own database.
//
//   1. Create server/.env.copy (it is ignored by git) with two lines:
//        SOURCE_MONGODB_URI=<the database the old server used>
//        TARGET_MONGODB_URI=<the new database for this app>
//   2. Preview (changes nothing):   npm run copy-account -- --email boss@example.com
//   3. Copy for real:               npm run copy-account -- --email boss@example.com --apply
//   4. Delete server/.env.copy.
//
// The source is never changed or deleted. Connection strings are never printed.
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { copyAccount } from '../src/utils/copyAccount.js';

dotenv.config({ path: new URL('../.env.copy', import.meta.url) });

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? undefined : args[i + 1];
};
const email = flag('email');
const apply = args.includes('--apply');
const { SOURCE_MONGODB_URI, TARGET_MONGODB_URI } = process.env;

if (!email || !SOURCE_MONGODB_URI || !TARGET_MONGODB_URI) {
  console.error('Usage: npm run copy-account -- --email boss@example.com [--apply]');
  console.error('Needs SOURCE_MONGODB_URI and TARGET_MONGODB_URI in server/.env.copy (see the top of this file).');
  process.exit(1);
}
if (SOURCE_MONGODB_URI === TARGET_MONGODB_URI) {
  console.error('SOURCE_MONGODB_URI and TARGET_MONGODB_URI are the same. Use a different database name for the target.');
  process.exit(1);
}

const open = (uri) => mongoose.createConnection(uri, { serverSelectionTimeoutMS: 10000 }).asPromise();
let src;
let dst;
try {
  src = await open(SOURCE_MONGODB_URI);
  dst = await open(TARGET_MONGODB_URI);
  console.log(`Source database: ${src.name}`);
  console.log(`Target database: ${dst.name}`);
  const result = await copyAccount({ source: src.db, target: dst.db, email, apply });
  const p = result.plan;
  console.log(`Account: ${p.user}${p.alreadyInTarget ? ' (already in the target, it will be overwritten with the source copy)' : ''}`);
  console.log(`Companies (${p.companies.length}): ${p.companies.join(', ') || 'none'}`);
  console.log(`Documents: ${p.receipts} ${JSON.stringify(p.byType)}`);
  if (result.applied) console.log('Copied. Check in the target:', JSON.stringify(result.check));
  else console.log('Preview only. Nothing was changed. Add --apply to copy.');
} catch (err) {
  console.error('Failed:', err.message);
  process.exitCode = 1;
} finally {
  await src?.close();
  await dst?.close();
}
