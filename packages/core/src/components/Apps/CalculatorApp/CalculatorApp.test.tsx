// @vitest-environment jsdom
import '../../../test/__mocks__/jsdom-setup';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { renderWithMantine as wrapper } from '../../../test/Utils/renderWithMantine';

const { default: CalculatorApp } = await import('./CalculatorApp');

describe('CalculatorApp', () => {
  it('should render the display', () => {
    render(<CalculatorApp />, { wrapper });
    expect(screen.getByTestId('calculator-display')).toBeInTheDocument();
  });

  it('should display 0 by default', () => {
    render(<CalculatorApp />, { wrapper });
    expect(screen.getByTestId('calculator-display')).toHaveTextContent('0');
  });

  it('should render all digit buttons', () => {
    render(<CalculatorApp />, { wrapper });
    for (let i = 0; i <= 9; i++) {
      expect(screen.getByTestId(`btn-${i}`)).toBeInTheDocument();
    }
  });

  it('should render operation buttons', () => {
    render(<CalculatorApp />, { wrapper });
    expect(screen.getByTestId('btn-add')).toBeInTheDocument();
    expect(screen.getByTestId('btn-subtract')).toBeInTheDocument();
    expect(screen.getByTestId('btn-multiply')).toBeInTheDocument();
    expect(screen.getByTestId('btn-divide')).toBeInTheDocument();
  });

  it('should render Clear button', () => {
    render(<CalculatorApp />, { wrapper });
    expect(screen.getByTestId('btn-clear')).toBeInTheDocument();
  });

  it('should render equals button', () => {
    render(<CalculatorApp />, { wrapper });
    expect(screen.getByTestId('btn-equals')).toBeInTheDocument();
  });

  it('should append digits when clicked', () => {
    render(<CalculatorApp />, { wrapper });
    fireEvent.click(screen.getByTestId('btn-1'));
    fireEvent.click(screen.getByTestId('btn-2'));
    fireEvent.click(screen.getByTestId('btn-3'));
    expect(screen.getByTestId('calculator-display')).toHaveTextContent('123');
  });

  it('should perform addition', () => {
    render(<CalculatorApp />, { wrapper });
    fireEvent.click(screen.getByTestId('btn-2'));
    fireEvent.click(screen.getByTestId('btn-add'));
    fireEvent.click(screen.getByTestId('btn-3'));
    fireEvent.click(screen.getByTestId('btn-equals'));
    expect(screen.getByTestId('calculator-display')).toHaveTextContent('5');
  });

  it('should perform subtraction', () => {
    render(<CalculatorApp />, { wrapper });
    fireEvent.click(screen.getByTestId('btn-9'));
    fireEvent.click(screen.getByTestId('btn-subtract'));
    fireEvent.click(screen.getByTestId('btn-4'));
    fireEvent.click(screen.getByTestId('btn-equals'));
    expect(screen.getByTestId('calculator-display')).toHaveTextContent('5');
  });

  it('should perform multiplication', () => {
    render(<CalculatorApp />, { wrapper });
    fireEvent.click(screen.getByTestId('btn-3'));
    fireEvent.click(screen.getByTestId('btn-multiply'));
    fireEvent.click(screen.getByTestId('btn-4'));
    fireEvent.click(screen.getByTestId('btn-equals'));
    expect(screen.getByTestId('calculator-display')).toHaveTextContent('12');
  });

  it('should perform division', () => {
    render(<CalculatorApp />, { wrapper });
    fireEvent.click(screen.getByTestId('btn-1'));
    fireEvent.click(screen.getByTestId('btn-0'));
    fireEvent.click(screen.getByTestId('btn-divide'));
    fireEvent.click(screen.getByTestId('btn-2'));
    fireEvent.click(screen.getByTestId('btn-equals'));
    expect(screen.getByTestId('calculator-display')).toHaveTextContent('5');
  });

  it('should clear display and state on Clear', () => {
    render(<CalculatorApp />, { wrapper });
    fireEvent.click(screen.getByTestId('btn-5'));
    fireEvent.click(screen.getByTestId('btn-add'));
    fireEvent.click(screen.getByTestId('btn-3'));
    fireEvent.click(screen.getByTestId('btn-clear'));
    expect(screen.getByTestId('calculator-display')).toHaveTextContent('0');
  });

  it('should handle chained operations', () => {
    render(<CalculatorApp />, { wrapper });
    fireEvent.click(screen.getByTestId('btn-2'));
    fireEvent.click(screen.getByTestId('btn-add'));
    fireEvent.click(screen.getByTestId('btn-3'));
    fireEvent.click(screen.getByTestId('btn-add'));
    fireEvent.click(screen.getByTestId('btn-4'));
    fireEvent.click(screen.getByTestId('btn-equals'));
    expect(screen.getByTestId('calculator-display')).toHaveTextContent('9');
  });

  it('should handle decimal input', () => {
    render(<CalculatorApp />, { wrapper });
    fireEvent.click(screen.getByTestId('btn-1'));
    fireEvent.click(screen.getByTestId('btn-decimal'));
    fireEvent.click(screen.getByTestId('btn-5'));
    expect(screen.getByTestId('calculator-display')).toHaveTextContent('1.5');
  });

  it('should handle division by zero', () => {
    render(<CalculatorApp />, { wrapper });
    fireEvent.click(screen.getByTestId('btn-5'));
    fireEvent.click(screen.getByTestId('btn-divide'));
    fireEvent.click(screen.getByTestId('btn-0'));
    fireEvent.click(screen.getByTestId('btn-equals'));
    expect(screen.getByTestId('calculator-display')).toHaveTextContent('Error');
  });

  it('should handle toggle sign', () => {
    render(<CalculatorApp />, { wrapper });
    fireEvent.click(screen.getByTestId('btn-5'));
    fireEvent.click(screen.getByTestId('btn-toggle-sign'));
    expect(screen.getByTestId('calculator-display')).toHaveTextContent('-5');
  });

  it('should handle percent', () => {
    render(<CalculatorApp />, { wrapper });
    fireEvent.click(screen.getByTestId('btn-2'));
    fireEvent.click(screen.getByTestId('btn-0'));
    fireEvent.click(screen.getByTestId('btn-percent'));
    expect(screen.getByTestId('calculator-display')).toHaveTextContent('0.2');
  });
});
