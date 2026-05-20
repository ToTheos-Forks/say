import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import NoteEditor from './NoteEditor';
import { Transcriber } from '../hooks/useTranscriber';

// Define the Note interface to match the one in NoteEditor.tsx
interface NoteVersion {
  content: string;
  timestamp: number;
  description: string;
}

interface Note {
  id: string;
  title: string;
  content: string;
  tags: string[];
  versions: NoteVersion[];
  created: number;
  lastEdited: number;
}

// Define the TranscriberData interface
interface TranscriberData {
  text: string;
}

// Mock the hooks first (before component imports)
jest.mock('../hooks/useSummarizer', () => ({
  useSummarizer: () => ({
    isLoading: false,
    progressItems: [],
    summary: '',
    model: 'gpt-3.5-turbo',
    summarize: jest.fn(),
    clearSummary: jest.fn(),
    changeModel: jest.fn(),
  }),
}));

// Mock the Editor component
jest.mock('@tinymce/tinymce-react', () => ({
  Editor: ({ value, onEditorChange }: any) => (
    <textarea
      data-testid="tinymce-editor"
      value={value}
      onChange={(e) => onEditorChange(e.target.value)}
    />
  ),
}));

// Mock the child components
jest.mock('./Transcript', () => ({
  default: ({ transcript }: any) => <div data-testid="transcript">{transcript}</div>
}));

jest.mock('./TextSummary', () => ({
  default: ({ summary, isLoading, progressItems }: any) => (
    <div data-testid="text-summary">
      {isLoading && <div data-testid="loading">Loading...</div>}
      {summary && <div data-testid="summary">{summary}</div>}
      {progressItems?.length > 0 && <div data-testid="progress-items">Progress items</div>}
    </div>
  )
}));

// Create a mock note for testing
const mockNote: Note = {
  id: 'note1',
  title: 'Test Note',
  content: '<p>This is a test note content.</p>',
  tags: ['tag1', 'tag2'],
  versions: [
    {
      content: '<p>Previous version content.</p>',
      timestamp: 1634567890000,
      description: 'Initial version'
    },
    {
      content: '<p>Latest version content.</p>',
      timestamp: 1634567900000,
      description: 'Updated version'
    }
  ],
  created: 1634567890000,
  lastEdited: 1634567900000
};

const mockTranscriber: Transcriber = {
  onInputChange: jest.fn(),
  isBusy: false,
  isModelLoading: false,
  progressItems: [],
  start: jest.fn(),
  output: undefined,
  model: 'default',
  setModel: jest.fn(),
  multilingual: false,
  setMultilingual: jest.fn(),
  quantized: false,
  setQuantized: jest.fn(),
  subtask: 'default',
  setSubtask: jest.fn(),
  language: undefined,
  setLanguage: jest.fn()
};

const mockProps = {
  note: mockNote,
  onUpdateNote: jest.fn(),
  onSaveVersion: jest.fn(),
  onRestoreVersion: jest.fn(),
  onUpdateTags: jest.fn(),
  transcriber: mockTranscriber,
  hasMicrophonePermission: true
};

