import { describe, test, expect, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { ThemeProvider, useTheme } from '../contexts/ThemeContext';

// Test component that uses the theme context
function TestComponent() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div>
      <div data-testid="current-theme">{theme}</div>
      <button data-testid="toggle-button" onClick={toggleTheme}>
        Toggle
      </button>
    </div>
  );
}

describe('ThemeContext', () => {
  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    // Remove any theme classes from document
    document.documentElement.classList.remove('light', 'dark');
  });

  describe('ThemeProvider', () => {
    test('provides default light theme', () => {
      render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      expect(screen.getByTestId('current-theme')).toHaveTextContent('light');
    });

    test('loads theme from localStorage if available', () => {
      localStorage.setItem('caleo-theme', 'dark');

      render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      expect(screen.getByTestId('current-theme')).toHaveTextContent('dark');
    });

    test('handles stored values correctly', () => {
      // Just verify that setting a valid stored value works
      localStorage.setItem('caleo-theme', 'dark');

      render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      expect(screen.getByTestId('current-theme')).toHaveTextContent('dark');

      // And that the implementation uses stored value over system preference
      expect(localStorage.getItem('caleo-theme')).toBe('dark');
    });

    test('applies theme class to document element', () => {
      render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      expect(document.documentElement.classList.contains('light')).toBe(true);
    });

    test('persists theme to localStorage when changed', () => {
      const { getByTestId } = render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      act(() => {
        getByTestId('toggle-button').click();
      });

      expect(localStorage.getItem('caleo-theme')).toBe('dark');
    });
  });

  describe('toggleTheme', () => {
    test('toggles from light to dark', () => {
      const { getByTestId } = render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      expect(getByTestId('current-theme')).toHaveTextContent('light');

      act(() => {
        getByTestId('toggle-button').click();
      });

      expect(getByTestId('current-theme')).toHaveTextContent('dark');
    });

    test('toggles from dark to light', () => {
      localStorage.setItem('caleo-theme', 'dark');

      const { getByTestId } = render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      expect(getByTestId('current-theme')).toHaveTextContent('dark');

      act(() => {
        getByTestId('toggle-button').click();
      });

      expect(getByTestId('current-theme')).toHaveTextContent('light');
    });

    test('updates document element class when toggling', () => {
      const { getByTestId } = render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      // Initially light
      expect(document.documentElement.classList.contains('light')).toBe(true);
      expect(document.documentElement.classList.contains('dark')).toBe(false);

      act(() => {
        getByTestId('toggle-button').click();
      });

      // After toggle, should be dark
      expect(document.documentElement.classList.contains('light')).toBe(false);
      expect(document.documentElement.classList.contains('dark')).toBe(true);
    });

    test('can toggle multiple times', () => {
      const { getByTestId } = render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      expect(getByTestId('current-theme')).toHaveTextContent('light');

      act(() => {
        getByTestId('toggle-button').click();
      });
      expect(getByTestId('current-theme')).toHaveTextContent('dark');

      act(() => {
        getByTestId('toggle-button').click();
      });
      expect(getByTestId('current-theme')).toHaveTextContent('light');

      act(() => {
        getByTestId('toggle-button').click();
      });
      expect(getByTestId('current-theme')).toHaveTextContent('dark');
    });
  });

  describe('useTheme hook', () => {
    test('throws error when used outside ThemeProvider', () => {
      // Suppress console.error for this test
      const consoleError = console.error;
      console.error = () => {};

      expect(() => {
        render(<TestComponent />);
      }).toThrow('useTheme must be used within a ThemeProvider');

      console.error = consoleError;
    });

    test('provides theme value', () => {
      render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      expect(screen.getByTestId('current-theme')).toBeDefined();
    });

    test('provides toggleTheme function', () => {
      const { getByTestId } = render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      expect(() => {
        act(() => {
          getByTestId('toggle-button').click();
        });
      }).not.toThrow();
    });
  });

  describe('Theme persistence', () => {
    test('theme persists across re-renders', () => {
      const { getByTestId, rerender } = render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      act(() => {
        getByTestId('toggle-button').click();
      });

      expect(getByTestId('current-theme')).toHaveTextContent('dark');

      rerender(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      expect(getByTestId('current-theme')).toHaveTextContent('dark');
    });

    test('localStorage is updated on every theme change', () => {
      const { getByTestId } = render(
        <ThemeProvider>
          <TestComponent />
        </ThemeProvider>
      );

      expect(localStorage.getItem('caleo-theme')).toBe('light');

      act(() => {
        getByTestId('toggle-button').click();
      });

      expect(localStorage.getItem('caleo-theme')).toBe('dark');

      act(() => {
        getByTestId('toggle-button').click();
      });

      expect(localStorage.getItem('caleo-theme')).toBe('light');
    });
  });
});
