// Each row contains a trace mark and the corresponding lines in C, Java and Python.
// A null cell skips that language. Count lines here so snippets can evolve independently.
export function listing(rows) {
  const code = {}, marks = {};
  for (const [index, lang] of ['c', 'java', 'py'].entries()) {
    const lines = [];
    for (const row of rows) {
      const [mark] = row;
      const source = row[index + 1];
      if (source == null) continue;
      if (mark) (marks[mark] ??= {})[lang] = lines.length + 1;
      lines.push(...source.split('\n'));
    }
    code[lang] = lines.join('\n');
  }
  return { code, marks };
}
