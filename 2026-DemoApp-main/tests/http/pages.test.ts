/** @jest-environment node */
import { expect, test } from '@jest/globals';

// Guide-style live HTTP tests. Opt in so npm test never requires a live service.
const baseUrl = process.env.TEST_BASE_URL;
const liveTest = baseUrl ? test : test.skip;

liveTest.each([
  ['/', 'Could not load home content', 'laptop.jpg'],
  ['/addProduct', null, 'Add Product Page'],
  ['/updateProduct', null, 'Update Products Page'],
  ['/productsList', null, 'Product List Page'],
  ['/profile', null, 'Profile'],
  ['/singleProduct', null, 'Welcome!'],
])('%s returns HTTP 200 and expected content', async (route, forbidden, expected) => {
  const response = await fetch(new URL(route!, baseUrl), { signal: AbortSignal.timeout(20000) });
  expect(response.status).toBe(200);
  const html = await response.text();
  expect(html).toContain(expected);
  if (forbidden) expect(html).not.toContain(forbidden);
}, 25000);
