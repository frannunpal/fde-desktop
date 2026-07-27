import { type FC, useState, useCallback } from 'react';
import type { WindowContentProps } from '../../../interfaces/IWindowContentProps';
import classes from './CalculatorApp.module.css';

type Operation = '+' | '-' | '×' | '÷' | null;

const calculate = (a: number, b: number, op: Operation): number => {
  switch (op) {
    case '+':
      return a + b;
    case '-':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      return b !== 0 ? a / b : NaN;
    default:
      return b;
  }
};

const formatDisplay = (value: string): string => {
  // Limit display length to avoid overflow
  if (value.length > 14) {
    const num = Number(value);
    if (isNaN(num)) return 'Error';
    return num.toExponential(6);
  }
  return value;
};

const CalculatorApp: FC<WindowContentProps> = () => {
  const [display, setDisplay] = useState('0');
  const [previousValue, setPreviousValue] = useState<number | null>(null);
  const [operation, setOperation] = useState<Operation>(null);
  const [shouldResetDisplay, setShouldResetDisplay] = useState(false);

  const handleNumber = useCallback(
    (num: string) => {
      setDisplay(prev => {
        if (shouldResetDisplay) {
          setShouldResetDisplay(false);
          return num;
        }
        if (prev === '0' && num !== '.') return num;
        if (prev.includes('.') && num === '.') return prev;
        if (prev.length >= 14) return prev;
        return prev + num;
      });
    },
    [shouldResetDisplay],
  );

  const handleOperation = useCallback(
    (op: Operation) => {
      const current = parseFloat(display);
      if (isNaN(current)) return;

      if (previousValue !== null && operation && !shouldResetDisplay) {
        const result = calculate(previousValue, current, operation);
        const resultStr = isNaN(result) ? 'Error' : String(result);
        setDisplay(formatDisplay(resultStr));
        setPreviousValue(isNaN(result) ? null : result);
      } else {
        setPreviousValue(current);
      }

      setOperation(op);
      setShouldResetDisplay(true);
    },
    [display, previousValue, operation, shouldResetDisplay],
  );

  const handleEquals = useCallback(() => {
    const current = parseFloat(display);
    if (isNaN(current) || previousValue === null || !operation) return;

    const result = calculate(previousValue, current, operation);
    const resultStr = isNaN(result) ? 'Error' : String(result);
    setDisplay(formatDisplay(resultStr));
    setPreviousValue(null);
    setOperation(null);
    setShouldResetDisplay(true);
  }, [display, previousValue, operation]);

  const handleClear = useCallback(() => {
    setDisplay('0');
    setPreviousValue(null);
    setOperation(null);
    setShouldResetDisplay(false);
  }, []);

  const handleDecimal = useCallback(() => {
    handleNumber('.');
  }, [handleNumber]);

  const handlePercent = useCallback(() => {
    const current = parseFloat(display);
    if (isNaN(current)) return;
    setDisplay(String(current / 100));
  }, [display]);

  const handleToggleSign = useCallback(() => {
    const current = parseFloat(display);
    if (isNaN(current)) return;
    setDisplay(String(-current));
  }, [display]);

  return (
    <div className={classes.container}>
      <div className={classes.display} data-testid="calculator-display">
        <span className={classes.displayText}>{formatDisplay(display)}</span>
      </div>
      <div className={classes.grid}>
        <button className={classes.btnSecondary} onClick={handleClear} data-testid="btn-clear">
          C
        </button>
        <button
          className={classes.btnSecondary}
          onClick={handleToggleSign}
          data-testid="btn-toggle-sign"
        >
          ±
        </button>
        <button className={classes.btnSecondary} onClick={handlePercent} data-testid="btn-percent">
          %
        </button>
        <button
          className={classes.btnOperator}
          onClick={() => handleOperation('÷')}
          data-testid="btn-divide"
        >
          ÷
        </button>

        <button className={classes.btnNumber} onClick={() => handleNumber('7')} data-testid="btn-7">
          7
        </button>
        <button className={classes.btnNumber} onClick={() => handleNumber('8')} data-testid="btn-8">
          8
        </button>
        <button className={classes.btnNumber} onClick={() => handleNumber('9')} data-testid="btn-9">
          9
        </button>
        <button
          className={classes.btnOperator}
          onClick={() => handleOperation('×')}
          data-testid="btn-multiply"
        >
          ×
        </button>

        <button className={classes.btnNumber} onClick={() => handleNumber('4')} data-testid="btn-4">
          4
        </button>
        <button className={classes.btnNumber} onClick={() => handleNumber('5')} data-testid="btn-5">
          5
        </button>
        <button className={classes.btnNumber} onClick={() => handleNumber('6')} data-testid="btn-6">
          6
        </button>
        <button
          className={classes.btnOperator}
          onClick={() => handleOperation('-')}
          data-testid="btn-subtract"
        >
          −
        </button>

        <button className={classes.btnNumber} onClick={() => handleNumber('1')} data-testid="btn-1">
          1
        </button>
        <button className={classes.btnNumber} onClick={() => handleNumber('2')} data-testid="btn-2">
          2
        </button>
        <button className={classes.btnNumber} onClick={() => handleNumber('3')} data-testid="btn-3">
          3
        </button>
        <button
          className={classes.btnOperator}
          onClick={() => handleOperation('+')}
          data-testid="btn-add"
        >
          +
        </button>

        <button
          className={`${classes.btnNumber} ${classes.btnZero}`}
          onClick={() => handleNumber('0')}
          data-testid="btn-0"
        >
          0
        </button>
        <button className={classes.btnNumber} onClick={handleDecimal} data-testid="btn-decimal">
          .
        </button>
        <button className={classes.btnEquals} onClick={handleEquals} data-testid="btn-equals">
          =
        </button>
      </div>
    </div>
  );
};

export default CalculatorApp;
