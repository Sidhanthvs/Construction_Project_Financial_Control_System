import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import Landing from './Landing';

describe('Landing', () => {
  it('renders the hero heading and primary actions', () => {
    render(
      <MemoryRouter>
        <Landing />
      </MemoryRouter>
    );

    expect(
      screen.getByText(/Financial Control System/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Get Started/i })).toHaveAttribute(
      'href',
      '/login'
    );
    expect(screen.getByRole('link', { name: /Create Account/i })).toHaveAttribute(
      'href',
      '/register'
    );
  });
});
