// jest-dom.d.ts
import '@types/jest';
import '@testing-library/jest-dom';

declare global {
  namespace jest {
    // Extend Jest's Matchers interface with Testing Library matchers
    // This allows TypeScript to recognize the custom matchers from @testing-library/jest-dom
    interface Matchers<R, T = {}> {
      toBeInTheDocument(): R;
      toHaveAttribute(attr: string, value?: unknown): R;
      toHaveClass(...classNames: string[]): R;
      toBeRequired(): R;
      toHaveValue(value?: string | string[] | number | null): R;
    }
  }
}

export {};