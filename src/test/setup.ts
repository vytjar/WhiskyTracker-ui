import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { resetApiMocks } from './api';

afterEach(() => {
  cleanup();
  resetApiMocks();
});
