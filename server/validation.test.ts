import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import {
  detectImageMimeFromBytes,
  escapeCsvCell,
  hashPassword,
  isValidEmail,
  resolveSafeFilePath,
  verifyPassword,
} from './validation.ts';

test('detectImageMimeFromBytes validates JPEG and PNG magic signatures', () => {
  const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const bogus = Buffer.from('not-an-image-at-all');

  assert.equal(detectImageMimeFromBytes(jpeg), 'image/jpeg');
  assert.equal(detectImageMimeFromBytes(png), 'image/png');
  assert.equal(detectImageMimeFromBytes(bogus), null);
});

test('resolveSafeFilePath rejects traversal attempts', () => {
  const base = path.resolve('/tmp/fv_test_uploads');
  assert.equal(resolveSafeFilePath(base, 'sample_123.jpg'), path.join(base, 'sample_123.jpg'));
  assert.equal(resolveSafeFilePath(base, '../secret.txt'), null);
  assert.equal(resolveSafeFilePath(base, '../../etc/passwd'), null);
  assert.equal(resolveSafeFilePath(base, 'sub/nested.png'), null);
});

test('password hashing uses per-user salt and timing-safe verification', () => {
  const { hash, salt } = hashPassword('FreshProduce2026');
  assert.equal(verifyPassword('FreshProduce2026', hash, salt), true);
  assert.equal(verifyPassword('WrongPassword', hash, salt), false);
});

test('escapeCsvCell neutralizes spreadsheet formula prefixes', () => {
  assert.equal(escapeCsvCell('=SUM(A1:A2)'), `"'=SUM(A1:A2)"`);
  assert.equal(escapeCsvCell('  +cmd'), `"'  +cmd"`);
  assert.equal(escapeCsvCell('Apple "Fresh"'), `"Apple ""Fresh"""`);
  assert.equal(isValidEmail('inspector@freshvision.ai'), true);
  assert.equal(isValidEmail('not-an-email'), false);
});
