/** @jest-environment node */
import { expect, test } from '@jest/globals';
import { unstable_doesMiddlewareMatch as doesProxyMatch } from 'next/experimental/testing/server';
import { clerkMiddleware } from '@clerk/nextjs/server';
import proxy, { config } from '@/proxy';

jest.mock('@clerk/nextjs/server', () => ({ clerkMiddleware: jest.fn(() => 'clerk-proxy') }));

test('registers Clerk middleware', () => {
  expect(proxy).toBe('clerk-proxy');
  // clearMocks resets import-time call history; re-import to assert registration.
  jest.isolateModules(() => {
    jest.requireActual('@/proxy');
    expect(clerkMiddleware).toHaveBeenCalledWith();
  });
});

test.each(['/', '/addProduct', '/productsList', '/updateProduct', '/dashboard', '/api/addProduct', '/__clerk/session'])
('matches application path %s', (url) => {
  expect(doesProxyMatch({ config, url })).toBe(true);
});

test.each(['/_next/static/chunk.js', '/favicon.ico', '/tux.png', '/styles.css', '/font.woff2'])
('excludes static/internal path %s', (url) => {
  expect(doesProxyMatch({ config, url })).toBe(false);
});
