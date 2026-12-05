import { act, cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadPlayPrefs, savePlayPrefs } from '../../storage/device-prefs';
import { useProfiles } from '../profiles/profiles-store';
import { useGame } from './game-store';
import { SetupScreen } from './SetupScreen';

// Where the choice is kept is tested with the setting itself; here only that the screen uses it.
const remembered = vi.hoisted(() => new Map<number | null, boolean>());
const gate = vi.hoisted(() => ({ wait: null as Promise<void> | null }));
vi.mock('../coach/owl-helps-setting', () => ({
  owlHelpsSetting: {
    load: async (id: number | null) => {
      await gate.wait;
      return remembered.get(id) ?? false;
    },
    save: (id: number | null, on: boolean) => {
      remembered.set(id, on);
      return Promise.resolve();
    },
  },
}));

function setup(state?: unknown) {
  render(
    <MemoryRouter initialEntries={['/', { pathname: '/play/new', state }]} initialIndex={1}>
      <Routes>
        <Route path="/" element={<p>Startsidan</p>} />
        <Route path="/play/new" element={<SetupScreen />} />
        <Route path="/play" element={<p>Brädet</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

const opponents = () => screen.getByRole('radiogroup', { name: 'Vem vill du spela mot?' });
const sides = () => screen.queryByRole('radiogroup', { name: 'Du spelar som' });
const radio = (name: string | RegExp) => screen.getByRole('radio', { name });

beforeEach(() => {
  localStorage.clear();
  remembered.clear();
  gate.wait = null;
  useProfiles.reset();
  useGame.setState(useGame.getInitialState(), true);
});

const owlSwitch = () => screen.getByRole('switch', { name: 'Ugglan hjälper mig' });

describe('SetupScreen: the choices', () => {
  it('asks who to play, with one radio per animal and one for a friend', () => {
    setup();
    expect(screen.getByRole('heading', { level: 1, name: 'Vem vill du spela mot?' })).toBeVisible();
    const names = within(opponents())
      .getAllByRole('radio')
      .map((r) => r.getAttribute('aria-label'));
    expect(names).toEqual([
      'Mus, nivå 1 av 5',
      'Kanin, nivå 2 av 5',
      'Räv, nivå 3 av 5',
      'Björn, nivå 4 av 5',
      'Lejon, nivå 5 av 5',
      'En kompis, 2 spelare',
    ]);
  });

  it('starts with the mouse and White chosen', () => {
    setup();
    expect(radio(/^Mus/)).toBeChecked();
    expect(radio('Vit')).toBeChecked();
    expect(radio('Svart')).not.toBeChecked();
  });

  it('shows the strength of an animal as dots, and "2 spelare" for a friend', () => {
    setup();
    expect(radio(/^Räv/).querySelectorAll('[data-filled="true"]')).toHaveLength(3);
    expect(radio(/^Räv/).querySelectorAll('[data-filled]')).toHaveLength(5);
    expect(radio(/^En kompis/)).toHaveTextContent('2 spelare');
  });

  it('changes what the owl says, in a polite live region, with the chosen animal', async () => {
    setup();
    const bubble = screen.getByText('Musen är ny på schack. Perfekt att börja med!');
    expect(bubble.closest('[aria-live="polite"]')).not.toBeNull();
    await userEvent.click(radio(/^Räv/));
    expect(radio(/^Räv/)).toBeChecked();
    expect(radio(/^Mus/)).not.toBeChecked();
    expect(screen.getByText('Räven är lurig. Se upp för fällor!')).toBeInTheDocument();
    await userEvent.click(radio(/^En kompis/));
    expect(
      screen.getByText('Spela mot en kompis på samma skärm. Ni turas om att flytta.'),
    ).toBeInTheDocument();
  });

  it('lets the child pick Black, and hides the colour for a game for two', async () => {
    setup();
    await userEvent.click(radio('Svart'));
    expect(radio('Svart')).toBeChecked();
    await userEvent.click(radio(/^En kompis/));
    expect(sides()).not.toBeInTheDocument();
    await userEvent.click(radio(/^Lejon/));
    expect(sides()).toBeInTheDocument();
    expect(radio('Svart')).toBeChecked(); // still remembered
  });
});

describe('SetupScreen: starting', () => {
  it('Starta against an animal starts the game with the child on the chosen side and goes to the board', async () => {
    setup();
    await userEvent.click(radio(/^Räv/));
    await userEvent.click(radio('Svart'));
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(screen.getByText('Brädet')).toBeInTheDocument();
    const game = useGame.getState();
    expect(game.started).toBe(true);
    expect(game.opponent).toEqual({ level: 3, plays: 'white' });
    expect(game.orientation).toBe('black');
  });

  it('Starta with a friend starts a game for two', async () => {
    setup();
    await userEvent.click(radio(/^En kompis/));
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(screen.getByText('Brädet')).toBeInTheDocument();
    expect(useGame.getState().started).toBe(true);
    expect(useGame.getState().opponent).toBeNull();
  });

  it('Starta replaces a game that was under way', async () => {
    useGame.getState().newGame();
    useGame.getState().tryMove('e2', 'e4');
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(useGame.getState().moves).toHaveLength(0);
  });
});

describe('SetupScreen: remembering', () => {
  it('saves the choice when the game starts, colour included', async () => {
    setup();
    await userEvent.click(radio(/^Björn/));
    await userEvent.click(radio('Svart'));
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(loadPlayPrefs()).toEqual({ opponent: 4, color: 'black' });
  });

  it('keeps the colour for next time when the last game was against a friend', async () => {
    savePlayPrefs({ opponent: 2, color: 'black' });
    setup();
    await userEvent.click(radio(/^En kompis/));
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(loadPlayPrefs()).toEqual({ opponent: 'friend', color: 'black' });
  });

  it('preselects what was chosen last time', () => {
    savePlayPrefs({ opponent: 5, color: 'black' });
    setup();
    expect(radio(/^Lejon/)).toBeChecked();
    expect(radio('Svart')).toBeChecked();
    expect(screen.getByText('Lejonet är skogens bästa spelare. Vågar du?')).toBeInTheDocument();
  });

  it('preselects a game for two, with no colour shown', () => {
    savePlayPrefs({ opponent: 'friend', color: 'white' });
    setup();
    expect(radio(/^En kompis/)).toBeChecked();
    expect(sides()).not.toBeInTheDocument();
  });
});

describe('SetupScreen: coming from the result screen', () => {
  it('has the suggested animal chosen instead of the remembered one, and keeps the colour', () => {
    savePlayPrefs({ opponent: 2, color: 'black' });
    setup({ opponent: 4 });
    expect(radio(/^Björn/)).toBeChecked();
    expect(radio('Svart')).toBeChecked();
  });

  it('remembers nothing until Starta is pressed', () => {
    savePlayPrefs({ opponent: 2, color: 'white' });
    setup({ opponent: 4 });
    expect(loadPlayPrefs()).toEqual({ opponent: 2, color: 'white' });
  });

  it('ignores a suggestion that is not an animal', () => {
    savePlayPrefs({ opponent: 2, color: 'white' });
    setup({ opponent: 9 });
    expect(radio(/^Kanin/)).toBeChecked();
  });
});

describe('SetupScreen: moving around', () => {
  it('has a back arrow that goes to the start page', async () => {
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Tillbaka' }));
    expect(screen.getByText('Startsidan')).toBeInTheDocument();
  });
});

describe('SetupScreen: radio groups by keyboard', () => {
  it('only the chosen radio can be tabbed to', () => {
    setup();
    const tabbable = within(opponents())
      .getAllByRole('radio')
      .filter((r) => r.tabIndex === 0);
    expect(tabbable).toEqual([radio(/^Mus/)]);
  });

  it('the arrow keys move the choice and the focus, and wrap round', async () => {
    setup();
    radio(/^Mus/).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(radio(/^Kanin/)).toBeChecked();
    expect(radio(/^Kanin/)).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    expect(radio(/^Räv/)).toBeChecked();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    expect(radio(/^Mus/)).toBeChecked();
    await userEvent.keyboard('{ArrowLeft}');
    expect(radio(/^En kompis/)).toBeChecked(); // wrapped round to the last
    expect(radio(/^En kompis/)).toHaveFocus();
  });

  it('the Tab stop follows the choice', async () => {
    setup();
    radio(/^Mus/).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(radio(/^Kanin/).tabIndex).toBe(0);
    expect(radio(/^Mus/).tabIndex).toBe(-1);
  });

  it('leaves arrows with a modifier to the browser (Alt+Left is Back)', async () => {
    setup();
    radio(/^Mus/).focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await userEvent.keyboard('{Meta>}{ArrowLeft}{/Meta}');
    expect(radio(/^Mus/)).toBeChecked();
    expect(radio(/^Mus/)).toHaveFocus();
  });

  it('works the same in the colour group', async () => {
    setup();
    radio('Vit').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(radio('Svart')).toBeChecked();
    expect(radio('Svart')).toHaveFocus();
  });

  it('Enter on Starta works from the keyboard', async () => {
    setup();
    screen.getByRole('button', { name: 'Starta' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByText('Brädet')).toBeInTheDocument();
  });
});

describe('SetupScreen: Ugglan hjälper mig', () => {
  it('is a switch with a short explanation, off to begin with', () => {
    setup();
    expect(owlSwitch()).not.toBeChecked();
    expect(owlSwitch()).toHaveAccessibleDescription('Tips och ledtrådar från ugglan under partiet');
    expect(screen.queryByText(/beröm/i)).not.toBeInTheDocument();
  });

  it('is big enough to tap and flips on a click and with the keyboard', async () => {
    setup();
    await userEvent.click(owlSwitch());
    expect(owlSwitch()).toBeChecked();
    owlSwitch().focus();
    await userEvent.keyboard(' ');
    expect(owlSwitch()).not.toBeChecked();
    await userEvent.keyboard('{Enter}');
    expect(owlSwitch()).toBeChecked();
  });

  it('turns the owl on for the game when Starta is pressed', async () => {
    setup();
    await userEvent.click(owlSwitch());
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(useGame.getState().owlHelps).toBe(true);
    expect(useGame.getState().opponent).toEqual({ level: 1, plays: 'black' });
  });

  it('leaves the owl off for the game when the switch is off', async () => {
    useGame.getState().newGame(null, { owlHelps: true });
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(useGame.getState().owlHelps).toBe(false);
  });

  it('is not there in a game for two, and the game is then without help', async () => {
    setup();
    await userEvent.click(owlSwitch());
    await userEvent.click(radio(/^En kompis/));
    expect(screen.queryByRole('switch')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(useGame.getState().owlHelps).toBe(false);
    expect(useGame.getState().opponent).toBeNull();
  });

  it('is still on when the child goes back to an animal', async () => {
    setup();
    await userEvent.click(owlSwitch());
    await userEvent.click(radio(/^En kompis/));
    await userEvent.click(radio(/^Räv/));
    expect(owlSwitch()).toBeChecked();
  });

  it('remembers the choice for this profile when the game starts, even if the game is for two', async () => {
    useProfiles.setState({
      status: 'ready',
      profiles: [{ id: 5, name: 'Astrid', animal: 'katt', createdAt: 1 }],
      activeId: 5,
    });
    setup();
    await userEvent.click(owlSwitch());
    await userEvent.click(radio(/^En kompis/));
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(remembered.get(5)).toBe(true);
  });

  it('comes back as it was for each profile, and the profiles do not share it', async () => {
    const profiles = [
      { id: 5, name: 'Astrid', animal: 'katt', createdAt: 1 },
      { id: 6, name: 'Olle', animal: 'groda', createdAt: 2 },
    ];
    remembered.set(5, true);
    useProfiles.setState({ status: 'ready', profiles, activeId: 5 });
    setup();
    await waitFor(() => expect(owlSwitch()).toBeChecked());
    cleanup();

    useProfiles.setState({ activeId: 6 });
    setup();
    // Give a wrong answer the time to arrive.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(owlSwitch()).not.toBeChecked();
  });

  it('remembers it on the device when nobody is chosen', async () => {
    useProfiles.setState({ status: 'ready', profiles: [], activeId: null });
    setup();
    await userEvent.click(owlSwitch());
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(remembered.get(null)).toBe(true);
  });

  it('does not overwrite a remembered yes with the default before it has been read', async () => {
    remembered.set(null, true);
    useProfiles.setState({ status: 'ready', profiles: [], activeId: null });
    setup();
    await waitFor(() => expect(owlSwitch()).toBeChecked());
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(useGame.getState().owlHelps).toBe(true);
  });

  it('keeps what the child pressed when the answer from storage arrives later', async () => {
    let release!: () => void;
    gate.wait = new Promise((resolve) => (release = resolve));
    useProfiles.setState({ status: 'ready', profiles: [], activeId: null });
    setup();
    await userEvent.click(owlSwitch());
    release();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(owlSwitch()).toBeChecked(); // the stored "off" did not undo the press
  });

  it('waits for the stored answer when Starta is pressed before it has arrived', async () => {
    let release!: () => void;
    gate.wait = new Promise((resolve) => (release = resolve));
    remembered.set(null, true);
    useProfiles.setState({ status: 'ready', profiles: [], activeId: null });
    setup();
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(screen.queryByText('Brädet')).not.toBeInTheDocument();
    release();
    await screen.findByText('Brädet');
    expect(useGame.getState().owlHelps).toBe(true);
    expect(remembered.get(null)).toBe(true);
  });

  it('takes the other profile’s stored answer when the profile changes after a press', async () => {
    const profiles = [
      { id: 5, name: 'Astrid', animal: 'katt', createdAt: 1 },
      { id: 6, name: 'Olle', animal: 'groda', createdAt: 2 },
    ];
    remembered.set(5, true);
    remembered.set(6, true);
    useProfiles.setState({ status: 'ready', profiles, activeId: 5 });
    setup();
    await waitFor(() => expect(owlSwitch()).toBeChecked());
    await userEvent.click(owlSwitch());
    expect(owlSwitch()).not.toBeChecked();

    act(() => useProfiles.setState({ activeId: 6 }));
    await waitFor(() => expect(owlSwitch()).toBeChecked());
    await userEvent.click(screen.getByRole('button', { name: 'Starta' }));
    expect(useGame.getState().owlHelps).toBe(true);
  });
});
