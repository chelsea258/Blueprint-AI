import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { BrandLogo } from './components/BrandLogo';
import { Badge, Button, EmptyState } from './components/ui';
import { formatBytes, getInitials, statusBadgeMeta } from './utils/cn';

describe('UI Components & Utilities', () => {
  it('renders BrandLogo wordmark', () => {
    render(
      <MemoryRouter>
        <BrandLogo />
      </MemoryRouter>,
    );
    expect(screen.getByText('blueprint')).toBeInTheDocument();
    expect(screen.getByText('ai')).toBeInTheDocument();
  });

  it('renders Button loading state and disables click', () => {
    render(<Button loading>Generating</Button>);
    const btn = screen.getByRole('button', { name: /generating/i });
    expect(btn).toBeDisabled();
  });

  it('renders EmptyState and Badge cleanly', () => {
    render(
      <EmptyState
        icon={<span>icon</span>}
        title="No blueprints yet"
        description="Start by describing your idea."
        action={<Badge tone="primary">Ready</Badge>}
      />,
    );
    expect(screen.getByText('No blueprints yet')).toBeInTheDocument();
    expect(screen.getByText('Ready')).toBeInTheDocument();
  });

  it('formats utilities accurately', () => {
    expect(getInitials('Rufaro Zidenga')).toBe('RZ');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(statusBadgeMeta('COMPLETED').label).toBe('Completed');
  });
});
