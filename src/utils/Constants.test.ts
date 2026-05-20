import Constants from './Constants';

describe('Constants', () => {
    describe('SAMPLING_RATE', () => {
        it('should be 16000', () => {
            expect(Constants.SAMPLING_RATE).toBe(16000);
        });
    });

    describe('DEFAULT_AUDIO_URL', () => {
        it('should contain the correct base URL and file extension', () => {
            expect(Constants.DEFAULT_AUDIO_URL).toContain('https://huggingface.co/datasets/Xenova/transformers.js-docs/resolve/main/');
            expect(Constants.DEFAULT_AUDIO_URL).toMatch(/\.(wav)$/);
        });

        it('should have the correct filename based on device type', () => {
            // The filename depends on the isMobileOrTablet check
            if (typeof navigator !== 'undefined') {
                // If running in browser context, check that it contains either jfk or ted_60_16k
                expect(Constants.DEFAULT_AUDIO_URL).toMatch(/(jfk|ted_60_16k)\.wav$/);
            }
        });
    });

    describe('DEFAULT_MODEL', () => {
        it('should be "Xenova/whisper-tiny"', () => {
            expect(Constants.DEFAULT_MODEL).toBe('Xenova/whisper-tiny');
        });
    });

    describe('DEFAULT_SUBTASK', () => {
        it('should be "transcribe"', () => {
            expect(Constants.DEFAULT_SUBTASK).toBe('transcribe');
        });
    });

    describe('DEFAULT_LANGUAGE', () => {
        it('should be "english"', () => {
            expect(Constants.DEFAULT_LANGUAGE).toBe('english');
        });
    });

    describe('DEFAULT_QUANTIZED', () => {
        it('should be a boolean value', () => {
            expect(typeof Constants.DEFAULT_QUANTIZED).toBe('boolean');
        });
    });

    describe('DEFAULT_MULTILINGUAL', () => {
        it('should be false', () => {
            expect(Constants.DEFAULT_MULTILINGUAL).toBe(false);
        });
    });

    describe('Overall structure', () => {
        it('should export all required constants', () => {
            expect(Constants).toHaveProperty('SAMPLING_RATE');
            expect(Constants).toHaveProperty('DEFAULT_AUDIO_URL');
            expect(Constants).toHaveProperty('DEFAULT_MODEL');
            expect(Constants).toHaveProperty('DEFAULT_SUBTASK');
            expect(Constants).toHaveProperty('DEFAULT_LANGUAGE');
            expect(Constants).toHaveProperty('DEFAULT_QUANTIZED');
            expect(Constants).toHaveProperty('DEFAULT_MULTILINGUAL');
        });

        it('should be an object with all constant values', () => {
            expect(Constants).toEqual(expect.objectContaining({
                SAMPLING_RATE: expect.any(Number),
                DEFAULT_AUDIO_URL: expect.any(String),
                DEFAULT_MODEL: expect.any(String),
                DEFAULT_SUBTASK: expect.any(String),
                DEFAULT_LANGUAGE: expect.any(String),
                DEFAULT_QUANTIZED: expect.any(Boolean),
                DEFAULT_MULTILINGUAL: expect.any(Boolean),
            }));
        });
    });
});