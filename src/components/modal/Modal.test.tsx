import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import Modal from './Modal';
import { Props } from './Modal';

// Mock all the headlessui/react components - need to mock them properly to handle nested properties like Dialog.Title
jest.mock('@headlessui/react', () => {
  const DialogMock = ({ children, onClose }: { children: React.ReactNode; onClose: () => void }) => (
    <div data-testid="dialog">{children}</div>
  );
  DialogMock.Title = ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dialog-title">{children}</div>
  );
  DialogMock.Panel = ({ children }: { children: React.ReactNode }) => (
    <div data-testid="dialog-panel">{children}</div>
  );

  const TransitionMock = ({ children, show }: { children: React.ReactNode; show: boolean }) => (
    show ? <div data-testid="transition">{children}</div> : null
  );
  TransitionMock.Child = ({ children }: { children: React.ReactNode }) => (
    <div data-testid="transition-child">{children}</div>
  );

  return {
    Dialog: DialogMock,
    Transition: TransitionMock,
    Fragment: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  };
});

describe('Modal', () => {
  const defaultProps: Props = {
    show: true,
    onClose: jest.fn(),
    onSubmit: jest.fn(),
    title: 'Test Title',
    content: 'Test Content',
    submitText: 'Submit',
    submitEnabled: true,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders modal when show is true', () => {
    render(<Modal {...defaultProps} />);

    expect(screen.getByTestId('transition')).toBeInTheDocument();
    expect(screen.getByText('Test Title')).toBeInTheDocument();
    expect(screen.getByText('Test Content')).toBeInTheDocument();
  });

  it('does not render modal when show is false', () => {
    render(<Modal {...defaultProps} show={false} />);

    expect(screen.queryByTestId('transition')).not.toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', () => {
    render(<Modal {...defaultProps} />);

    const closeButton = screen.getByText('Close');
    fireEvent.click(closeButton);

    expect(defaultProps.onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onSubmit when submit button is clicked', () => {
    render(<Modal {...defaultProps} />);

    const submitButton = screen.getByText('Submit');
    fireEvent.click(submitButton);

    expect(defaultProps.onSubmit).toHaveBeenCalledTimes(1);
  });

  it('disables submit button when submitEnabled is false', () => {
    render(<Modal {...defaultProps} submitEnabled={false} />);

    const submitButton = screen.getByText('Submit');
    expect(submitButton).toBeDisabled();
  });

  it('does not call onSubmit when submit button is disabled', () => {
    render(<Modal {...defaultProps} submitEnabled={false} />);

    const submitButton = screen.getByText('Submit');
    fireEvent.click(submitButton); // This should not call onSubmit if disabled

    expect(defaultProps.onSubmit).not.toHaveBeenCalled();
  });

  it('does not render submit button when submitText is not provided', () => {
    const propsWithoutSubmit = {
      ...defaultProps,
      submitText: undefined,
    };

    render(<Modal {...propsWithoutSubmit} />);

    expect(screen.queryByText('Submit')).not.toBeInTheDocument();
  });

  it('renders JSX title correctly', () => {
    const jsxTitle = <span data-testid="title-element">JSX Title</span>;
    render(<Modal {...defaultProps} title={jsxTitle} />);

    expect(screen.getByTestId('title-element')).toBeInTheDocument();
    expect(screen.getByText('JSX Title')).toBeInTheDocument();
  });

  it('renders JSX content correctly', () => {
    const jsxContent = <div data-testid="content-element">JSX Content</div>;
    render(<Modal {...defaultProps} content={jsxContent} />);

    expect(screen.getByTestId('content-element')).toBeInTheDocument();
    expect(screen.getByText('JSX Content')).toBeInTheDocument();
  });

  it('applies correct CSS classes based on submitEnabled state', () => {
    const { rerender } = render(<Modal {...defaultProps} submitEnabled={true} />);

    const submitButton = screen.getByText('Submit');
    expect(submitButton).toHaveClass('bg-indigo-600');

    // Test disabled state
    rerender(<Modal {...defaultProps} submitEnabled={false} />);
    const disabledButton = screen.getByText('Submit');
    expect(disabledButton).toHaveClass('bg-grey-300');
  });

  it('renders with different submit text', () => {
    render(<Modal {...defaultProps} submitText="Custom Submit" />);

    expect(screen.getByText('Custom Submit')).toBeInTheDocument();
  });
});