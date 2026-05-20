import { formatAudioTimestamp } from './AudioUtils';

describe('AudioUtils', () => {
    describe('formatAudioTimestamp', () => {
        it('formats seconds correctly when less than a minute', () => {
            expect(formatAudioTimestamp(5)).toBe('00:05');
            expect(formatAudioTimestamp(30)).toBe('00:30');
            expect(formatAudioTimestamp(59)).toBe('00:59');
        });

        it('formats minutes and seconds correctly', () => {
            expect(formatAudioTimestamp(60)).toBe('01:00');
            expect(formatAudioTimestamp(90)).toBe('01:30');
            expect(formatAudioTimestamp(125)).toBe('02:05');
            expect(formatAudioTimestamp(3599)).toBe('59:59');
        });

        it('formats hours, minutes, and seconds correctly', () => {
            expect(formatAudioTimestamp(3600)).toBe('01:00:00');
            expect(formatAudioTimestamp(3661)).toBe('01:01:01');
            expect(formatAudioTimestamp(7200)).toBe('02:00:00');
            expect(formatAudioTimestamp(7322)).toBe('02:02:02');
        });

        it('handles edge cases', () => {
            expect(formatAudioTimestamp(0)).toBe('00:00');
            expect(formatAudioTimestamp(1)).toBe('00:01');
        });

        it('handles large time values', () => {
            expect(formatAudioTimestamp(3661)).toBe('01:01:01'); // 1 hour, 1 minute, 1 second
            expect(formatAudioTimestamp(7322)).toBe('02:02:02'); // 2 hours, 2 minutes, 2 seconds
            expect(formatAudioTimestamp(86400)).toBe('24:00:00'); // 24 hours
        });
    });
});