// src/types/testing-library.d.ts
import '@testing-library/jest-dom';

declare global {
  namespace jest {
    interface Matchers<R, T = {}> {
      /**
       * @description
       * Assert whether an element is present in the document or not.
       */
      toBeInTheDocument(): R;
      /**
       * @description
       * Allows you to check if a given element has an attribute or not.
       */
      toHaveAttribute(attr: string, value?: unknown): R;
      /**
       * @description
       * Check whether the given element has certain classes within its `class` attribute.
       */
      toHaveClass(...classNames: string[]): R;
      /**
       * @description
       * This allows you to check whether the given form element has the specified value.
       */
      toHaveValue(value?: string | string[] | number | null): R;
      /**
       * @description
       * This allows you to check if a form element is currently required.
       */
      toBeRequired(): R;
    }
  }
}

export {};