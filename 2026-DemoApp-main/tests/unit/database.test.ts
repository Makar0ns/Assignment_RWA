/** @jest-environment node */
import { beforeEach, expect, test } from '@jest/globals';
import PocketBase from 'pocketbase';
import { authenticate, db } from '@/lib/database';

jest.mock('pocketbase', () => ({
  __esModule: true,
  default: jest.fn(() => ({ collection: jest.fn() })),
}));

const authWithPassword = jest.fn<Promise<unknown>, unknown[]>();
beforeEach(() => {
  process.env.POCKETBASE_SUPERUSER_EMAIL = 'unit@example.test';
  process.env.POCKETBASE_SUPERUSER_PASSWORD = 'temporary-unit-password';
  jest.mocked(db.collection).mockReturnValue({ authWithPassword } as never);
  authWithPassword.mockReset().mockResolvedValue({ token: 'test-token' });
});

test('database module constructs a PocketBase client', () => {
  expect(db).toBeDefined();
  // Constructor runs at import time, before clearMocks. Inspect the mocked
  // constructor's implementation via a fresh isolated module instead.
  jest.isolateModules(() => {
    process.env.POCKETBASE_URL = 'http://127.0.0.1:18090';
    jest.requireActual('@/lib/database');
    expect(PocketBase).toHaveBeenCalledWith('http://127.0.0.1:18090');
  });
});

test('authenticates against _superusers using server environment credentials', async () => {
  await authenticate();
  expect(db.collection).toHaveBeenCalledWith('_superusers');
  expect(authWithPassword).toHaveBeenCalledWith('unit@example.test', 'temporary-unit-password');
});

test('propagates authentication failure to the API handler', async () => {
  authWithPassword.mockRejectedValueOnce(new Error('invalid credentials'));
  await expect(authenticate()).rejects.toThrow('invalid credentials');
});
