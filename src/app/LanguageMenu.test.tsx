import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import i18n from '../i18n';
import { LanguageMenu } from './LanguageMenu';

const button = () => screen.getByRole('button', { name: /^(Språk|Language):/ });

function renderMenu() {
  return render(
    <>
      <LanguageMenu />
      <p>Utanför</p>
    </>,
  );
}

describe('LanguageMenu', () => {
  it('shows the current language in its name and is closed at first', () => {
    renderMenu();
    expect(button()).toHaveAccessibleName('Språk: Svenska');
    expect(button()).toHaveAttribute('aria-haspopup', 'true');
    expect(button()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens a menu with one radio row per language, the current one checked', async () => {
    renderMenu();
    await userEvent.click(button());
    expect(button()).toHaveAttribute('aria-expanded', 'true');
    const rows = screen.getAllByRole('menuitemradio');
    expect(rows.map((row) => row.textContent)).toEqual(['Svenska', 'English']);
    expect(rows[0]).toHaveAttribute('aria-checked', 'true');
    expect(rows[1]).toHaveAttribute('aria-checked', 'false');
  });

  it('switches the language, closes and gives focus back to the button', async () => {
    renderMenu();
    await userEvent.click(button());
    await userEvent.click(screen.getByRole('menuitemradio', { name: 'English' }));
    expect(i18n.resolvedLanguage).toBe('en');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button()).toHaveAccessibleName('Language: English');
    expect(button()).toHaveFocus();
  });

  it('closes with Escape and gives focus back to the button', async () => {
    renderMenu();
    await userEvent.click(button());
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button()).toHaveFocus();
    expect(i18n.resolvedLanguage).toBe('sv');
  });

  it('closes on a click outside, without changing the language', async () => {
    renderMenu();
    await userEvent.click(button());
    await userEvent.click(screen.getByText('Utanför'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(i18n.resolvedLanguage).toBe('sv');
    // Focus goes back to the button once the browser has done its own focus change.
    await waitFor(() => expect(button()).toHaveFocus());
  });

  it('names the menu by its purpose, not by the current language', async () => {
    renderMenu();
    await userEvent.click(button());
    expect(screen.getByRole('menu')).toHaveAccessibleName('Välj språk');
  });

  it('closes with Escape even when focus is no longer in the menu', async () => {
    renderMenu();
    await userEvent.click(button());
    (document.activeElement as HTMLElement).blur();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(button()).toHaveFocus();
  });

  it('works from the keyboard: open, move to English, choose', async () => {
    renderMenu();
    button().focus();
    await userEvent.keyboard('{Enter}');
    // Focus lands on the current language, so one arrow reaches the other.
    expect(screen.getByRole('menuitemradio', { name: 'Svenska' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitemradio', { name: 'English' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(i18n.resolvedLanguage).toBe('en');
    expect(button()).toHaveFocus();
  });

  it('a second press on the button closes the menu', async () => {
    renderMenu();
    await userEvent.click(button());
    await userEvent.click(button());
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('is named in the current language after a switch', async () => {
    await i18n.changeLanguage('en');
    renderMenu();
    expect(button()).toHaveAccessibleName('Language: English');
  });
});
