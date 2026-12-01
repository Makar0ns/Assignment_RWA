import { beforeEach, expect, test } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import ProductList from '@/app/productsList/page';
import SingleProduct from '@/app/singleProduct/page';
import Profile from '@/app/profile/page';
import Logout from '@/app/logout/page';
import Dashboard from '@/app/dashboard/page';
import { auth, currentUser } from '@clerk/nextjs/server';
import { useClerk } from '@clerk/nextjs';

jest.mock('@clerk/nextjs/server', () => ({ auth: jest.fn(), currentUser: jest.fn() }));
jest.mock('@clerk/nextjs', () => ({ useClerk: jest.fn() }));
const fetchMock = jest.fn<ReturnType<typeof fetch>, Parameters<typeof fetch>>();
const redirect = jest.fn(() => null);
const signOut = jest.fn();
beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
  jest.mocked(auth).mockResolvedValue({ userId: 'user_123', isAuthenticated: true, redirectToSignIn: redirect } as never);
  jest.mocked(currentUser).mockResolvedValue({ firstName: 'Alex' } as never);
  jest.mocked(useClerk).mockReturnValue({ signOut } as never);
});

test('product list renders returned records and prices', async () => {
  fetchMock.mockResolvedValueOnce({ json: async () => [
    { id: 'one', description: 'Portable laptop', price: '99' },
    { id: 'two', description: 'Gaming laptop', price: '199' },
  ] } as Response);
  render(await ProductList());
  expect(fetchMock).toHaveBeenCalledWith('http://localhost:3000/api/getAllProducts');
  expect(screen.getByRole('heading', { name: 'Product List Page' })).toBeVisible();
  expect(screen.getByText('ID: one')).toBeVisible();
  expect(screen.getByText('Description: Portable laptop')).toBeVisible();
  expect(screen.getByText('Price: €199')).toBeVisible();
});

test('product list handles an empty array', async () => {
  fetchMock.mockResolvedValueOnce({ json: async () => [] } as unknown as Response);
  render(await ProductList());
  expect(screen.getByRole('heading', { name: 'Product List Page' })).toBeVisible();
  expect(screen.queryByText(/^ID:/)).not.toBeInTheDocument();
});

test('product descriptions are rendered as text, not executable markup', async () => {
  const text = '<script>alert(1)</script>';
  fetchMock.mockResolvedValueOnce({ json: async () => [{ id: 'one', description: text, price: '1' }] } as Response);
  const { container } = render(await ProductList());
  expect(screen.getByText(`Description: ${text}`)).toBeVisible();
  expect(container.querySelector('script')).toBeNull();
});

test('network errors propagate to the Next.js error boundary', async () => {
  fetchMock.mockRejectedValueOnce(new Error('offline'));
  await expect(ProductList()).rejects.toThrow('offline');
});

test('invalid JSON propagates to the Next.js error boundary', async () => {
  fetchMock.mockResolvedValueOnce({ json: async () => { throw new Error('invalid JSON'); } } as unknown as Response);
  await expect(ProductList()).rejects.toThrow('invalid JSON');
});

test.failing('KNOWN DEFECT: product list checks HTTP status before accepting JSON', async () => {
  fetchMock.mockResolvedValueOnce({ ok: false, status: 500, json: async () => [] } as unknown as Response);
  await expect(ProductList()).rejects.toThrow();
});

test('single-product placeholder page exists', () => {
  render(<SingleProduct />);
  expect(screen.getByRole('heading', { name: 'Home' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Welcome!' })).toBeVisible();
  expect(screen.getByText('Welcome to the app.')).toBeVisible();
});

test('profile page contains its headings and author image', () => {
  render(<Profile />);
  expect(screen.getByRole('heading', { name: 'Profile' })).toBeVisible();
  expect(screen.getByText('We should probably login.')).toBeVisible();
  expect(screen.getByRole('img', { name: 'Picture of the author' })).toHaveAttribute('src', '/tux.png');
});

test('logout calls Clerk signOut on mount', () => {
  render(<Logout />);
  expect(screen.getByText('Logging out...')).toBeVisible();
  expect(signOut).toHaveBeenCalledTimes(1);
});

test('dashboard welcomes a signed-in user', async () => {
  render(await Dashboard());
  expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  expect(screen.getByText('Logged in as: user_123')).toBeVisible();
  expect(screen.getByText('Welcome, Alex!')).toBeVisible();
  expect(redirect).not.toHaveBeenCalled();
});

test('dashboard falls back to Guest when the first name is missing', async () => {
  jest.mocked(currentUser).mockResolvedValueOnce({ firstName: null } as never);
  render(await Dashboard());
  expect(screen.getByText('Welcome, Guest!')).toBeVisible();
});

test('dashboard omits a welcome when no user object is available', async () => {
  jest.mocked(currentUser).mockResolvedValueOnce(null);
  render(await Dashboard());
  expect(screen.queryByText(/Welcome,/)).not.toBeInTheDocument();
});

test('dashboard redirects an unauthenticated visitor', async () => {
  jest.mocked(auth).mockResolvedValueOnce({ userId: null, isAuthenticated: false, redirectToSignIn: redirect } as never);
  expect(await Dashboard()).toBeNull();
  expect(redirect).toHaveBeenCalledTimes(1);
});

test('dashboard propagates authentication service failures', async () => {
  jest.mocked(auth).mockRejectedValueOnce(new Error('Clerk unavailable'));
  await expect(Dashboard()).rejects.toThrow('Clerk unavailable');
});
