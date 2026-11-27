import { router } from 'expo-router';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, View } from 'react-native';

import { IconButton, Row, T } from '@/components/ui';
import { evaluateExpression } from '@/lib/calculator';
import { colors, radius, space } from '@/lib/theme';

const operators = '+-*/';
const keys = [
  ['7', '8', '9', '/'],
  ['4', '5', '6', '*'],
  ['1', '2', '3', '-'],
  ['0', '.', '=', '+'],
];
const symbols: Record<string, string> = { '/': '÷', '*': '×', '-': '−' };
const labels: Record<string, string> = {
  '/': 'Divide', '*': 'Multiply', '-': 'Subtract', '+': 'Add', '.': 'Decimal point', '=': 'Equals',
};

export function CalculatorButton() {
  return (
    <IconButton icon="calculator-outline" label="Calculator" color={colors.textMuted} onPress={() => {
      Keyboard.dismiss();
      router.navigate('/calculator');
    }} />
  );
}

export function Calculator() {
  const [expression, setExpression] = useState('');
  const [answer, setAnswer] = useState<number | null>(null);
  const [error, setError] = useState('');

  const clear = () => {
    setExpression('');
    setAnswer(null);
    setError('');
  };

  const press = (key: string) => {
    setError('');
    if (key === '=') {
      if (!expression || answer !== null) return;
      try {
        setAnswer(evaluateExpression(expression));
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Invalid calculation');
      }
      return;
    }

    const isOperator = operators.includes(key);
    const current = answer === null ? expression : isOperator ? String(answer) : '';
    let next: string;
    if (isOperator) {
      if (!current || current === '-') {
        next = key === '-' ? '-' : current;
      } else {
        next = current.replace(/[+*/-]$/, '') + key;
      }
    } else if (key === '.') {
      const lastNumber = current.match(/[\d.]+$/)?.[0] ?? '';
      if (lastNumber.includes('.')) return;
      next = current + (lastNumber ? '.' : '0.');
    } else {
      next = current + key;
    }

    if (next.length > 120) return;
    setExpression(next);
    setAnswer(null);
  };

  const display = (value: string) => value.replace(/[*/-]/g, (symbol) => symbols[symbol]);
  const rounded = answer === null ? null : Number(answer.toPrecision(15));
  const readout = answer === null ? expression || '0' : String(Number.isFinite(rounded) ? rounded : answer);

  return (
    <View style={styles.body}>
      <View style={styles.display}>
        {answer !== null ? <T variant="muted" style={styles.readout} numberOfLines={1} ellipsizeMode="head">{display(expression)} =</T> : null}
        <T
          accessibilityLiveRegion="polite"
          style={[styles.readout, styles.value, error ? styles.error : undefined]}
          numberOfLines={1}
          ellipsizeMode="head"
          adjustsFontSizeToFit
        >
          {error || display(readout)}
        </T>
      </View>
      <Row style={styles.controls}>
        <Pressable accessibilityRole="button" onPress={clear} style={styles.clear}>
          <T>Clear</T>
        </Pressable>
        <IconButton icon="backspace-outline" label="Delete last digit or operator" onPress={() => {
          setError('');
          setAnswer(null);
          setExpression((value) => value.slice(0, -1));
        }} />
      </Row>
      {keys.map((row) => (
        <Row key={row[0]}>
          {row.map((key) => (
            <Pressable
              key={key}
              accessibilityRole="button"
              accessibilityLabel={labels[key] ?? key}
              onPress={() => press(key)}
              style={({ pressed }) => [styles.key, key === '=' && styles.equals, pressed && styles.pressed]}
            >
              <T style={[styles.keyText, key === '=' && styles.equalsText]}>{symbols[key] ?? key}</T>
            </Pressable>
          ))}
        </Row>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { width: '100%', maxWidth: 400, alignSelf: 'center', gap: space.sm },
  display: { backgroundColor: colors.surface, borderRadius: radius.md, padding: space.md, minHeight: 84, justifyContent: 'flex-end' },
  readout: { textAlign: 'right', fontVariant: ['tabular-nums'] },
  value: { fontSize: 32, fontWeight: '700' },
  error: { color: colors.danger, fontSize: 18 },
  controls: { justifyContent: 'space-between' },
  clear: { minHeight: 44, justifyContent: 'center', paddingHorizontal: space.md },
  key: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceHigh, borderRadius: radius.md },
  keyText: { fontSize: 24, fontWeight: '600' },
  equals: { backgroundColor: colors.primary },
  equalsText: { color: colors.onPrimary },
  pressed: { opacity: 0.7 },
});
