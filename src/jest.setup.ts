// jest.setup.ts
import '@testing-library/jest-dom';

// Mock navigator mediaDevices for tests
Object.defineProperty(navigator, 'mediaDevices', {
  value: {
    getUserMedia: jest.fn(),
  },
  writable: true,
});