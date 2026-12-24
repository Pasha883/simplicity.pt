export const iconSize = 32;

// На входе доля покрытия от 0 до 1. На выходе строго два значения и целые координаты.
// Этот же проход выполняется для вручную исправленных масок из pixel-icons.ts.
export function pixelateIcon(coverage: number[], threshold = 0.5) {
  const size = iconSize;
  if (coverage.length !== size * size || !(threshold > 0 && threshold <= 1)) {
    throw new Error('Проверь сетку и порог иконки');
  }
  const pixels = coverage.map(value => value >= threshold);
  const rows: string[] = [];
  for (let y = 0; y < size; y++) {
    let line = '';
    for (let x = 0; x < size; x++) {
      let count = 0;
      for (let v = Math.max(y - 1, 0); v <= Math.min(y + 1, size - 1); v++) {
        for (let u = Math.max(x - 1, 0); u <= Math.min(x + 1, size - 1); u++) {
          if (pixels[v * size + u]) count++;
        }
      }
      // У одиночной точки в окне 3 × 3 есть только она сама. Просветы сохраняем.
      line += pixels[y * size + x] && count > 1 ? '#' : '.';
    }
    rows.push(line);
  }
  if (!rows.some(line => line.includes('#'))) throw new Error('Пустая иконка');
  return rows;
}
