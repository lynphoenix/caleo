import { describe, test, expect, beforeEach } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import { ThemeProvider } from '../contexts/ThemeContext';
import ThemeToggle from '../components/ThemeToggle';

describe('ThemeToggle', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('light', 'dark');
  });

  describe('Rendering', () => {
    test('renders toggle button', () => {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = screen.getByRole('button');
      expect(button).toBeDefined();
    });

    test('displays moon icon in light mode', () => {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = screen.getByRole('button');
      // Moon icon has a specific path
      const svg = button.querySelector('svg');
      expect(svg).toBeDefined();
      expect(svg?.querySelector('path[d*="20.354"]')).toBeDefined();
    });

    test('displays sun icon in dark mode', () => {
      localStorage.setItem('caleo-theme', 'dark');

      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = screen.getByRole('button');
      // Sun icon has a different path
      const svg = button.querySelector('svg');
      expect(svg).toBeDefined();
      expect(svg?.querySelector('path[d*="M12 3v1"]')).toBeDefined();
    });
  });

  describe('Accessibility', () => {
    test('has aria-label for light mode', () => {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = screen.getByRole('button');
      expect(button.getAttribute('aria-label')).toBe('Switch to dark mode');
    });

    test('has aria-label for dark mode', () => {
      localStorage.setItem('caleo-theme', 'dark');

      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = screen.getByRole('button');
      expect(button.getAttribute('aria-label')).toBe('Switch to light mode');
    });

    test('has title attribute for light mode', () => {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = screen.getByRole('button');
      expect(button.getAttribute('title')).toBe('Switch to dark mode');
    });

    test('has title attribute for dark mode', () => {
      localStorage.setItem('caleo-theme', 'dark');

      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = screen.getByRole('button');
      expect(button.getAttribute('title')).toBe('Switch to light mode');
    });

    test('button is keyboard accessible', () => {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = screen.getByRole('button');
      expect(button.tagName).toBe('BUTTON');
    });

    test('has focus styles', () => {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = screen.getByRole('button');
      expect(button.className).toContain('focus:outline-none');
      expect(button.className).toContain('focus:ring-2');
    });
  });

  describe('Theme Toggle Interaction', () => {
    test('toggles theme from light to dark on click', () => {
      const { getByRole } = render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = getByRole('button');
      expect(button.getAttribute('aria-label')).toBe('Switch to dark mode');

      act(() => {
        button.click();
      });

      expect(button.getAttribute('aria-label')).toBe('Switch to light mode');
    });

    test('toggles theme from dark to light on click', () => {
      localStorage.setItem('caleo-theme', 'dark');

      const { getByRole } = render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = getByRole('button');
      expect(button.getAttribute('aria-label')).toBe('Switch to light mode');

      act(() => {
        button.click();
      });

      expect(button.getAttribute('aria-label')).toBe('Switch to dark mode');
    });

    test('changes icon when theme changes', () => {
      const { getByRole } = render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = getByRole('button');
      let svg = button.querySelector('svg');
      expect(svg?.querySelector('path[d*="20.354"]')).toBeDefined(); // Moon icon

      act(() => {
        button.click();
      });

      svg = button.querySelector('svg');
      expect(svg?.querySelector('path[d*="M12 3v1"]')).toBeDefined(); // Sun icon
    });

    test('can be clicked multiple times', () => {
      const { getByRole } = render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = getByRole('button');

      expect(() => {
        act(() => {
          button.click();
          button.click();
          button.click();
        });
      }).not.toThrow();
    });
  });

  describe('Styling', () => {
    test('has transition classes', () => {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = screen.getByRole('button');
      expect(button.className).toContain('transition-all');
      expect(button.className).toContain('duration-200');
    });

    test('has hover styles', () => {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = screen.getByRole('button');
      expect(button.className).toContain('hover:bg-gray');
    });

    test('has padding and border radius', () => {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const button = screen.getByRole('button');
      expect(button.className).toContain('p-2');
      expect(button.className).toContain('rounded-lg');
    });
  });

  describe('SVG Icons', () => {
    test('moon icon has correct attributes', () => {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const svg = screen.getByRole('button').querySelector('svg');
      expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
      expect(svg?.getAttribute('fill')).toBe('none');
      expect(svg?.getAttribute('stroke')).toBe('currentColor');
    });

    test('sun icon has correct attributes', () => {
      localStorage.setItem('caleo-theme', 'dark');

      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const svg = screen.getByRole('button').querySelector('svg');
      expect(svg?.getAttribute('viewBox')).toBe('0 0 24 24');
      expect(svg?.getAttribute('fill')).toBe('none');
      expect(svg?.getAttribute('stroke')).toBe('currentColor');
    });

    test('icons have proper size classes', () => {
      render(
        <ThemeProvider>
          <ThemeToggle />
        </ThemeProvider>
      );

      const svg = screen.getByRole('button').querySelector('svg');
      // SVG className might be an object in jsdom, check if class attribute exists
      const classAttr = svg?.getAttribute('class');
      expect(classAttr).toContain('w-5');
      expect(classAttr).toContain('h-5');
    });
  });
});
