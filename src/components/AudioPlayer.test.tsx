import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import AudioPlayer from './AudioPlayer';

// Mock HTMLMediaElement methods that are not implemented in jsdom
beforeEach(() => {
    // Mock HTMLMediaElement.prototype.load
    Object.defineProperty(HTMLMediaElement.prototype, 'load', {
        writable: true,
        value: jest.fn(),
    });

    // Also mock other commonly used audio methods
    Object.defineProperty(HTMLMediaElement.prototype, 'play', {
        writable: true,
        value: jest.fn(),
    });

    Object.defineProperty(HTMLMediaElement.prototype, 'pause', {
        writable: true,
        value: jest.fn(),
    });
});

describe('AudioPlayer', () => {
    const defaultProps = {
        audioUrl: 'https://example.com/audio.mp3',
        mimeType: 'audio/mpeg'
    };

    it('renders audio player with correct attributes', () => {
        render(<AudioPlayer {...defaultProps} />);

        // Get the audio element - since there are no explicit test IDs, we'll use querySelector
        const audioElement = document.querySelector('audio');
        expect(audioElement).toBeInTheDocument();
        expect(audioElement).toHaveClass('w-full', 'h-14', 'rounded-lg', 'bg-white', 'shadow-xl', 'shadow-black/5', 'ring-1', 'ring-slate-700/10');
        expect(audioElement).toHaveAttribute('controls', '');

        // Find the source element inside the audio element
        const sourceElement = document.querySelector('audio source');
        expect(sourceElement).toBeTruthy();
        if (sourceElement) {
            expect(sourceElement.tagName.toLowerCase()).toBe('source');
            expect(sourceElement).toHaveAttribute('type', 'audio/mpeg');
        }
    });

    it('sets the correct audio URL as source', () => {
        render(<AudioPlayer {...defaultProps} />);

        const sourceElement = document.querySelector('audio source');
        expect(sourceElement).toBeTruthy();
        if (sourceElement) {
            expect(sourceElement).toHaveAttribute('src', defaultProps.audioUrl);
        }
    });

    it('renders with proper container div', () => {
        render(<AudioPlayer {...defaultProps} />);

        // Find the container div by its class combination
        const containerDiv = document.querySelector('div.flex.relative.z-10.p-4.w-full');

        expect(containerDiv).toBeTruthy();
        if (containerDiv) {
            expect(containerDiv).toHaveClass('flex', 'relative', 'z-10', 'p-4', 'w-full');
        }
    });

    it('passes correct mime type to source element', () => {
        const differentMimeType = 'audio/wav';
        render(<AudioPlayer audioUrl={defaultProps.audioUrl} mimeType={differentMimeType} />);

        const sourceElement = document.querySelector('audio source');
        expect(sourceElement).toBeTruthy();
        if (sourceElement) {
            expect(sourceElement).toHaveAttribute('type', differentMimeType);
        }
    });

    it('should update source when url changes', async () => {
        const { rerender } = render(<AudioPlayer audioUrl="initial-url.mp3" mimeType="audio/mpeg" />);

        const sourceElement = document.querySelector('audio source');
        expect(sourceElement).toBeTruthy();
        if (sourceElement) {
            expect(sourceElement).toHaveAttribute('src', 'initial-url.mp3');

            rerender(<AudioPlayer audioUrl="updated-url.mp3" mimeType="audio/mpeg" />);

            await waitFor(() => {
                expect(sourceElement).toHaveAttribute('src', 'updated-url.mp3');
            });
        }
    });
});