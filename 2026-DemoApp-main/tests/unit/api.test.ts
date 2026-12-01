/** @jest-environment node */
import { beforeEach, describe, expect, test } from '@jest/globals';
import { NextRequest } from 'next/server';
import { POST } from '@/app/api/addProduct/route';
import { PUT } from '@/app/api/updateProduct/route';
import { DELETE } from '@/app/api/deleteProduct/route';
import { GET } from '@/app/api/getAllProducts/route';
import { db, authenticate } from '@/lib/database';

jest.mock('@/lib/database', () => ({
  authenticate: jest.fn(),
  db: { collection: jest.fn() },
}));

const product = { id: 'product00000001', name: 'Laptop', description: 'Portable', price: '899.99' };
const store = {
  create: jest.fn<Promise<unknown>, unknown[]>(),
  update: jest.fn<Promise<unknown>, unknown[]>(),
  delete: jest.fn<Promise<unknown>, unknown[]>(),
  getFullList: jest.fn<Promise<unknown>, unknown[]>(),
};
const authMock = jest.mocked(authenticate);

function request(path: string, values: Record<string, string>, method: string) {
  return new NextRequest(`http://localhost/api/${path}?${new URLSearchParams(values)}`, { method });
}

beforeEach(() => {
  jest.mocked(db.collection).mockReturnValue(store as never);
  authMock.mockResolvedValue(undefined);
  for (const mock of Object.values(store)) mock.mockReset();
  store.create.mockResolvedValue(product);
  store.update.mockResolvedValue(product);
  store.delete.mockResolvedValue(true);
  store.getFullList.mockResolvedValue([product]);
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

describe('POST /api/addProduct', () => {
  test('writes the submitted fields to products and returns 201', async () => {
    const response = await POST(request('addProduct', product, 'POST'));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(product);
    expect(authMock).toHaveBeenCalledTimes(1);
    expect(db.collection).toHaveBeenCalledWith('products');
    expect(store.create).toHaveBeenCalledWith({ name: 'Laptop', description: 'Portable', price: '899.99' });
  });

  test.each(['name', 'description', 'price'])('rejects missing %s', async (field) => {
    const values: Record<string, string> = { ...product };
    delete values[field];
    const response = await POST(request('addProduct', values, 'POST'));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Name, description and price are required' });
    expect(store.create).not.toHaveBeenCalled();
  });

  test.each(['name', 'description', 'price'])('rejects empty %s', async (field) => {
    const response = await POST(request('addProduct', { ...product, [field]: '' }, 'POST'));
    expect(response.status).toBe(400);
    expect(store.create).not.toHaveBeenCalled();
  });

  test('rejects whitespace-only price', async () => {
    expect((await POST(request('addProduct', { ...product, price: '   ' }, 'POST'))).status).toBe(400);
  });

  test.each(['A', 'x'.repeat(5000), '123456', '*?%_', 'Éire 💻 中文', 'A&B #1 + 50% / ? =', '<script>alert(1)</script>'])
  ('preserves text variant %# at the API boundary', async (value) => {
    const response = await POST(request('addProduct', { ...product, name: value, description: value }, 'POST'));
    expect(response.status).toBe(201);
    expect(store.create).toHaveBeenCalledWith({ name: value, description: value, price: '899.99' });
  });

  test.each(['authentication', 'database'])('returns 500 on %s failure', async (failure) => {
    if (failure === 'authentication') authMock.mockRejectedValueOnce(new Error('auth unavailable'));
    else store.create.mockRejectedValueOnce(new Error('write failed'));
    const response = await POST(request('addProduct', product, 'POST'));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Failed to create product' });
    if (failure === 'authentication') expect(store.create).not.toHaveBeenCalled();
  });

  test.failing.each([
    ['name', '   '], ['description', '   '], ['price', 'free'], ['price', '-10'],
  ])('KNOWN DEFECT: rejects invalid %s value %j', async (field, value) => {
    const response = await POST(request('addProduct', { ...product, [field]: value }, 'POST'));
    expect(response.status).toBe(400);
    expect(store.create).not.toHaveBeenCalled();
  });
});

describe('PUT /api/updateProduct', () => {
  test.each<Record<string, string>>([{}, { id: '' }])('requires an ID: %j', async (values) => {
    const response = await PUT(request('updateProduct', values, 'PUT'));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Product ID is required' });
    expect(authMock).not.toHaveBeenCalled();
  });

  test('trims text and updates the chosen record', async () => {
    const response = await PUT(request('updateProduct', { ...product, name: ' Laptop ', description: ' Portable ' }, 'PUT'));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(product);
    expect(store.update).toHaveBeenCalledWith(product.id, { name: 'Laptop', description: 'Portable', price: '899.99' });
  });

  test('passes absent optional fields through using existing behaviour', async () => {
    await PUT(request('updateProduct', { id: product.id }, 'PUT'));
    expect(store.update).toHaveBeenCalledWith(product.id, { name: undefined, description: undefined, price: null });
  });

  test.each(['authentication', 'database'])('returns 500 on %s failure', async (failure) => {
    if (failure === 'authentication') authMock.mockRejectedValueOnce(new Error('auth failed'));
    else store.update.mockRejectedValueOnce(new Error('record missing'));
    const response = await PUT(request('updateProduct', product, 'PUT'));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Could not update the product' });
  });
});

describe('DELETE /api/deleteProduct', () => {
  test.each<Record<string, string>>([{}, { id: '' }])('requires an ID: %j', async (values) => {
    const response = await DELETE(request('deleteProduct', values, 'DELETE'));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'Product ID is required' });
    expect(store.delete).not.toHaveBeenCalled();
  });
  test('deletes the chosen record and returns an empty 204', async () => {
    const response = await DELETE(request('deleteProduct', { id: product.id }, 'DELETE'));
    expect(store.delete).toHaveBeenCalledWith(product.id);
    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
  });
  test.each(['authentication', 'database'])('returns 500 on %s failure', async (failure) => {
    if (failure === 'authentication') authMock.mockRejectedValueOnce(new Error('auth failed'));
    else store.delete.mockRejectedValueOnce(new Error('delete failed'));
    const response = await DELETE(request('deleteProduct', { id: product.id }, 'DELETE'));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Could not delete the product' });
  });
});

describe('GET /api/getAllProducts', () => {
  test.each([{ expected: [product] }, { expected: [] }])('returns products including empty results: %j', async ({ expected }) => {
    store.getFullList.mockResolvedValueOnce(expected);
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(expected);
    expect(store.getFullList).toHaveBeenCalledWith({ sort: '-changed' });
  });
  test.each(['authentication', 'database'])('returns 500 on %s failure', async (failure) => {
    if (failure === 'authentication') authMock.mockRejectedValueOnce(new Error('auth failed'));
    else store.getFullList.mockRejectedValueOnce(new Error('read failed'));
    const response = await GET();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Failed to fetch products' });
  });
});
