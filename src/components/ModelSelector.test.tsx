import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ModelSelector } from './ModelSelector';

describe('ModelSelector', () => {
    const mockOnModelChange = jest.fn();
    const defaultProps = {
        selectedModel: 'Xenova/whisper-tiny.en',
        onModelChange: mockOnModelChange,
        className: 'test-class'
    };

    beforeEach(() => {
        mockOnModelChange.mockClear();
    });

    test('renders the component with correct label', () => {
        render(<ModelSelector {...defaultProps} />);
        
        expect(screen.getByText('Transcription Model')).toBeInTheDocument();
        expect(screen.getByRole('combobox')).toBeInTheDocument();
    });

    test('renders all model options in the dropdown', () => {
        render(<ModelSelector {...defaultProps} />);
        const selectElement = screen.getByRole('combobox');
        
        // Check that all predefined models are present
        expect(selectElement.querySelectorAll('option').length).toBe(13); // Total number of models
        
        // Check specific models
        expect(screen.getByText('Tiny (English) - Fast, lightweight model optimized for English transcription')).toBeInTheDocument();
        expect(screen.getByText('Small (Multilingual) - Balanced performance supporting multiple languages')).toBeInTheDocument();
        expect(screen.getByText('Large - Highest accuracy for multilingual transcription')).toBeInTheDocument();
        expect(screen.getByText('Tiny Beta (Beta) - Experimental tiny model with new features')).toBeInTheDocument();
    });

    test('selects the correct model by default', () => {
        render(<ModelSelector {...defaultProps} />);
        const selectElement = screen.getByRole('combobox');
        
        expect(selectElement).toHaveValue('Xenova/whisper-tiny.en');
    });

    test('calls onModelChange when a new model is selected', () => {
        render(<ModelSelector {...defaultProps} />);
        const selectElement = screen.getByRole('combobox');
        
        fireEvent.change(selectElement, { target: { value: 'Xenova/whisper-large' } });
        
        expect(mockOnModelChange).toHaveBeenCalledTimes(1);
        expect(mockOnModelChange).toHaveBeenCalledWith('Xenova/whisper-large');
    });

    test('displays English-only message when English-only model is selected', () => {
        render(<ModelSelector {...defaultProps} selectedModel="Xenova/whisper-tiny.en" />);
        
        expect(screen.getByText('This model is optimized for English only.')).toBeInTheDocument();
    });

    test('displays multilingual message when multilingual model is selected', () => {
        render(<ModelSelector {...defaultProps} selectedModel="Xenova/whisper-tiny" />);
        
        expect(screen.getByText('This model supports multiple languages.')).toBeInTheDocument();
    });

    test('applies custom className', () => {
        render(<ModelSelector {...defaultProps} />);

        const container = screen.getByText('Transcription Model').closest('div');
        expect(container).toHaveClass('test-class');
    });

    test('correctly shows beta indicator for beta models', () => {
        render(<ModelSelector {...defaultProps} selectedModel="Xenova/nb-whisper-tiny-beta" />);
        
        expect(screen.getByText('Tiny Beta (Beta) - Experimental tiny model with new features')).toBeInTheDocument();
    });
});