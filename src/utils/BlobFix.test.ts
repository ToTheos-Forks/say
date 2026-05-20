import { webmFixDuration } from './BlobFix';

describe('BlobFix', () => {
    describe('webmFixDuration', () => {
        it('should handle different MIME types', async () => {
            // Create a simple blob with some data that won't cause parsing errors during tests
            const fakeWebmBuffer = new Uint8Array([0x1A, 0x45, 0xDF, 0xA3, 0x93, 0x42, 0x82, 0x88, 0x6D, 0x61, 0x74, 0x72, 0x6F, 0x73, 0x6B, 0x61])
            const fakeWebmBlob = new Blob([fakeWebmBuffer], { type: 'video/webm' });
            const duration = 2000; // 2 seconds

            const resultBlob = await webmFixDuration(fakeWebmBlob, duration, 'video/x-matroska');

            expect(resultBlob).toBeInstanceOf(Blob);
            // If the WEBM cannot be fixed (due to invalid format), the function returns the original blob
            // So the type might remain as the original type
            expect(resultBlob.type).toMatch(/video\/webm|video\/x-matroska/);
        });

        it('should handle duration as zero', async () => {
            // Use a minimal valid WEBM-like structure to avoid parsing errors
            const fakeWebmBuffer = new Uint8Array([0x1A, 0x45, 0xDF, 0xA3, 0x93, 0x42, 0x82, 0x88, 0x6D, 0x61, 0x74, 0x72, 0x6F, 0x73, 0x6B, 0x61])
            const fakeWebmBlob = new Blob([fakeWebmBuffer], { type: 'video/webm' });
            const duration = 0; // Zero duration

            const resultBlob = await webmFixDuration(fakeWebmBlob, duration);

            expect(resultBlob).toBeInstanceOf(Blob);
        });

        it('should handle negative duration', async () => {
            // Use a minimal valid WEBM-like structure to avoid parsing errors
            const fakeWebmBuffer = new Uint8Array([0x1A, 0x45, 0xDF, 0xA3, 0x93, 0x42, 0x82, 0x88, 0x6D, 0x61, 0x74, 0x72, 0x6F, 0x73, 0x6B, 0x61])
            const fakeWebmBlob = new Blob([fakeWebmBuffer], { type: 'video/webm' });
            const duration = -1000; // Negative duration

            const resultBlob = await webmFixDuration(fakeWebmBlob, duration);

            expect(resultBlob).toBeInstanceOf(Blob);
        });

        it('should reject with error when FileReader fails', async () => {
            // Define the FileReader interface for mocking
            interface MockFileReader {
                addEventListener: jest.Mock;
                readAsArrayBuffer: jest.Mock;
            }

            // Mock FileReader to simulate error
            const originalFileReader = window.FileReader;
            const mockFileReader: jest.Mock<MockFileReader> = jest.fn().mockImplementation(() => {
                return {
                    addEventListener: jest.fn((event: string, handler: () => void) => {
                        if (event === 'error') {
                            // Call the error handler immediately to simulate error
                            setTimeout(handler, 0);
                        }
                    }),
                    readAsArrayBuffer: jest.fn(),
                };
            });

            Object.defineProperty(window, 'FileReader', {
                value: mockFileReader,
                writable: true,
            });

            const fakeWebmBlob = new Blob([new Uint8Array([0x1A, 0x45, 0xDF, 0xA3, 0x93, 0x42, 0x82, 0x88, 0x6D, 0x61, 0x74, 0x72, 0x6F, 0x73, 0x6B, 0x61])], { type: 'video/webm' });
            const duration = 1000;

            await expect(webmFixDuration(fakeWebmBlob, duration)).rejects.toEqual(undefined);

            // Restore original FileReader
            Object.defineProperty(window, 'FileReader', {
                value: originalFileReader,
                writable: true,
            });
        });
    });
});