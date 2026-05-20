import { renderHook, act } from '@testing-library/react';
import { useSummarizer, summarizationModels } from './useSummarizer';
import { useWorker } from './useWorker';

// Mock the useWorker hook to track the message handler
let mockMessageHandler: ((event: MessageEvent) => void) | null = null;
const mockPostMessage = jest.fn();

jest.mock('./useWorker', () => ({
  useWorker: (workerType: string, handler: (event: MessageEvent) => void) => {
    mockMessageHandler = handler;
    return {
      postMessage: mockPostMessage,
      terminate: jest.fn(),
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    };
  },
}));

describe('useSummarizer', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPostMessage.mockClear();
    mockMessageHandler = null;
  });

  it('should initialize with correct default values', () => {
    const { result } = renderHook(() => useSummarizer());

    expect(result.current.isLoading).toBe(false);
    expect(result.current.progressItems).toEqual([]);
    expect(result.current.summary).toBeNull();
    expect(result.current.model).toBe('t5-small');
  });

  it('should update model when changeModel is called', () => {
    const { result } = renderHook(() => useSummarizer());

    act(() => {
      result.current.changeModel('t5-base');
    });

    expect(result.current.model).toBe('t5-base');
  });

  it('should clear summary when clearSummary is called', () => {
    const { result } = renderHook(() => useSummarizer());

    // Initially summary is null
    expect(result.current.summary).toBeNull();

    // Simulate the worker completing to set a summary
    act(() => {
      const messageEvent = {
        data: {
          status: 'complete',
          data: 'Test summary',
        }
      } as MessageEvent;
      if (mockMessageHandler) {
        mockMessageHandler(messageEvent);
      }
    });

    // Verify summary is set
    expect(result.current.summary).toBe('Test summary');

    // Clear the summary
    act(() => {
      result.current.clearSummary();
    });

    // Verify summary is cleared
    expect(result.current.summary).toBeNull();
  });

  it('should call postMessage with correct data when summarize is called', async () => {
    const { result } = renderHook(() => useSummarizer());

    const textToSummarize = 'Test text to summarize';

    await act(async () => {
      await result.current.summarize(textToSummarize);
    });

    expect(mockPostMessage).toHaveBeenCalledWith({
      text: textToSummarize,
      model: 'Xenova/t5-small'
    });
  });

  it('should set loading state when summarize is called', async () => {
    const { result } = renderHook(() => useSummarizer());

    expect(result.current.isLoading).toBe(false);

    await act(async () => {
      await result.current.summarize('Test text');
    });

    expect(result.current.isLoading).toBe(true);
  });

  it('should clear existing summary when summarize is called', async () => {
    const { result } = renderHook(() => useSummarizer());

    // Set a summary first by simulating worker complete message
    act(() => {
      const messageEvent = {
        data: {
          status: 'complete',
          data: 'Previous summary',
        }
      } as MessageEvent;
      if (mockMessageHandler) {
        mockMessageHandler(messageEvent);
      }
    });

    expect(result.current.summary).toBe('Previous summary');

    // Now call summarize which should clear the summary
    await act(async () => {
      await result.current.summarize('Test text');
    });

    expect(result.current.summary).toBeNull();
    expect(result.current.isLoading).toBe(true); // Should also be in loading state
  });

  it('should handle progress status from worker message', () => {
    const { result } = renderHook(() => useSummarizer());

    // Initially no progress items
    expect(result.current.progressItems).toEqual([]);

    // Add an initial progress item by simulating initiate message
    act(() => {
      const initiateMessage = {
        data: {
          status: 'initiate',
          file: 'model.bin',
          progress: 0,
        }
      } as MessageEvent;
      if (mockMessageHandler) {
        mockMessageHandler(initiateMessage);
      }
    });

    // Verify the progress item was added
    expect(result.current.progressItems).toEqual([{
      file: 'model.bin',
      progress: 0,
      status: 'initiate',
    }]);

    // Simulate worker progress message
    const progressMessage = {
      data: {
        status: 'progress',
        file: 'model.bin',
        progress: 50,
      },
    } as MessageEvent;

    // Now simulate progress update
    act(() => {
      if (mockMessageHandler) {
        mockMessageHandler(progressMessage);
      }
    });

    // Verify the progress was updated (but status is preserved from initiate)
    expect(result.current.progressItems).toEqual([{
      file: 'model.bin',
      progress: 50,
      status: 'initiate',
    }]);
  });

  it('should handle complete status from worker message', () => {
    const { result } = renderHook(() => useSummarizer());

    // Initially not loading
    expect(result.current.isLoading).toBe(false);
    expect(result.current.summary).toBeNull();
    expect(result.current.progressItems).toEqual([]);

    // Simulate worker complete message
    const completeMessage = {
      data: {
        status: 'complete',
        data: 'Summarized text',
      },
    } as MessageEvent;

    act(() => {
      if (mockMessageHandler) {
        mockMessageHandler(completeMessage);
      }
    });

    // Check that state was updated correctly
    expect(result.current.isLoading).toBe(false);
    expect(result.current.progressItems).toEqual([]);
    expect(result.current.summary).toBe('Summarized text');
  });

  it('should handle initiate status from worker message', () => {
    const { result } = renderHook(() => useSummarizer());

    // Initially no progress items
    expect(result.current.progressItems).toEqual([]);

    const initiateMessage = {
      data: {
        status: 'initiate',
        file: 'model.bin',
        progress: 0,
      },
    } as MessageEvent;

    act(() => {
      if (mockMessageHandler) {
        mockMessageHandler(initiateMessage);
      }
    });

    expect(result.current.progressItems).toEqual([{
      file: 'model.bin',
      progress: 0,
      status: 'initiate',
    }]);
  });

  it('should handle done status from worker message', () => {
    const { result } = renderHook(() => useSummarizer());

    // Add an initial progress item first
    act(() => {
      const initiateMessage = {
        data: {
          status: 'initiate',
          file: 'model.bin',
          progress: 50,
        }
      } as MessageEvent;
      if (mockMessageHandler) {
        mockMessageHandler(initiateMessage);
      }
    });

    expect(result.current.progressItems).toEqual([{
      file: 'model.bin',
      progress: 50, // Progress value after update
      status: 'initiate', // Status value from initiate
    }]);

    // Simulate done message to remove the progress item
    const doneMessage = {
      data: {
        status: 'done',
        file: 'model.bin',
      },
    } as MessageEvent;

    act(() => {
      if (mockMessageHandler) {
        mockMessageHandler(doneMessage);
      }
    });

    expect(result.current.progressItems).toEqual([]);
  });

  it('should handle error status from worker message', () => {
    const { result } = renderHook(() => useSummarizer());

    // Mock the alert function
    window.alert = jest.fn();
    console.error = jest.fn();

    // Put the hook in loading state first
    act(() => {
      const messageEvent = {
        data: {
          status: 'initiate',
          file: 'model.bin',
          progress: 0,
        }
      } as MessageEvent;
      if (mockMessageHandler) {
        mockMessageHandler(messageEvent);
      }
    });

    expect(result.current.progressItems.length).toBe(1);

    const errorMessage = {
      data: {
        status: 'error',
        data: { message: 'Model error occurred' },
      },
    } as MessageEvent;

    act(() => {
      if (mockMessageHandler) {
        mockMessageHandler(errorMessage);
      }
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.progressItems).toEqual([]);
    expect(console.error).toHaveBeenCalledWith('Summarization error:', { message: 'Model error occurred' });
    expect(window.alert).toHaveBeenCalledWith(
      'Model error occurred Please try again.\n\nIf this persists, please file a bug report.'
    );
  });

  it('should use the correct model in postMessage', async () => {
    const { result } = renderHook(() => useSummarizer());

    // Change the model
    act(() => {
      result.current.changeModel('bart-large-cnn');
    });

    const textToSummarize = 'Test text to summarize';

    await act(async () => {
      await result.current.summarize(textToSummarize);
    });

    expect(mockPostMessage).toHaveBeenCalledWith({
      text: textToSummarize,
      model: 'Xenova/bart-large-cnn'
    });
  });

  it('should maintain the correct models array', () => {
    expect(Array.isArray(summarizationModels)).toBe(true);
    expect(summarizationModels.length).toBe(4);
    expect(summarizationModels).toContain('t5-small');
    expect(summarizationModels).toContain('t5-base');
    expect(summarizationModels).toContain('distilbart-cnn-6-6');
    expect(summarizationModels).toContain('bart-large-cnn');
  });
});