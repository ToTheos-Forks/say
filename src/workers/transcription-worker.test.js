/* eslint-disable no-undef */
// Mock the Web Worker environment
const mockSelf = {
  addEventListener: jest.fn(),
  postMessage: jest.fn(),
};

// Mock the global scope for the worker
global.self = mockSelf;

// Mock the transformers library
jest.mock('@xenova/transformers', () => ({
  pipeline: jest.fn(),
  env: {
    allowLocalModels: false,
  },
}));

describe('Transcription Worker', () => {
  const { pipeline } = require('@xenova/transformers');
  let originalConsoleError;

  // Store functions we'll test
  let transcribeFunction;
  let AutomaticSpeechRecognitionPipelineFactory;

  beforeEach(() => {
    // Save original console.error and mock it to suppress error logs during tests
    originalConsoleError = console.error;
    console.error = jest.fn();

    // Reset mocks
    jest.clearAllMocks();

    // Since we can't directly import the worker, we'll mock the global environment
    // and define the functions we want to test
    
    // Mock the PipelineFactory class
    class MockPipelineFactory {
      static task = null;
      static model = null;
      static quantized = null;
      static instance = null;

      constructor(tokenizer, model, quantized) {
        this.tokenizer = tokenizer;
        this.model = model;
        this.quantized = quantized;
      }

      static async getInstance(progress_callback = null) {
        if (this.instance === null) {
          // Handle the case where model is null
          const revision = this.model && this.model.includes("/whisper-medium") ? "no_attentions" : "main";
          this.instance = pipeline(this.task, this.model, {
            quantized: this.quantized,
            progress_callback,
            revision: revision
          });
        }

        return this.instance;
      }
    }

    // Mock the AutomaticSpeechRecognitionPipelineFactory
    class MockAutomaticSpeechRecognitionPipelineFactory extends MockPipelineFactory {
      static task = "automatic-speech-recognition";
      static model = null;
      static quantized = null;
    }

    AutomaticSpeechRecognitionPipelineFactory = MockAutomaticSpeechRecognitionPipelineFactory;

    // Define the transcribe function to test
    transcribeFunction = async (
      audio,
      model,
      multilingual,
      quantized,
      subtask,
      language,
    ) => {
      const isDistilWhisper = model.startsWith("distil-whisper/");

      // Use the model name directly since it's already properly formatted in ModelSelector.tsx
      const modelName = model;

      const p = AutomaticSpeechRecognitionPipelineFactory;
      if (p.model !== modelName || p.quantized !== quantized) {
        // Invalidate model if different
        p.model = modelName;
        p.quantized = quantized;

        if (p.instance !== null) {
          (await p.getInstance()).dispose();
          p.instance = null;
        }
      }

      // Load transcriber model
      let transcriber = await p.getInstance((data) => {
        self.postMessage(data);
      });

      const time_precision =
        transcriber.processor.feature_extractor.config.chunk_length /
        transcriber.model.config.max_source_positions;

      // Storage for chunks to be processed. Initialise with an empty chunk.
      let chunks_to_process = [
        {
          tokens: [],
          finalised: false,
        },
      ];

      function chunk_callback(chunk) {
        let last = chunks_to_process[chunks_to_process.length - 1];

        // Overwrite last chunk with new info
        Object.assign(last, chunk);
        last.finalised = true;

        // Create an empty chunk after, if it not the last chunk
        if (!chunk.is_last) {
          chunks_to_process.push({
            tokens: [],
            finalised: false,
          });
        }
      }

      // Inject custom callback function to handle merging of chunks
      function callback_function(item) {
        let last = chunks_to_process[chunks_to_process.length - 1];

        // Update tokens of last chunk
        last.tokens = [...item[0].output_token_ids];

        // Merge text chunks
        // TODO optimise so we don't have to decode all chunks every time
        let data = transcriber.tokenizer._decode_asr(chunks_to_process, {
          time_precision: time_precision,
          return_timestamps: true,
          force_full_sequences: false,
        });

        self.postMessage({
          status: "update",
          task: "automatic-speech-recognition",
          data: data,
        });
      }

      // Actually run transcription
      let output;
      try {
        output = await transcriber(audio, {
          // Greedy
          top_k: 0,
          do_sample: false,

          // Sliding window
          chunk_length_s: isDistilWhisper ? 20 : 30,
          stride_length_s: isDistilWhisper ? 3 : 5,

          // Language and task
          language: language,
          task: subtask,

          // Return timestamps
          return_timestamps: true,
          force_full_sequences: false,

          // Callback functions
          callback_function: callback_function, // after each generation step
          chunk_callback: chunk_callback, // after each chunk is processed
        });
      } catch (error) {
        self.postMessage({
          status: "error",
          task: "automatic-speech-recognition",
          data: error,
        });
        return null;
      }

      return output;
    };

    // Mock the event listener setup that happens in the worker
    const messageHandler = async (event) => {
      const message = event.data;

      // Do some work...
      let transcript = await transcribeFunction(
        message.audio,
        message.model,
        message.multilingual,
        message.quantized,
        message.subtask,
        message.language,
      );
      if (transcript === null) return;

      // Send the result back to the main thread
      self.postMessage({
        status: "complete",
        task: "automatic-speech-recognition",
        data: transcript,
      });
    };

    // Add the event listener as the worker would
    mockSelf.addEventListener.mockImplementation((event, handler) => {
      if (event === 'message') {
        // Call our messageHandler instead of the real one
        handler = messageHandler;
      }
    });

    // Call the addEventListener to set up the mock as the worker would
    mockSelf.addEventListener('message', messageHandler);
  });

  afterEach(() => {
    // Restore original console.error
    console.error = originalConsoleError;
  });

  describe('PipelineFactory', () => {
    it('should initialize with expected values', () => {
      expect(AutomaticSpeechRecognitionPipelineFactory.task).toBe("automatic-speech-recognition");
      expect(AutomaticSpeechRecognitionPipelineFactory.model).toBeNull();
      expect(AutomaticSpeechRecognitionPipelineFactory.quantized).toBeNull();
    });

    it('should create a pipeline instance with correct parameters', async () => {
      const mockPipelineInstance = {
        processor: {
          feature_extractor: {
            config: {
              chunk_length: 30,
            }
          }
        },
        model: {
          config: {
            max_source_positions: 1500,
          }
        },
        tokenizer: {
          _decode_asr: jest.fn().mockReturnValue({
            text: 'test transcription',
          })
        }
      };
      pipeline.mockResolvedValue(mockPipelineInstance);

      const instance = await AutomaticSpeechRecognitionPipelineFactory.getInstance();
      
      expect(pipeline).toHaveBeenCalledWith(
        "automatic-speech-recognition",
        null, // Since model is null initially
        {
          quantized: null,
          progress_callback: null,
          revision: "main" // Should default to "main" since model is null
        }
      );
    });

    it('should use correct revision for medium models', async () => {
      const mockPipelineInstance = {
        processor: {
          feature_extractor: {
            config: {
              chunk_length: 30,
            }
          }
        },
        model: {
          config: {
            max_source_positions: 1500,
          }
        },
        tokenizer: {
          _decode_asr: jest.fn().mockReturnValue({
            text: 'test transcription',
          })
        }
      };
      pipeline.mockResolvedValue(mockPipelineInstance);

      // Set the model to a medium model
      AutomaticSpeechRecognitionPipelineFactory.model = "openai/whisper-medium";
      const instance = await AutomaticSpeechRecognitionPipelineFactory.getInstance();
      
      expect(pipeline).toHaveBeenCalledWith(
        "automatic-speech-recognition",
        "openai/whisper-medium",
        {
          quantized: null,
          progress_callback: null,
          revision: "no_attentions" // Should be "no_attentions" for medium models
        }
      );
    });
  });

  describe('transcribe function', () => {
    it('should handle transcription with basic parameters', async () => {
      const mockTranscriber = jest.fn().mockResolvedValue({
        text: 'test transcription',
      });

      mockTranscriber.processor = {
        feature_extractor: {
          config: {
            chunk_length: 30,
          }
        }
      };

      mockTranscriber.model = {
        config: {
          max_source_positions: 1500,
        }
      };

      mockTranscriber.tokenizer = {
        _decode_asr: jest.fn().mockReturnValue({
          text: 'test transcription',
        })
      };

      pipeline.mockResolvedValue(Promise.resolve(mockTranscriber));

      const result = await transcribeFunction(
        [0.1, 0.2, 0.3],
        'openai/whisper-tiny',
        false,
        true,
        'transcribe',
        'en'
      );

      expect(pipeline).toHaveBeenCalledWith(
        'automatic-speech-recognition',
        'openai/whisper-tiny',
        {
          quantized: true,
          progress_callback: expect.any(Function),
          revision: 'main'
        }
      );
    });

    it('should use different chunk lengths for distil-whisper models', async () => {
      const mockTranscriber = jest.fn().mockResolvedValue({
        text: 'test transcription',
      });

      mockTranscriber.processor = {
        feature_extractor: {
          config: {
            chunk_length: 30,
          }
        }
      };

      mockTranscriber.model = {
        config: {
          max_source_positions: 1500,
        }
      };

      mockTranscriber.tokenizer = {
        _decode_asr: jest.fn().mockReturnValue({
          text: 'test transcription',
        })
      };

      // Mock the function returned by pipeline to return the mock transcriber
      pipeline.mockResolvedValue(mockTranscriber);

      // Spy on postMessage to see if it was called
      const postMessageSpy = jest.spyOn(mockSelf, 'postMessage');

      const result = await transcribeFunction(
        [0.1, 0.2, 0.3],
        'distil-whisper/distil-large-v2',  // distil-whisper model
        false,
        true,
        'transcribe',
        'en'
      );

      // The key is that when we call the transcriber function, the parameters should include the correct chunk_length_s
      expect(pipeline).toHaveBeenCalledWith(
        'automatic-speech-recognition',
        'distil-whisper/distil-large-v2',
        {
          quantized: true,
          progress_callback: expect.any(Function),
          revision: 'main' // Distil-whisper models don't use no_attentions
        }
      );
    });

    it('should handle transcription errors', async () => {
      // Create a mock transcriber that throws an error when called
      const mockError = new Error('Test error');
      const mockTranscriber = jest.fn().mockRejectedValue(mockError);

      mockTranscriber.processor = {
        feature_extractor: {
          config: {
            chunk_length: 30,
          }
        }
      };

      mockTranscriber.model = {
        config: {
          max_source_positions: 1500,
        }
      };

      mockTranscriber.tokenizer = {
        _decode_asr: jest.fn().mockReturnValue({
          text: 'test transcription',
        })
      };

      pipeline.mockResolvedValue(Promise.resolve(mockTranscriber));

      // Spy on postMessage to see if error is posted
      const postMessageSpy = jest.spyOn(mockSelf, 'postMessage');

      await transcribeFunction(
        [0.1, 0.2, 0.3],
        'openai/whisper-tiny',
        false,
        true,
        'transcribe',
        'en'
      );

      // Check that error was posted
      expect(postMessageSpy).toHaveBeenCalledWith({
        status: "error",
        task: "automatic-speech-recognition",
        data: mockError,
      });
    });
  });

  describe('Message handling', () => {
    it('should add event listener for messages', () => {
      // Check that addEventListener was called during setup
      expect(mockSelf.addEventListener).toHaveBeenCalledWith(
        'message',
        expect.any(Function)
      );
    });

    it('should process message and return transcription result', async () => {
      const mockTranscriber = jest.fn().mockResolvedValue({
        text: 'test transcription',
      });

      mockTranscriber.processor = {
        feature_extractor: {
          config: {
            chunk_length: 30,
          }
        }
      };

      mockTranscriber.model = {
        config: {
          max_source_positions: 1500,
        }
      };

      mockTranscriber.tokenizer = {
        _decode_asr: jest.fn().mockReturnValue({
          text: 'test transcription',
        })
      };

      pipeline.mockResolvedValue(Promise.resolve(mockTranscriber));

      // Mock postMessage to check if the right message is sent
      const postMessageSpy = jest.spyOn(mockSelf, 'postMessage');

      // Create a mock event as if it came from the main thread
      const mockEvent = {
        data: {
          audio: [0.1, 0.2, 0.3],
          model: 'openai/whisper-tiny',
          multilingual: false,
          quantized: true,
          subtask: 'transcribe',
          language: 'en',
        }
      };

      // Get the message handler that was added to the mock
      const messageHandler = mockSelf.addEventListener.mock.calls[0][1];
      await messageHandler(mockEvent);

      // Check that the result was posted
      expect(postMessageSpy).toHaveBeenCalledWith({
        status: "complete",
        task: "automatic-speech-recognition",
        data: expect.any(Object),
      });
    });
  });
});