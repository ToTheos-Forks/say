import React from 'react';
import { render, screen } from '@testing-library/react';
import Progress from './Progress';

describe('Progress Component', () => {
  it('renders without crashing', () => {
    render(<Progress />);
    const progressBar = document.querySelector('.bg-blue-600');
    expect(progressBar).toBeInTheDocument();
  });

  it('renders with default values', () => {
    render(<Progress />);
    const progressBar = document.querySelector('.bg-blue-600');
    // Since percentage is undefined, it should default to 0%
    expect(progressBar).toHaveStyle({ width: '0%' });
  });

  it('renders with provided percentage', () => {
    render(<Progress percentage={0.5} />);
    const progressBar = document.querySelector('.bg-blue-600');
    expect(progressBar).toHaveStyle({ width: '50%' });
  });

  it('renders with percentage as decimal', () => {
    render(<Progress percentage={0.75} />);
    const progressBar = document.querySelector('.bg-blue-600');
    expect(progressBar).toHaveStyle({ width: '75%' });
  });

  it('renders with percentage as 0', () => {
    render(<Progress percentage={0} />);
    const progressBar = document.querySelector('.bg-blue-600');
    expect(progressBar).toHaveStyle({ width: '0%' });
  });

  it('renders with percentage as 1', () => {
    render(<Progress percentage={1} />);
    const progressBar = document.querySelector('.bg-blue-600');
    expect(progressBar).toHaveStyle({ width: '100%' });
  });

  it('renders with text when provided', () => {
    render(<Progress text="Loading..." />);
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('does not render text element when not provided', () => {
    render(<Progress />);
    const textElements = document.querySelectorAll('div.text-sm.text-gray-600');
    expect(textElements.length).toBe(0);
  });

  it('applies correct styles to the progress bar', () => {
    render(<Progress percentage={0.3} />);
    const progressBar = document.querySelector('.bg-blue-600');
    expect(progressBar).toHaveClass('bg-blue-600', 'h-2.5', 'rounded-full', 'transition-all', 'duration-300');
    expect(progressBar).toHaveStyle({ width: '30%' });
  });

  it('properly handles null and undefined percentage values', () => {
    render(<Progress percentage={null as any} />);
    const progressBar = document.querySelector('.bg-blue-600');
    expect(progressBar).toHaveStyle({ width: '0%' });

    render(<Progress percentage={undefined} />);
    const progressBar2 = document.querySelector('.bg-blue-600');
    expect(progressBar2).toHaveStyle({ width: '0%' });
  });
});