import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import AudioRecorder from './AudioRecorder';
import { LiveAudioVisualizer } from 'react-audio-visualize';

// Mock the react-audio-visualize component
jest.mock('react-audio-visualize', () => ({
  LiveAudioVisualizer: jest.fn(() => <div data-testid="visualizer" />),
}));

// Mock the MediaRecorder API
class MockMediaRecorder {
  static isTypeSupported = jest.fn(() => true);
  stream: MediaStream;
  state: 'inactive' | 'recording' | 'paused' = 'inactive';
  ondataavailable: ((event: BlobEvent) => void) | null = null;

  constructor(stream: MediaStream) {
    this.stream = stream;
  }

  start() {
    this.state = 'recording';
  }

  stop() {
    this.state = 'inactive';
    // Simulate data available event
    if (this.ondataavailable) {
      const mockBlob = new Blob(['test-audio-data'], { type: 'audio/webm' });
      const event = { data: mockBlob } as BlobEvent;
      this.ondataavailable(event);
    }
  }

  addEventListener(event: string, callback: any) {
    if (event === 'dataavailable') {
      this.ondataavailable = callback;
    }
  }

  removeEventListener() {}
}

// Mock the MediaDevices API
const mockMediaStream = {
  getTracks: jest.fn(() => [
    {
      stop: jest.fn(),
    },
  ]),
} as unknown as MediaStream;

Object.defineProperty(navigator, 'mediaDevices', {
  value: {
    getUserMedia: jest.fn(() => Promise.resolve(mockMediaStream)),
  },
  writable: true,
});

describe('AudioRecorder', () => {
  const mockOnRecordingComplete = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    (navigator.mediaDevices.getUserMedia as jest.MockedFunction<any>).mockResolvedValue(mockMediaStream);
    (window.MediaRecorder as any) = MockMediaRecorder;
  });

  it('renders correctly with initial state', () => {
    render(<AudioRecorder onRecordingComplete={mockOnRecordingComplete} />);

    expect(screen.getByText('Record Audio')).toBeInTheDocument();
    expect(screen.getByText('Ready to Record')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Start Recording/i })).toBeInTheDocument();
    expect(screen.getByText('Click Start Recording to begin')).toBeInTheDocument();
  });

  it('starts recording when Start Recording button is clicked', async () => {
    render(<AudioRecorder onRecordingComplete={mockOnRecordingComplete} />);

    const startButton = screen.getByRole('button', { name: /Start Recording/i });
    fireEvent.click(startButton);

    // Wait for the recording to start
    await waitFor(() => {
      expect(startButton).toHaveTextContent('Stop Recording');
      expect(screen.getByText('Recording: 0:00')).toBeInTheDocument();
    });

    // Verify MediaRecorder was created
    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledWith({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true
      }
    });
  });

  it('displays the audio visualizer when recording', async () => {
    render(<AudioRecorder onRecordingComplete={mockOnRecordingComplete} />);

    const startButton = screen.getByRole('button', { name: /Start Recording/i });
    fireEvent.click(startButton);

    await waitFor(() => {
      expect(screen.getByTestId('visualizer')).toBeInTheDocument();
    });

    // Verify LiveAudioVisualizer props
    expect(LiveAudioVisualizer).toHaveBeenCalledWith(
      expect.objectContaining({
        width: 800,
        height: 160,
        barWidth: 2,
        gap: 1,
        barColor: 'rgb(96, 165, 250)',
        backgroundColor: 'rgb(15, 23, 42)',
        fftSize: 1024,
        smoothingTimeConstant: 0.8,
      }),
      {}
    );
  });

  it('stops recording when Stop Recording button is clicked', async () => {
    render(<AudioRecorder onRecordingComplete={mockOnRecordingComplete} />);

    // Start recording
    const startButton = screen.getByRole('button', { name: /Start Recording/i });
    fireEvent.click(startButton);

    await waitFor(() => {
      expect(startButton).toHaveTextContent('Stop Recording');
    });

    // Stop recording
    fireEvent.click(startButton);

    await waitFor(() => {
      expect(startButton).toHaveTextContent('Start Recording');
      expect(screen.getByText('Ready to Record')).toBeInTheDocument();
    });
  });

  it('calls onRecordingComplete with the recorded blob when recording stops', async () => {
    render(<AudioRecorder onRecordingComplete={mockOnRecordingComplete} />);

    // Start and stop recording
    const startButton = screen.getByRole('button', { name: /Start Recording/i });
    fireEvent.click(startButton);

    await waitFor(() => {
      expect(startButton).toHaveTextContent('Stop Recording');
    });

    fireEvent.click(startButton);

    await waitFor(() => {
      expect(mockOnRecordingComplete).toHaveBeenCalledWith(
        expect.any(Blob)
      );
    });

    // Verify the blob has the expected type
    const calledWithBlob = (mockOnRecordingComplete as jest.Mock).mock
      .calls[0][0] as Blob;
    expect(calledWithBlob.type).toBe('audio/webm');
  });

  it('formats time correctly', async () => {
    render(<AudioRecorder onRecordingComplete={mockOnRecordingComplete} />);

    // Simulate time by mocking setInterval
    jest.useFakeTimers();
    const startButton = screen.getByRole('button', { name: /Start Recording/i });
    fireEvent.click(startButton);

    await waitFor(() => {
      expect(startButton).toHaveTextContent('Stop Recording');
    });

    // Fast forward time by 65 seconds (1:05) and wrap in act to handle state updates
    act(() => {
      jest.advanceTimersByTime(65000);
    });

    // Wait for the UI to update with the formatted time
    await waitFor(() => {
      expect(screen.getByText('Recording: 1:05')).toBeInTheDocument();
    });

    // Restore timers
    jest.useRealTimers();
  });

  it('handles error when accessing microphone fails', async () => {
    // Mock console.error to verify it's called
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    // Mock error when accessing microphone
    (navigator.mediaDevices.getUserMedia as jest.MockedFunction<any>).mockRejectedValue(
      new Error('Microphone access denied')
    );

    render(<AudioRecorder onRecordingComplete={mockOnRecordingComplete} />);

    const startButton = screen.getByRole('button', { name: /Start Recording/i });
    fireEvent.click(startButton);

    // Wait for potential error handling
    await waitFor(() => {
      // Button should still say "Start Recording" since recording didn't start
      expect(startButton).toHaveTextContent('Start Recording');
    });

    // Verify console.error was called with the expected error
    expect(consoleSpy).toHaveBeenCalledWith(
      'Error accessing microphone:',
      new Error('Microphone access denied')
    );

    // Restore the mock
    consoleSpy.mockRestore();
  });

  it('stops tracks when recording stops', async () => {
    // Mock getTracks to return the same track every time
    const mockTrack = { stop: jest.fn() };
    const mockMediaStreamWithFixedTracks = {
      getTracks: jest.fn(() => [mockTrack]),
    } as unknown as MediaStream;

    // Update the mock to return the fixed tracks
    (navigator.mediaDevices.getUserMedia as jest.MockedFunction<any>).mockResolvedValue(mockMediaStreamWithFixedTracks);

    render(<AudioRecorder onRecordingComplete={mockOnRecordingComplete} />);

    // Start recording
    const startButton = screen.getByRole('button', { name: /Start Recording/i });
    fireEvent.click(startButton);

    await waitFor(() => {
      expect(startButton).toHaveTextContent('Stop Recording');
    });

    // Stop recording
    fireEvent.click(startButton);

    // Wait for cleanup to happen
    await waitFor(() => {
      expect(mockTrack.stop).toHaveBeenCalled();
    });
  });
});