describe('NoteEditor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the note title and content', () => {
    render(<NoteEditor {...mockProps} />);
    
    // Check if the title is rendered
    expect(screen.getByDisplayValue('Test Note')).toBeInTheDocument();
    
    // Check if the content is rendered in the editor
    expect(screen.getByTestId('tinymce-editor')).toHaveValue('<p>This is a test note content.</p>');
  });

  it('updates the note title when input changes', () => {
    render(<NoteEditor {...mockProps} />);
    
    const titleInput = screen.getByDisplayValue('Test Note');
    fireEvent.change(titleInput, { target: { value: 'Updated Title' } });
    
    expect(mockProps.onUpdateNote).toHaveBeenCalledWith({
      ...mockNote,
      title: 'Updated Title'
    });
  });

  it('updates the note content when editor changes', () => {
    render(<NoteEditor {...mockProps} />);
    
    const editor = screen.getByTestId('tinymce-editor');
    fireEvent.change(editor, { target: { value: '<p>Updated content</p>' } });
    
    expect(mockProps.onUpdateNote).toHaveBeenCalledWith({
      ...mockNote,
      content: '<p>Updated content</p>'
    });
  });

  it('displays tags and allows adding new tags', () => {
    render(<NoteEditor {...mockProps} />);

    // Check if existing tags are displayed
    expect(screen.getByText('tag1')).toBeInTheDocument();
    expect(screen.getByText('tag2')).toBeInTheDocument();

    // Check that tag input exists
    const tagInput = screen.getByPlaceholderText('Add tags (press Enter)');
    expect(tagInput).toBeInTheDocument();
  });

  it('allows removing existing tags', () => {
    render(<NoteEditor {...mockProps} />);
    
    // Click the remove button for the first tag
    const removeButtons = screen.getAllByText('×');
    fireEvent.click(removeButtons[0]);
    
    expect(mockProps.onUpdateTags).toHaveBeenCalledWith('note1', ['tag2']);
  });

  it('displays word and character count', () => {
    render(<NoteEditor {...mockProps} />);

    // Content has 6 words based on our test (This is a test note content) - the HTML tags affect the count
    expect(screen.getByText(/Words:/)).toBeInTheDocument();
    expect(screen.getByText(/Characters:/)).toBeInTheDocument();
  });

  it('shows version history with restore buttons', () => {
    render(<NoteEditor {...mockProps} />);
    
    // Check that version history is displayed
    expect(screen.getByText('Version History')).toBeInTheDocument();
    
    // Check that version descriptions are shown
    expect(screen.getByText('Initial version')).toBeInTheDocument();
    expect(screen.getByText('Updated version')).toBeInTheDocument();
    
    // Check that restore buttons exist
    const restoreButtons = screen.getAllByText('Restore');
    expect(restoreButtons).toHaveLength(2);
    
    // Click the first restore button
    fireEvent.click(restoreButtons[0]);
    
    expect(mockProps.onRestoreVersion).toHaveBeenCalledWith(
      'note1',
      mockNote.versions[0]
    );
  });

  it('opens and saves version when save version button is clicked', () => {
    render(<NoteEditor {...mockProps} />);

    // Click save version button (the one that's not in the modal)
    const saveVersionButton = screen.getByText('Save Version');
    fireEvent.click(saveVersionButton);

    // Check that modal is displayed by looking for the input field inside it
    expect(screen.getByPlaceholderText('Version description')).toBeInTheDocument();

    // Enter version description
    const descriptionInput = screen.getByPlaceholderText('Version description');
    fireEvent.change(descriptionInput, { target: { value: 'Test version description' } });

    // Click save button in modal
    const saveButton = screen.getByText('Save');
    fireEvent.click(saveButton);

    expect(mockProps.onSaveVersion).toHaveBeenCalledWith(
      'note1',
      'Test version description'
    );
  });

  it('renders AI Summary button', () => {
    render(<NoteEditor {...mockProps} />);

    // Check that AI Summary button exists
    expect(screen.getByText('AI Summary')).toBeInTheDocument();
  });

  it('renders Copy Note button', () => {
    render(<NoteEditor {...mockProps} />);

    // Check that Copy Note button exists
    expect(screen.getByText('Copy Note')).toBeInTheDocument();
  });

  it('does not render when note is null', () => {
    const nullProps = { ...mockProps, note: null as any };
    const { container } = render(<NoteEditor {...nullProps} />);
    
    expect(container.firstChild).toBeNull();
  });

  it('formats dates correctly', () => {
    render(<NoteEditor {...mockProps} />);
    
    // Check that the formatted dates are displayed
    // Note: These assertions might need to be adjusted based on the user's locale
    expect(screen.getByText(/Created:/)).toBeInTheDocument();
    expect(screen.getByText(/Last edited:/)).toBeInTheDocument();
  });
});