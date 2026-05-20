import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import NoteList from './NoteList';

// Define the Note type to match the component interface
interface Note {
    id: string;
    title: string;
    content: string;
    tags: string[];
    created: number;
    lastEdited: number;
}

// Mock data for testing
const mockNotes: Note[] = [
    {
        id: '1',
        title: 'Test Note 1',
        content: '<p>This is a test note content</p>',
        tags: ['test', 'important'],
        created: Date.now() - 86400000, // 1 day ago
        lastEdited: Date.now()
    },
    {
        id: '2',
        title: 'Test Note 2',
        content: '<p>Another test note</p>',
        tags: ['work'],
        created: Date.now() - 172800000, // 2 days ago
        lastEdited: Date.now() - 86400000
    }
];

describe('NoteList', () => {
    const defaultProps = {
        notes: mockNotes,
        selectedNoteId: null,
        onSelectNote: jest.fn(),
        onDeleteNote: jest.fn(),
        onCreateNote: jest.fn(),
        searchQuery: '',
        onSearchChange: jest.fn(),
        onExportNotes: jest.fn(),
        onImportNotes: jest.fn()
    };

    beforeEach(() => {
        jest.clearAllMocks();
    });

    // Task 2: Test rendering of NoteList with notes
    test('renders without crashing', () => {
        render(<NoteList {...defaultProps} />);
        expect(screen.getByPlaceholderText('Search notes...')).toBeInTheDocument();
        expect(screen.getByText('Create New Note')).toBeInTheDocument();
        expect(screen.getByText('Export Notes')).toBeInTheDocument();
        expect(screen.getByText('Import Notes')).toBeInTheDocument();
    });

    test('renders all notes', () => {
        render(<NoteList {...defaultProps} />);
        
        mockNotes.forEach(note => {
            expect(screen.getByText(note.title)).toBeInTheDocument();
        });
    });

    test('renders note details correctly (title, content preview, tags, date)', () => {
        render(<NoteList {...defaultProps} />);

        const firstNote = mockNotes[0];
        expect(screen.getByText(firstNote.title)).toBeInTheDocument();
        expect(screen.getByText('This is a test note content')).toBeInTheDocument(); // Content with HTML stripped

        // Check tags are rendered
        firstNote.tags.forEach(tag => {
            expect(screen.getByText(tag)).toBeInTheDocument();
        });

        // Check date formatting - should show "Last edited: [formatted date]" - using getAllByText since there are multiple
        const lastEditedElements = screen.getAllByText(/Last edited:/);
        expect(lastEditedElements).toHaveLength(2); // Two notes, so two "Last edited:" elements
    });

    test('displays correct number of notes', () => {
        render(<NoteList {...defaultProps} />);
        
        const noteElements = screen.getAllByText(/Test Note/);
        expect(noteElements).toHaveLength(2);
    });

    // Task 3: Test search functionality
    test('calls onSearchChange when typing in search box', () => {
        render(<NoteList {...defaultProps} />);
        
        const searchInput = screen.getByPlaceholderText('Search notes...');
        fireEvent.change(searchInput, { target: { value: 'search term' } });
        
        expect(defaultProps.onSearchChange).toHaveBeenCalledWith('search term');
    });

    // Task 4: Test note selection
    test('calls onSelectNote when clicking on a note', () => {
        render(<NoteList {...defaultProps} />);
        
        const noteElement = screen.getByText('Test Note 1');
        fireEvent.click(noteElement);
        
        expect(defaultProps.onSelectNote).toHaveBeenCalledWith(mockNotes[0].id);
    });

    test('applies selected styling to selected note', () => {
        const propsWithSelectedNote = {
            ...defaultProps,
            selectedNoteId: '1'
        };

        render(<NoteList {...propsWithSelectedNote} />);

        // Find the note with title 'Test Note 1' and check if it has the selected class
        const noteElement = screen.getByText('Test Note 1').closest('div.p-3');
        expect(noteElement).toHaveClass('bg-blue-100');
    });

    test('does not apply selected styling to unselected notes', () => {
        const propsWithSelectedNote = {
            ...defaultProps,
            selectedNoteId: '1'
        };
        
        render(<NoteList {...propsWithSelectedNote} />);
        
        const noteElement2 = screen.getByText('Test Note 2').closest('div');
        expect(noteElement2).not.toHaveClass('bg-blue-100');
    });

    // Task 5: Test note deletion
    test('calls onDeleteNote when clicking delete button', () => {
        render(<NoteList {...defaultProps} />);
        
        // Click the delete button for the first note
        const deleteButton = screen.getAllByText('×')[0];
        fireEvent.click(deleteButton);
        
        expect(defaultProps.onDeleteNote).toHaveBeenCalledWith(mockNotes[0].id);
    });

    test('prevents event propagation when clicking delete button', () => {
        render(<NoteList {...defaultProps} />);
        
        const deleteButton = screen.getAllByText('×')[0];
        const noteContainer = screen.getByText('Test Note 1').closest('div');
        
        // Mock the onSelectNote to verify it's not called when delete button is clicked
        const originalOnSelectNote = defaultProps.onSelectNote;
        fireEvent.click(deleteButton);
        
        // onSelectNote should not be called since delete button stops propagation
        expect(originalOnSelectNote).not.toHaveBeenCalled();
    });

    // Task 6: Test create new note button
    test('calls onCreateNote when clicking create new note button', () => {
        render(<NoteList {...defaultProps} />);
        
        const createButton = screen.getByText('Create New Note');
        fireEvent.click(createButton);
        
        expect(defaultProps.onCreateNote).toHaveBeenCalled();
    });

    // Task 7: Test export notes button
    test('calls onExportNotes when clicking export button', () => {
        render(<NoteList {...defaultProps} />);
        
        const exportButton = screen.getByText('Export Notes');
        fireEvent.click(exportButton);
        
        expect(defaultProps.onExportNotes).toHaveBeenCalled();
    });

    // Task 8: Test import notes button
    test('calls onImportNotes when file is selected in import input', () => {
        render(<NoteList {...defaultProps} />);

        // Use a more direct approach to get the input within the label
        const label = screen.getByText('Import Notes');
        const input = label.querySelector('input[type="file"]') as HTMLInputElement;

        const file = new File(['content'], 'test.json', { type: 'application/json' });

        // Just fire the change event with the files in the target
        fireEvent.change(input, { target: { files: [file] } });

        expect(defaultProps.onImportNotes).toHaveBeenCalled();
    });

    test('handles empty notes array', () => {
        const propsWithNoNotes = {
            ...defaultProps,
            notes: []
        };
        
        render(<NoteList {...propsWithNoNotes} />);
        
        // Should still render the search bar and buttons, but no note elements
        expect(screen.getByPlaceholderText('Search notes...')).toBeInTheDocument();
        expect(screen.getByText('Create New Note')).toBeInTheDocument();
        
        // Should not have any note title elements
        const noteTitles = screen.queryAllByText(/Test Note/);
        expect(noteTitles).toHaveLength(0);
    });

    test('handles notes without tags', () => {
        const noteWithoutTags = {
            id: '3',
            title: 'Note without tags',
            content: '<p>Content without tags</p>',
            tags: [],
            created: Date.now(),
            lastEdited: Date.now()
        };

        const propsWithNoteWithoutTags = {
            ...defaultProps,
            notes: [...mockNotes, noteWithoutTags]
        };

        render(<NoteList {...propsWithNoteWithoutTags} />);

        // The note should render without any tag elements
        expect(screen.getByText('Note without tags')).toBeInTheDocument();
        // Get all elements with the tag class to count them
        const tagElements = screen.queryAllByText((content, element) => {
            return element?.tagName.toLowerCase() === 'span' &&
                   element?.className.includes('bg-gray-200') &&
                   /test|important|work/.test(content);
        });
        expect(tagElements).toHaveLength(3); // test, important, work
    });

    test('strips HTML from content correctly', () => {
        const noteWithHtml = {
            id: '4',
            title: 'Note with HTML',
            content: '<p>This has <strong>HTML</strong> content</p>',
            tags: [],
            created: Date.now(),
            lastEdited: Date.now()
        };
        
        const propsWithHtmlNote = {
            ...defaultProps,
            notes: [...mockNotes, noteWithHtml]
        };
        
        render(<NoteList {...propsWithHtmlNote} />);
        
        // The content should be stripped of HTML but show the text
        expect(screen.getByText('This has HTML content')).toBeInTheDocument();
        // Should not find the raw HTML tags
        expect(screen.queryByText('<p>This has <strong>HTML</strong> content</p>')).not.toBeInTheDocument();
    });

    test('formats dates correctly', () => {
        const mockDate = new Date(2023, 0, 15); // January 15, 2023
        const noteWithSpecificDate = {
            id: '5',
            title: 'Note with specific date',
            content: 'Content here',
            tags: [],
            created: mockDate.getTime(),
            lastEdited: mockDate.getTime()
        };
        
        const propsWithSpecificDate = {
            ...defaultProps,
            notes: [...mockNotes, noteWithSpecificDate]
        };
        
        render(<NoteList {...propsWithSpecificDate} />);
        
        // Check that the formatted date appears somewhere in the note
        expect(screen.getByText('Last edited: Jan 15, 2023')).toBeInTheDocument();
    });
});