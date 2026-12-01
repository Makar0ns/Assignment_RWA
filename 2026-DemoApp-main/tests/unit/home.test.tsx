import { beforeEach, expect, test } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { createClient } from 'redis';
import Home from '@/app/page';

jest.mock('redis', () => ({ createClient: jest.fn() }));
const content = { title: 'Home', introduction: 'Intro', heading: 'Features', features: 'Fast laptops', navigation: 'Browse products' };
const client = {
  on: jest.fn(),
  connect: jest.fn<Promise<void>, []>(),
  json: { get: jest.fn<Promise<unknown>, [string]>() },
  destroy: jest.fn(),
  isOpen: true,
};
beforeEach(() => {
  process.env.REDIS_URL = 'redis://test.invalid:6379';
  client.isOpen = true;
  client.connect.mockReset().mockResolvedValue(undefined);
  client.json.get.mockReset().mockResolvedValue(content);
  jest.mocked(createClient).mockReset().mockReturnValue(client as never);
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});
});

test('renders server-fetched homepage content and all seven CDN images', async () => {
  render(await Home());
  expect(screen.getByRole('heading', { name: 'Home' })).toBeVisible();
  for (const text of ['Intro', 'Features', 'Fast laptops', 'Browse products']) expect(screen.getByText(text)).toBeVisible();
  expect(createClient).toHaveBeenCalledWith({ url: 'redis://test.invalid:6379' });
  expect(client.json.get).toHaveBeenCalledWith('homeContent');
  const images = screen.getAllByRole('img');
  expect(images).toHaveLength(7);
  images.forEach((image, index) => {
    expect(image).toHaveAttribute('src', `https://storage-b00175963.b-cdn.net/laptop${index ? `_${index}` : ''}.jpg`);
    expect(image).toHaveAttribute('width', '300');
    expect(image).toHaveAttribute('height', '200');
    expect(image).toHaveAttribute('alt');
  });
  expect(client.destroy).toHaveBeenCalledTimes(1);
});

test('logs Redis error events', async () => {
  await Home();
  const callback = client.on.mock.calls[0][1] as (error: Error) => void;
  const error = new Error('connection lost');
  callback(error);
  expect(console.error).toHaveBeenCalledWith('Redis connection error:', error);
});

test('shows a useful message when content is missing and closes the client', async () => {
  client.json.get.mockResolvedValueOnce(null);
  render(await Home());
  expect(screen.getByText('Could not load home content. Please try again.')).toBeVisible();
  expect(client.destroy).toHaveBeenCalledTimes(1);
});

test.each(['connect', 'read', 'construct'])('handles a Redis %s failure', async (failure) => {
  if (failure === 'connect') {
    client.isOpen = false;
    client.connect.mockRejectedValueOnce(new Error('connect failed'));
  } else if (failure === 'read') client.json.get.mockRejectedValueOnce(new Error('read failed'));
  else jest.mocked(createClient).mockImplementationOnce(() => { throw new Error('invalid URL'); });
  render(await Home());
  expect(screen.getByText('Could not load home content. Please try again.')).toBeVisible();
  if (failure === 'connect') expect(client.destroy).not.toHaveBeenCalled();
  if (failure === 'read') expect(client.destroy).toHaveBeenCalledTimes(1);
});

test('does not destroy an already closed client', async () => {
  client.isOpen = false;
  await Home();
  expect(client.destroy).not.toHaveBeenCalled();
});
