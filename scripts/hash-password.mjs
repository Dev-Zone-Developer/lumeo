#!/usr/bin/env node
import bcrypt from "bcryptjs";

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error('Usage: pnpm hash-password "your-password"   (minimum 8 characters)');
  process.exit(1);
}
const hash = await bcrypt.hash(password, 12);
console.log("Add this line to your .env file:\n");
console.log(`ADMIN_PASSWORD_HASH_B64=${Buffer.from(hash).toString("base64")}`);
