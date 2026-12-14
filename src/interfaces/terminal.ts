// How a terminal is hosted. The full-page terminal uses the defaults; the homepage embeds a small one.
export interface TerminalContext {
  embedded: boolean;
  // Commands the embedded terminal runs itself; anything else offers the full terminal.
  allow: string[] | null;
  expand: (command?: string) => void;
  scrollToEnd: () => void;
}
