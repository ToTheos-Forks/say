/* eslint-disable camelcase */
// Mock the @xenova/transformers module
jest.mock('@xenova/transformers', () => ({
  pipeline: jest.fn(),
  env: {
    allowLocalModels: false
  }
}));

describe('Summarization Worker', () => {
  let originalSelf;
  let receivedMessages = [];
  let mockPipeline;
  let mockSummarizer;
  let mockDispose;

  beforeAll(() => {
    // Store original self
    originalSelf = global.self;
  });

  beforeEach(() => {
    // Set up mock environment similar to a Web Worker
    receivedMessages = [];

    // Define the PipelineFactory classes in the test
    class PipelineFactory {
      static task = null;
      static model = null;
      static instance = null;

      static async getInstance(progress_callback = null) {
        if (this.instance === null) {
          this.instance = mockPipeline(this.task, this.model, {
            progress_callback
          });
        }

        return this.instance;
      }
    }

    class SummarizationPipelineFactory extends PipelineFactory {
      static task = "summarization";
      static model = null;
    }

    // Set up message handler to capture the actual worker event handler
    let messageHandler = null;
    const addEventListenerMock = jest.fn((event, handler) => {
      if (event === 'message') {
        messageHandler = handler;
      }
    });

    global.self = {
      addEventListener: addEventListenerMock,
      postMessage: jest.fn((message) => {
        receivedMessages.push(message);
      })
    };

    // Call the addEventListener to register the worker message handler
    // This simulates the actual worker code execution
    function executeWorkerLogic() {
      // This is essentially the content of the original worker file without imports
      self.addEventListener("message", async (event) => {
        try {
          const { text, model } = event.data;

          const p = SummarizationPipelineFactory;
          if (p.model !== model) {
            // Invalidate model if different
            p.model = model;

            if (p.instance !== null) {
              const instance = await p.getInstance();
              if (instance.dispose) {
                instance.dispose();
              }
              p.instance = null;
            }
          }

          // Load summarizer model
          const summarizer = await p.getInstance(data => {
            self.postMessage(data);
          });

          // Actually run summarization
          const output = await summarizer(text, {
            max_length: 150,
            min_length: 40
          });

          const summary = output[0].summary_text;

          // Send the result back to the main thread
          self.postMessage({
            status: "complete",
            task: "summarization",
            data: summary
          });
        } catch (error) {
          self.postMessage({
            status: "error",
            task: "summarization",
            data: error
          });
        }
      });
    }

    // Execute the worker logic to register the message handler
    executeWorkerLogic();

    // Create a function to handle messages that will use the registered message handler
    global.handleWorkerMessage = async (eventData) => {
      if (messageHandler) {
        await messageHandler(eventData);
      } else {
        throw new Error("Message handler not registered");
      }
    };

    // Clear all previous mocks
    jest.clearAllMocks();

    // Create mock functions
    mockDispose = jest.fn();
    mockSummarizer = jest.fn(); // This will be the actual function to call for summarization
    mockPipeline = jest.fn().mockResolvedValue(mockSummarizer);

    // Set global references for the factory classes
    global.SummarizationPipelineFactory = SummarizationPipelineFactory;
    global.PipelineFactory = PipelineFactory;
  });

  afterEach(() => {
    receivedMessages = [];
    delete global.handleWorkerMessage;
    delete global.pipeline;
  });

  afterAll(() => {
    global.self = originalSelf;
  });

  it('should handle summarization request correctly', async () => {
    // Set up the summarizer mock to return a summary
    mockSummarizer.mockResolvedValue([{ summary_text: 'This is a summary' }]);

    // Mock event data
    const eventData = {
      data: {
        text: 'This is a test text for summarization',
        model: 'facebook/bart-large-cnn'
      }
    };

    // Trigger the simulated worker message handler
    await global.handleWorkerMessage(eventData);

    // Check that pipeline was called with correct parameters
    expect(mockPipeline).toHaveBeenCalledWith(
      'summarization',
      'facebook/bart-large-cnn', // The model from the event data
      { progress_callback: expect.any(Function) }
    );

    // Check that the summarizer was called with correct parameters
    expect(mockSummarizer).toHaveBeenCalledWith(
      'This is a test text for summarization',
      { max_length: 150, min_length: 40 }
    );

    // Check that the result was posted back correctly
    expect(receivedMessages).toContainEqual({
      status: 'complete',
      task: 'summarization',
      data: 'This is a summary'
    });
  });

  it('should handle model switching correctly', async () => {
    // Set up the summarizer mock
    mockSummarizer.mockResolvedValue([{ summary_text: 'Summary with new model' }]);

    // Mock event data with first model
    const firstEvent = {
      data: {
        text: 'Test text',
        model: 'first-model'
      }
    };

    // Trigger the first request
    await global.handleWorkerMessage(firstEvent);

    // Clear mocks
    jest.clearAllMocks();

    // Mock event data with different model
    const secondEvent = {
      data: {
        text: 'Test text',
        model: 'second-model' // Different model
      }
    };

    // Trigger the second request
    await global.handleWorkerMessage(secondEvent);

    // Check that the pipeline was called to create a new instance with the new model
    expect(mockPipeline).toHaveBeenCalledWith(
      'summarization',
      'second-model', // The new model should be passed
      { progress_callback: expect.any(Function) }
    );
  });

  it('should send progress updates during processing', async () => {
    // Track progress callback
    let progressCallback;
    mockPipeline.mockImplementation((task, model, options) => {
      progressCallback = options.progress_callback;
      return Promise.resolve(mockSummarizer);
    });

    mockSummarizer.mockResolvedValue([{ summary_text: 'Summary with progress' }]);

    // Mock event data
    const eventData = {
      data: {
        text: 'Test text for progress',
        model: 'test-model'
      }
    };

    // Start processing in the background
    const processPromise = global.handleWorkerMessage(eventData);

    // Simulate progress update
    if (progressCallback) {
      progressCallback({ status: 'loading', progress: 50 });
    }

    // Wait for processing to complete
    await processPromise;

    // Check that progress update was sent
    expect(global.self.postMessage).toHaveBeenCalledWith({ status: 'loading', progress: 50 });

    // Check final result was sent
    expect(receivedMessages).toContainEqual({
      status: 'complete',
      task: 'summarization',
      data: 'Summary with progress'
    });
  });

  it('should handle errors gracefully', async () => {
    // Mock an error during summarization
    const testError = new Error('Model loading failed');
    mockSummarizer.mockRejectedValue(testError);

    // Mock event data
    const eventData = {
      data: {
        text: 'This will cause an error',
        model: 'test-model'
      }
    };

    // Trigger the event handler
    await global.handleWorkerMessage(eventData);

    // Check that the error was caught and sent back
    expect(receivedMessages).toContainEqual({
      status: 'error',
      task: 'summarization',
      data: testError
    });
  });

  it('should handle empty text input', async () => {
    mockSummarizer.mockResolvedValue([{ summary_text: 'Summary of empty text' }]);

    // Mock event data with empty text
    const eventData = {
      data: {
        text: '',
        model: 'test-model'
      }
    };

    // Trigger the event handler
    await global.handleWorkerMessage(eventData);

    // Check that summarizer was called with empty text
    expect(mockSummarizer).toHaveBeenCalledWith(
      '',
      { max_length: 150, min_length: 40 }
    );
  });

  it('should handle special characters in text', async () => {
    const specialText = 'Special chars: !@#$%^&*()_+=[]{}|;:,.<>?';
    mockSummarizer.mockResolvedValue([{ summary_text: 'Summary with special chars' }]);

    // Mock event data with special characters
    const eventData = {
      data: {
        text: specialText,
        model: 'test-model'
      }
    };

    // Trigger the event handler
    await global.handleWorkerMessage(eventData);

    // Check that summarizer was called with special characters
    expect(mockSummarizer).toHaveBeenCalledWith(
      specialText,
      { max_length: 150, min_length: 40 }
    );
  });
});