export function evaluateExpression(expression: string): number {
  const operand = /-?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/y;
  let total = 0;
  let term = 0;
  let operator = '+';
  let index = 0;

  while (true) {
    operand.lastIndex = index;
    const match = operand.exec(expression);
    if (!match) throw new Error('Enter a complete calculation');

    const value = Number(match[0]);
    switch (operator) {
      case '*':
        term *= value;
        break;
      case '/':
        if (value === 0) throw new Error('Cannot divide by zero');
        term /= value;
        break;
      default:
        // Finish the previous term before starting another addition or subtraction.
        total += term;
        term = operator === '-' ? -value : value;
    }

    index = operand.lastIndex;
    if (index === expression.length) break;

    operator = expression[index++];
    if (!'+-*/'.includes(operator)) throw new Error('Invalid calculation');
  }

  const result = total + term;
  if (!Number.isFinite(result)) throw new Error('Result is out of range');
  return result;
}
