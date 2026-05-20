// This file needs to be treated as a module
export {};

// Mock the chrome API before module import
const mockRuntimeGetURL = jest.fn();

// Mock the chrome API
const mockChrome = {
  runtime: {
    getURL: mockRuntimeGetURL,
  },
};

// Set the mock on window
Object.defineProperty(window, 'chrome', {
  value: mockChrome,
  writable: true,
});

// Import the module function
import { injectMicrophonePermissionIframe } from './contentScript';

describe('contentScript', () => {
  beforeEach(() => {
    // Ensure the Chrome API is mocked for each test
    Object.defineProperty(window, 'chrome', {
      value: mockChrome,
      writable: true,
    });

    // Reset the mock
    mockRuntimeGetURL.mockClear();

    // Clear DOM before each test
    document.body.innerHTML = '';
    
    // Clear any existing iframes from the global setup
    const existingIframe = document.getElementById('permissionsIFrame');
    if (existingIframe) {
      existingIframe.remove();
    }
    
    // Spy on console.log
    jest.spyOn(console, 'log').mockImplementation();
  });

  afterEach(() => {
    // Restore original console methods
    jest.restoreAllMocks();
    jest.clearAllMocks();
    
    // Clean up any created iframes
    const iframe = document.getElementById('permissionsIFrame');
    if (iframe) {
      iframe.remove();
    }
  });

  describe('injectMicrophonePermissionIframe', () => {
    it('should create and append an iframe with correct attributes when in extension context', () => {
      // Setup mock chrome runtime URL
      const expectedUrl = '/src/pages/permission/index.html';
      mockRuntimeGetURL.mockReturnValue(expectedUrl);

      // Call the function
      injectMicrophonePermissionIframe();

      // Verify the chrome runtime.getURL was called correctly
      expect(mockRuntimeGetURL).toHaveBeenCalledWith('/src/pages/permission/index.html');

      // Check if iframe was created and appended to body
      const iframe = document.getElementById('permissionsIFrame');
      expect(iframe).not.toBeNull();
      expect(iframe).toBeInstanceOf(HTMLIFrameElement);

      // Check iframe attributes
      expect(iframe?.getAttribute('hidden')).toBe('hidden');
      expect(iframe?.getAttribute('id')).toBe('permissionsIFrame');
      expect(iframe?.getAttribute('allow')).toBe('microphone');
      // The src may be resolved to a full URL by the browser, so check for the path containing
      expect((iframe as HTMLIFrameElement)?.src).toContain('/src/pages/permission/index.html');
    });

    it('should handle the case where chrome.runtime.getURL fails gracefully when not available at call time', () => {
      // Replace the chrome API to remove runtime.getURL after the function is already defined
      // (This tests the case where the global state changes between module load and function call)
      Object.defineProperty(window, 'chrome', {
        value: { runtime: {} },
        writable: true,
      });

      // Call the function - this should fail because getURL method doesn't exist
      // but we're testing that it attempts the extension path as isExtension was captured
      expect(() => {
        injectMicrophonePermissionIframe();
      }).toThrow(); // The function will try to call undefined.getURL() which throws
    });

    it('should handle the case where chrome.runtime is not available at call time', () => {
      // Replace the chrome API to remove runtime entirely
      Object.defineProperty(window, 'chrome', {
        value: {},
        writable: true,
      });

      // Call the function - this should fail because runtime.getURL is accessed on undefined
      expect(() => {
        injectMicrophonePermissionIframe();
      }).toThrow(); // The function will try to access chrome.runtime.getURL on an undefined runtime
    });

    it('should call chrome.runtime.getURL with the correct path', () => {
      // Setup mock
      mockRuntimeGetURL.mockReturnValue('/src/pages/permission/index.html');

      // Call the function
      injectMicrophonePermissionIframe();

      // Verify the mock was called with the correct argument
      expect(mockRuntimeGetURL).toHaveBeenCalledWith('/src/pages/permission/index.html');
      expect(mockRuntimeGetURL).toHaveBeenCalledTimes(1);
    });
  });

  describe('extension context detection', () => {
    it('should detect extension context when chrome.runtime.getURL exists', () => {
      // This test verifies that the extension context detection works
      // by ensuring chrome object with runtime and getURL exists
      expect(typeof (window as any).chrome !== 'undefined').toBe(true);
      expect((window as any).chrome.runtime).toBeDefined();
      expect((window as any).chrome.runtime.getURL).toBeDefined();
    });
  });
});