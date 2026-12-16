// Creates (or resets the password of) an owner account. There is no public sign-up, so this is how accounts are made.
//   npm run create-user -- --email boss@example.com --name "Boss Name"
// It asks for the password (typed text is hidden) and uses MONGODB_URI from server/.env.
import 'dotenv/config';
import readline from 'node:readline';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../src/models/User.js';
import { EMAIL_RE } from '../src/utils/businessInput.js';

const args = process.argv.slice(2);
const flag = (n) => {
  const i = args.indexOf(`--${n}`);
  return i === -1 ? undefined : args[i + 1];
};
const email = String(flag('email') || '').trim().toLowerCase();
const name = String(flag('name') || '').trim();
if (!EMAIL_RE.test(email) || !name) {
  console.error('Usage: npm run create-user -- --email boss@example.com --name "Boss Name"');
  process.exit(1);
}

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => (s.includes(question) ? rl.output.write(s) : rl.output.write(''));
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

const password = await askHidden('Password (8 characters or more): ');
if (password.length < 8) {
  console.error('Password must be at least 8 characters.');
  process.exit(1);
}
await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/receipt_app', { serverSelectionTimeoutMS: 10000 });
const hash = await bcrypt.hash(password, 12);
const existing = await User.findOne({ email });
if (existing) {
  await User.updateOne({ _id: existing._id }, { $set: { password: hash, name } });
  console.log('Account already existed: password and name updated.');
} else {
  await User.create({ name, email, password: hash });
  console.log('Account created. You can sign in now.');
}
await mongoose.disconnect();
