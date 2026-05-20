import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { TranscribeButton } from './TranscribeButton';

describe('TranscribeButton', () => {
    const mockOnClick = jest.fn();
    const defaultProps = {
        isModelLoading: false,
        isTranscribing: false,
        onClick: mockOnClick,
    };

    beforeEach(() => {
        mockOnClick.mockClear();
    });

    test('renders the component with default state showing "Transcribe Audio" text', () => {
        render(<TranscribeButton {...defaultProps} />);

        expect(screen.getByText('Transcribe Audio')).toBeInTheDocument();
        expect(screen.getByRole('button')).toBeInTheDocument();
    });

    test('shows "Loading model..." spinner when isModelLoading is true', () => {
        render(<TranscribeButton {...defaultProps} isModelLoading={true} />);

        expect(screen.getByText('Loading model...')).toBeInTheDocument();
        expect(screen.queryByText('Transcribe Audio')).not.toBeInTheDocument();
    });

    test('shows "Transcribing..." spinner when isTranscribing is true', () => {
        render(<TranscribeButton {...defaultProps} isTranscribing={true} />);

        expect(screen.getByText('Transcribing...')).toBeInTheDocument();
        expect(screen.queryByText('Transcribe Audio')).not.toBeInTheDocument();
    });

    test('calls onClick handler when button is clicked in normal state', () => {
        render(<TranscribeButton {...defaultProps} />);

        const button = screen.getByRole('button');
        fireEvent.click(button);

        expect(mockOnClick).toHaveBeenCalledTimes(1);
    });

    test('does not call onClick handler when isTranscribing is true', () => {
        render(<TranscribeButton {...defaultProps} isTranscribing={true} />);

        const button = screen.getByRole('button');
        fireEvent.click(button);

        expect(mockOnClick).toHaveBeenCalledTimes(0);
    });

    test('does not call onClick handler when isModelLoading is true', () => {
        render(<TranscribeButton {...defaultProps} isModelLoading={true} />);

        const button = screen.getByRole('button');
        fireEvent.click(button);

        expect(mockOnClick).toHaveBeenCalledTimes(0);
    });

    test('button is disabled when isTranscribing is true', () => {
        render(<TranscribeButton {...defaultProps} isTranscribing={true} />);

        const button = screen.getByRole('button');
        expect(button).toBeDisabled();
    });

    test('button is enabled when isTranscribing is false', () => {
        render(<TranscribeButton {...defaultProps} isTranscribing={false} />);

        const button = screen.getByRole('button');
        expect(button).not.toBeDisabled();
    });

    test('passes additional props to the button element', () => {
        render(<TranscribeButton {...defaultProps} data-testid="transcribe-btn" aria-label="transcribe-button" />);

        const button = screen.getByTestId('transcribe-btn');
        expect(button).toHaveAttribute('aria-label', 'transcribe-button');
    });

    test('component className takes precedence over passed className prop', () => {
        render(<TranscribeButton {...defaultProps} className="custom-class" />);

        const button = screen.getByRole('button');
        // The button should have the component's default classes, not the custom-class
        expect(button).toHaveClass('bg-blue-500'); // one of the default classes
        expect(button).not.toHaveClass('custom-class');
    });
});