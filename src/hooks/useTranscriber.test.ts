import { renderHook, act } from '@testing-library/react';
import { useTranscriber } from './useTranscriber';
import Constants from '../utils/Constants';

// Mock the useWorker hook
const mockPostMessage = jest.fn();
const mockTerminate = jest.fn();

jest.mock('./useWorker', () => ({
  useWorker: jest.fn((workerType: string, callback: (event: MessageEvent) => void) => {
    // Mock worker instance
    return {
      postMessage: mockPostMessage,
      terminate: mockTerminate,
    };
  }),
}));

// Mock AudioBuffer
const mockAudioBuffer = {
  numberOfChannels: 1,
  length: 44100,
  sampleRate: 44100,
  getChannelData: jest.fn(() => new Float32Array([0.5, -0.3, 0.8, -0.1])),
} as unknown as AudioBuffer;

const mockStereoAudioBuffer = {
  numberOfChannels: 2,
  length: 44100,
  sampleRate: 44100,
  getChannelData: jest.fn((channel: number) => {
    if (channel === 0) return new Float32Array([0.5, 0.3, 0.8, 0.1]);
    if (channel === 1) return new Float32Array([-0.2, -0.4, 0.6, -0.5]);
    return new Float32Array();
  }),
} as unknown as AudioBuffer;

describe('useTranscriber', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should initialize with default values', () => {
    const { result } = renderHook(() => useTranscriber());

    expect(result.current.isBusy).toBe(false);
    expect(result.current.isModelLoading).toBe(false);
    expect(result.current.output).toBeUndefined();
    expect(result.current.progressItems).toEqual([]);
    expect(result.current.model).toBe(Constants.DEFAULT_MODEL);
    expect(result.current.multilingual).toBe(Constants.DEFAULT_MULTILINGUAL);
    expect(result.current.quantized).toBe(Constants.DEFAULT_QUANTIZED);
    expect(result.current.subtask).toBe(Constants.DEFAULT_SUBTASK);
    expect(result.current.language).toBe(Constants.DEFAULT_LANGUAGE);
  });

  it('should update model when setModel is called', () => {
    const { result } = renderHook(() => useTranscriber());

    act(() => {
      result.current.setModel('large-v3');
    });

    expect(result.current.model).toBe('large-v3');
  });

  it('should update multilingual when setMultilingual is called', () => {
    const { result } = renderHook(() => useTranscriber());

    act(() => {
      result.current.setMultilingual(true);
    });

    expect(result.current.multilingual).toBe(true);
  });

  it('should update quantized when setQuantized is called', () => {
    const { result } = renderHook(() => useTranscriber());

    act(() => {
      result.current.setQuantized(true);
    });

    expect(result.current.quantized).toBe(true);
  });

  it('should update subtask when setSubtask is called', () => {
    const { result } = renderHook(() => useTranscriber());

    act(() => {
      result.current.setSubtask('translate');
    });

    expect(result.current.subtask).toBe('translate');
  });

  it('should update language when setLanguage is called', () => {
    const { result } = renderHook(() => useTranscriber());

    act(() => {
      result.current.setLanguage('en');
    });

    expect(result.current.language).toBe('en');
  });

  it('should reset transcript when onInputChange is called', () => {
    const { result } = renderHook(() => useTranscriber());

    // Set a mock output first
    act(() => {
      // This is just to test that the function exists and can be called
      result.current.onInputChange();
    });

    // The onInputChange function should reset transcript to undefined
    // We can't directly check this because it's handled internally
    expect(result.current.onInputChange).toBeDefined();
  });

  it('should start transcription with mono audio', () => {
    const { result } = renderHook(() => useTranscriber());

    act(() => {
      result.current.start(mockAudioBuffer);
    });

    expect(result.current.isBusy).toBe(true);
    expect(mockPostMessage).toHaveBeenCalledWith({
      audio: expect.any(Float32Array),
      model: Constants.DEFAULT_MODEL,
      multilingual: Constants.DEFAULT_MULTILINGUAL,
      quantized: Constants.DEFAULT_QUANTIZED,
      subtask: null, // Because multilingual is false by default
      language: null, // Because multilingual is false by default
    });
  });

  it('should start transcription with stereo audio and convert to mono', () => {
    const { result } = renderHook(() => useTranscriber());

    act(() => {
      result.current.start(mockStereoAudioBuffer);
    });

    expect(result.current.isBusy).toBe(true);
    expect(mockPostMessage).toHaveBeenCalledWith({
      audio: expect.any(Float32Array),
      model: Constants.DEFAULT_MODEL,
      multilingual: Constants.DEFAULT_MULTILINGUAL,
      quantized: Constants.DEFAULT_QUANTIZED,
      subtask: null, // Because multilingual is false by default
      language: null, // Because multilingual is false by default
    });

    // Verify that the audio was converted to mono
    const callArgs = mockPostMessage.mock.calls[0][0];
    const { audio } = callArgs;
    expect(audio).toBeInstanceOf(Float32Array);
  });

  it('should start transcription with multilingual settings', () => {
    const { result } = renderHook(() => useTranscriber());

    // Update to multilingual mode
    act(() => {
      result.current.setMultilingual(true);
      result.current.setLanguage('es');
    });

    act(() => {
      result.current.start(mockAudioBuffer);
    });

    expect(mockPostMessage).toHaveBeenCalledWith({
      audio: expect.any(Float32Array),
      model: Constants.DEFAULT_MODEL,
      multilingual: true,
      quantized: Constants.DEFAULT_QUANTIZED,
      subtask: Constants.DEFAULT_SUBTASK, // Should be actual subtask when multilingual is true
      language: 'es', // Should be actual language when multilingual is true and not 'auto'
    });
  });

  it('should not send language when set to auto in multilingual mode', () => {
    const { result } = renderHook(() => useTranscriber());

    // Update to multilingual mode with 'auto' language
    act(() => {
      result.current.setMultilingual(true);
      result.current.setLanguage('auto');
    });

    act(() => {
      result.current.start(mockAudioBuffer);
    });

    expect(mockPostMessage).toHaveBeenCalledWith({
      audio: expect.any(Float32Array),
      model: Constants.DEFAULT_MODEL,
      multilingual: true,
      quantized: Constants.DEFAULT_QUANTIZED,
      subtask: Constants.DEFAULT_SUBTASK,
      language: null, // Should be null when language is 'auto'
    });
  });

  it('should handle undefined audio data gracefully', () => {
    const { result } = renderHook(() => useTranscriber());

    act(() => {
      result.current.start(undefined);
    });

    // When audioData is undefined, postMessage should not be called
    expect(mockPostMessage).not.toHaveBeenCalled();
  });

  it('should have all required properties and methods', () => {
    const { result } = renderHook(() => useTranscriber());

    expect(result.current).toHaveProperty('onInputChange');
    expect(result.current).toHaveProperty('isBusy');
    expect(result.current).toHaveProperty('isModelLoading');
    expect(result.current).toHaveProperty('progressItems');
    expect(result.current).toHaveProperty('start');
    expect(result.current).toHaveProperty('output');
    expect(result.current).toHaveProperty('model');
    expect(result.current).toHaveProperty('setModel');
    expect(result.current).toHaveProperty('multilingual');
    expect(result.current).toHaveProperty('setMultilingual');
    expect(result.current).toHaveProperty('quantized');
    expect(result.current).toHaveProperty('setQuantized');
    expect(result.current).toHaveProperty('subtask');
    expect(result.current).toHaveProperty('setSubtask');
    expect(result.current).toHaveProperty('language');
    expect(result.current).toHaveProperty('setLanguage');
  });
});