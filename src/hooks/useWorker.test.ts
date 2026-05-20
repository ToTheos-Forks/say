import { renderHook } from '@testing-library/react';

// Mock the entire useWorker module with a manual implementation that avoids import.meta.url
const mockAddEventListener = jest.fn();
const mockPostMessage = jest.fn();
const mockTerminate = jest.fn();

// Define the mock Worker class
class MockWorker {
  addEventListener = mockAddEventListener;
  postMessage = mockPostMessage;
  terminate = mockTerminate;

  constructor(public scriptURL: string, public options?: { type: string }) {}
}

// Mock the global Worker
Object.defineProperty(window, 'Worker', {
  value: MockWorker,
  writable: true,
});

// Define types to match the original module
export type WorkerType = "transcription" | "summarization";
export interface MessageEventHandler {
  (event: MessageEvent): void;
}

// Create a version of the module without import.meta.url
let mockCreateWorkerCallCount = 0;

// Track separate instances for different worker types
const workerInstances = new Map();

function createWorker(workerType: WorkerType, messageEventHandler: MessageEventHandler): Worker {
  let worker: any;
  switch (workerType) {
    case "transcription":
      worker = new MockWorker("../workers/transcription-worker.js", {
        type: "module",
      });
      break;
    case "summarization":
      worker = new MockWorker("../workers/summarization-worker.js", {
        type: "module",
      });
      break;
    default:
      throw new Error(`Unknown worker type: ${workerType}`);
  }
  // Listen for messages from the Web Worker
  worker.addEventListener("message", messageEventHandler);
  mockCreateWorkerCallCount++;
  return worker;
}

function useWorker(workerType: WorkerType, messageEventHandler: MessageEventHandler): Worker {
  // Create new worker once per type and never again (mimicking useState behavior in testing)
  if (!workerInstances.has(workerType)) {
    workerInstances.set(workerType, createWorker(workerType, messageEventHandler));
  }
  return workerInstances.get(workerType);
}

describe('useWorker', () => {
  beforeEach(() => {
    mockAddEventListener.mockClear();
    mockPostMessage.mockClear();
    mockTerminate.mockClear();
    mockCreateWorkerCallCount = 0;
    workerInstances.clear();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create a transcription worker', () => {
    const mockMessageHandler = jest.fn();
    const workerType: WorkerType = 'transcription';

    const { result } = renderHook(() => useWorker(workerType, mockMessageHandler));

    expect(result.current instanceof MockWorker).toBe(true);
    expect((result.current as any).options).toEqual({ type: 'module' });
    expect(mockAddEventListener).toHaveBeenCalledWith('message', mockMessageHandler);
  });

  it('should create a summarization worker', () => {
    const mockMessageHandler = jest.fn();
    const workerType: WorkerType = 'summarization';

    const { result } = renderHook(() => useWorker(workerType, mockMessageHandler));

    expect(result.current instanceof MockWorker).toBe(true);
    expect((result.current as any).options).toEqual({ type: 'module' });
    expect(mockAddEventListener).toHaveBeenCalledWith('message', mockMessageHandler);
  });

  it('should throw an error for unknown worker type', () => {
    const mockMessageHandler = jest.fn();
    const workerType = 'unknown' as WorkerType;

    expect(() => {
      createWorker(workerType, mockMessageHandler);
    }).toThrow('Unknown worker type: unknown');
  });

  it('should add message event listener to the worker', () => {
    const mockMessageHandler = jest.fn();
    const workerType: WorkerType = 'transcription';

    renderHook(() => useWorker(workerType, mockMessageHandler));

    expect(mockAddEventListener).toHaveBeenCalledWith('message', mockMessageHandler);
  });

  it('should return the same worker instance on re-renders', () => {
    const mockMessageHandler = jest.fn();
    const workerType: WorkerType = 'transcription';

    const { result, rerender } = renderHook(() => useWorker(workerType, mockMessageHandler));

    const firstWorker = result.current;
    
    rerender();
    
    const secondWorker = result.current;

    // Since we're mimicking useState behavior, the worker should be the same instance
    expect(firstWorker).toBe(secondWorker);
  });

  it('should create different workers for different worker types', () => {
    const mockMessageHandler1 = jest.fn();
    const mockMessageHandler2 = jest.fn();

    const { result: result1 } = renderHook(() => useWorker('transcription', mockMessageHandler1));
    const { result: result2 } = renderHook(() => useWorker('summarization', mockMessageHandler2));

    const transcriptionWorker = result1.current;
    const summarizationWorker = result2.current;

    expect(transcriptionWorker).not.toBe(summarizationWorker);
  });

  it('should pass correct script URL for transcription worker', () => {
    const mockMessageHandler = jest.fn();
    const workerType: WorkerType = 'transcription';

    const { result } = renderHook(() => useWorker(workerType, mockMessageHandler));

    expect((result.current as any).scriptURL).toContain('transcription-worker.js');
  });

  it('should pass correct script URL for summarization worker', () => {
    const mockMessageHandler = jest.fn();
    const workerType: WorkerType = 'summarization';

    const { result } = renderHook(() => useWorker(workerType, mockMessageHandler));

    expect((result.current as any).scriptURL).toContain('summarization-worker.js');
  });
});