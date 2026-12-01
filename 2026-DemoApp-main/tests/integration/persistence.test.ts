/** @jest-environment node */
import { afterAll, beforeAll, expect, test } from '@jest/globals';
import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import PocketBase from 'pocketbase';
import { NextRequest } from 'next/server';

// Real database integration: no mocked database, and no existing app .env data.
let server: ChildProcess | undefined;
let directory: string;
let inspector: PocketBase;
let POST: typeof import('@/app/api/addProduct/route').POST;
let GET: typeof import('@/app/api/getAllProducts/route').GET;
let PUT: typeof import('@/app/api/updateProduct/route').PUT;
let DELETE: typeof import('@/app/api/deleteProduct/route').DELETE;
const previous = { url: process.env.POCKETBASE_URL, email: process.env.POCKETBASE_SUPERUSER_EMAIL, password: process.env.POCKETBASE_SUPERUSER_PASSWORD };

async function unusedPort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const listener = createServer();
    listener.once('error', reject);
    listener.listen(0, '127.0.0.1', () => {
      const address = listener.address();
      if (!address || typeof address === 'string') return reject(new Error('No available port'));
      listener.close(() => resolve(address.port));
    });
  });
}

beforeAll(async () => {
  directory = mkdtempSync(path.join(tmpdir(), 'demoapp-tests-'));
  const executable = path.resolve('pocketbase.exe');
  const migrationArgs = [`--dir=${path.join(directory, 'data')}`, `--migrationsDir=${path.resolve('pb_migrations')}`];
  const email = 'integration@example.test';
  const password = `Test-${randomUUID()}`;
  execFileSync(executable, ['superuser', 'upsert', email, password, ...migrationArgs], { windowsHide: true, stdio: 'pipe', timeout: 20000 });
  const port = await unusedPort();
  const url = `http://127.0.0.1:${port}`;
  server = spawn(executable, ['serve', `--http=127.0.0.1:${port}`, ...migrationArgs], { windowsHide: true, stdio: 'ignore' });
  const deadline = Date.now() + 15000;
  let ready = false;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) throw new Error('Disposable PocketBase exited before becoming ready');
    try { ready = (await fetch(`${url}/api/health`)).ok; } catch { /* wait for startup */ }
    if (ready) break;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  if (!ready) throw new Error('Disposable PocketBase did not start');
  process.env.POCKETBASE_URL = url;
  process.env.POCKETBASE_SUPERUSER_EMAIL = email;
  process.env.POCKETBASE_SUPERUSER_PASSWORD = password;
  inspector = new PocketBase(url);
  await inspector.collection('_superusers').authWithPassword(email, password);
  ({ POST } = await import('@/app/api/addProduct/route'));
  ({ GET } = await import('@/app/api/getAllProducts/route'));
  ({ PUT } = await import('@/app/api/updateProduct/route'));
  ({ DELETE } = await import('@/app/api/deleteProduct/route'));
}, 40000);

afterAll(async () => {
  if (server && server.exitCode === null) {
    await new Promise<void>(resolve => {
      server!.once('exit', () => resolve());
      server!.kill();
    });
  }
  if (directory) rmSync(directory, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  for (const [key, value] of Object.entries({ POCKETBASE_URL: previous.url, POCKETBASE_SUPERUSER_EMAIL: previous.email, POCKETBASE_SUPERUSER_PASSWORD: previous.password })) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

function request(route: string, values: Record<string, string>, method: string) {
  return new NextRequest(`http://localhost/api/${route}?${new URLSearchParams(values)}`, { method });
}

test('create persists a record, list returns it, update persists and delete removes it', async () => {
  const values = { name: 'Integration laptop', description: 'Disposable test record', price: '899.99' };
  const created = await POST(request('addProduct', values, 'POST'));
  expect(created.status).toBe(201);
  const product = await created.json();
  expect(product.id).toBeTruthy();
  expect(await inspector.collection('products').getOne(product.id)).toMatchObject(values);

  const listed = await GET();
  expect(listed.status).toBe(200);
  expect(await listed.json()).toEqual(expect.arrayContaining([expect.objectContaining({ id: product.id })]));

  const updatedValues = { ...values, id: product.id, name: 'Updated laptop', price: '999.99' };
  const updated = await PUT(request('updateProduct', updatedValues, 'PUT'));
  expect(updated.status).toBe(200);
  expect(await inspector.collection('products').getOne(product.id)).toMatchObject({ name: 'Updated laptop', price: '999.99' });

  const deleted = await DELETE(request('deleteProduct', { id: product.id }, 'DELETE'));
  expect(deleted.status).toBe(204);
  await expect(inspector.collection('products').getOne(product.id)).rejects.toMatchObject({ status: 404 });
});

test.each(['A', 'x'.repeat(1000), '123456', '*?%_', 'Éire 💻 中文', 'A&B #1 + 50% / ? =', '<script>alert(1)</script>'])
('encoded text variant %# survives actual database storage', async (value) => {
  const response = await POST(request('addProduct', { name: value, description: value, price: '1' }, 'POST'));
  expect(response.status).toBe(201);
  const product = await response.json();
  try {
    const stored = await inspector.collection('products').getOne(product.id);
    expect(stored.name).toBe(value);
    expect(stored.description).toBe(value);
  } finally {
    await inspector.collection('products').delete(product.id);
  }
});

test('missing required data does not create any record', async () => {
  const before = await inspector.collection('products').getFullList();
  const response = await POST(request('addProduct', { description: 'Missing name', price: '1' }, 'POST'));
  expect(response.status).toBe(400);
  expect(await inspector.collection('products').getFullList()).toHaveLength(before.length);
});
