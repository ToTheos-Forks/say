import { jest } from '@jest/globals';

// Define types for our mocks
interface MockMediaStreamTrack {
  stop: jest.Mock;
}

// Define the mocks
const mockGetUserMedia = jest.fn() as jest.MockedFunction<(constraints: MediaStreamConstraints) => Promise<MediaStream>>;

// Set up the mediaDevices mock
Object.defineProperty(navigator, 'mediaDevices', {
  value: {
    getUserMedia: mockGetUserMedia,
  },
  writable: true,
});

// Describe block for the tests
describe('requestPermission', () => {
  let consoleLogSpy: jest.Mock;
  let consoleErrorSpy: jest.Mock;

  beforeEach(() => {
    // Set up spies for console methods
    consoleLogSpy = jest.fn();
    consoleErrorSpy = jest.fn();
    console.log = consoleLogSpy;
    console.error = consoleErrorSpy;
    
    // Clear any previous mock calls
    jest.clearAllMocks();
  });

  it('should resolve when microphone permission is granted', async () => {
    // Set up mock track and stream
    const mockTrack: MockMediaStreamTrack = { stop: jest.fn() };
    const mockStream = {
      active: true,
      id: 'mock-stream-id',
      onaddtrack: null,
      onremovetrack: null,
      addTrack: jest.fn(),
      removeTrack: jest.fn(),
      getAudioTracks: jest.fn(),
      getVideoTracks: jest.fn(),
      getTracks: jest.fn(() => [mockTrack]),
      clone: jest.fn(),
      stop: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(() => true),
      getTrackById: jest.fn(),
    } as unknown as MediaStream;

    // Mock successful media access
    mockGetUserMedia.mockResolvedValue(mockStream);

    // Import the function after setting up mocks
    const importedModule: { getUserPermission: () => Promise<void> } = await import('./requestPermission');
    const getUserPermission = importedModule.getUserPermission;

    // Execute the function
    const result = getUserPermission();
    await expect(result).resolves.toBeUndefined();

    // Verify interactions
    expect(mockGetUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(mockStream.getTracks).toHaveBeenCalled();
    expect(mockTrack.stop).toHaveBeenCalled();
    expect(consoleLogSpy).toHaveBeenCalledWith('Microphone access granted');
  });

  it('should reject when microphone permission is denied', async () => {
    // Set up mock rejection
    const error: Error = new Error('Permission denied');
    mockGetUserMedia.mockRejectedValue(error);

    // Import the function after setting up mocks
    const importedModule: { getUserPermission: () => Promise<void> } = await import('./requestPermission');
    const getUserPermission = importedModule.getUserPermission;

    // Execute the function
    const result = getUserPermission();
    await expect(result).rejects.toThrow('Permission denied');

    // Verify interactions
    expect(mockGetUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Error requesting microphone permission',
      expect.any(Error)
    );
  });

  it('should handle stream with no tracks', async () => {
    // Set up mock empty stream
    const emptyStream = {
      active: true,
      id: 'mock-stream-id',
      onaddtrack: null,
      onremovetrack: null,
      addTrack: jest.fn(),
      removeTrack: jest.fn(),
      getAudioTracks: jest.fn(),
      getVideoTracks: jest.fn(),
      getTracks: () => [],
      clone: jest.fn(),
      stop: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
      dispatchEvent: jest.fn(() => true),
      getTrackById: jest.fn(),
    } as unknown as MediaStream;
    mockGetUserMedia.mockResolvedValue(emptyStream);

    // Import the function after setting up mocks
    const importedModule: { getUserPermission: () => Promise<void> } = await import('./requestPermission');
    const getUserPermission = importedModule.getUserPermission;

    // Execute the function
    const result = getUserPermission();
    await expect(result).resolves.toBeUndefined();

    // Verify interactions
    expect(mockGetUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(consoleLogSpy).toHaveBeenCalledWith('Microphone access granted');
  });
});