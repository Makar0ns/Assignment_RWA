import '@testing-library/jest-dom/jest-globals';
import React from 'react';
import { afterEach } from '@jest/globals';
import { cleanup } from '@testing-library/react';

afterEach(() => cleanup());

jest.mock('next/image', () => ({
  __esModule: true,
  // Deliberately use a native image to test attributes without Next's loader.
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) => <img alt={alt} {...props} />,
}));
jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ children, ...props }: React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a {...props}>{children}</a>
  ),
}));
jest.mock('next/font/google', () => ({
  Geist: () => ({ className: 'font-sans', variable: '--font-geist-sans' }),
  Geist_Mono: () => ({ className: 'font-mono', variable: '--font-geist-mono' }),
}));
