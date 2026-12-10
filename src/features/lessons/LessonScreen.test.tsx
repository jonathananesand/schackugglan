import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { LessonScreen } from './LessonScreen';

vi.mock('../play/board/Board', () => ({ Board: () => <div data-testid="board" /> }));

function open(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/lessons/:id" element={<LessonScreen />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('LessonScreen', () => {
  it('runs the lesson that the address names', () => {
    open('/lessons/fixture-lesson');
    expect(screen.getByRole('heading', { level: 1, name: 'Testlektion' })).toBeInTheDocument();
    expect(screen.getByText('Flytta en bonde.')).toBeInTheDocument();
  });

  it('says so, and offers the way back, for a lesson that does not exist', () => {
    open('/lessons/nope');
    expect(screen.getByRole('heading', { name: 'Den lektionen finns inte' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tillbaka' })).toBeInTheDocument();
    expect(screen.queryByTestId('board')).not.toBeInTheDocument();
  });
});
