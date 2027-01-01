// remark-math expects dollar delimiters. Leave Markdown code examples alone.
export function normalizeMath(text: string) {
  return text.replace(
    /```[\s\S]*?```|`[^`\n]*`|\\\[([\s\S]*?)\\\]|\\\((.+?)\\\)/g,
    (original, block, inline) => {
      if (block !== undefined) return "\n\n$$\n" + block.trim() + "\n$$\n\n";
      if (inline !== undefined) return "$" + inline.trim() + "$";
      return original;
    },
  );
}
