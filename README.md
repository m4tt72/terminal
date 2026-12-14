# [M4TT72 | Terminal](https://term.fathi.me)

![CI](https://github.com/m4tt72/terminal/workflows/Test/badge.svg)

A terminal-style website built with Svelte 4, TypeScript, and Tailwind CSS.

![screenshot](/docs/screenshot.png)

## Features

- **Homepage**: a portfolio page built from your `resume.json`, with a live macOS-style terminal window on it (close, minimize to the dock, full screen)
- **Full-screen terminal** at `/terminal`; Esc shrinks it back to the homepage window
- **Site-wide themes**: `theme set <name>` repaints the whole page from the terminal theme; the light/dark button brings back the default design
- **Theme Switching**: Multiple built-in themes with easy switching
- **Todo List**: Manage tasks with add, list, complete, and remove commands
- **Calculator**: `calc` for safe arithmetic expressions (no `eval`)
- **Unit Conversion**: `convert` between length, mass, temperature, and data sizes
- **Weather**: Check weather for any city using wttr.in
- **Command History**: Navigate through previous commands with arrow keys
- **Auto-complete**: Tab completion for commands
- **URL Fetching**: Make HTTP requests with curl-like functionality
- **Keyboard Shortcuts**: Ctrl+L to clear screen, arrow keys for history
- **Responsive Design**: Works on desktop and mobile devices

## Tech Stack

- **Framework**: Svelte 4
- **Language**: TypeScript
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **Testing**: Vitest (unit/components), Playwright (E2E)
- **Coverage**: 85%+ code coverage
- **Node Version**: >=18.17.0

## Quick Start

### Using Docker (recommended)

```bash
docker run -d --name terminal -p 3000:3000 ghcr.io/m4tt72/terminal
```

### Using npm

1. Install dependencies:

```bash
npm install
```

2. Run the development server:

```bash
npm run dev
```

3. Open your browser to `http://localhost:3000`

## Building for Production

```bash
npm run build
```

The built files will be in the `dist/` directory.

Preview the production build:

```bash
npm run preview
```

## Testing

Run all tests:

```bash
npm run test:all
```

Run unit tests with coverage:

```bash
npm run test:coverage
```

Run tests in watch mode:

```bash
npm run test:watch
```

Run tests with UI:

```bash
npm run test:ui
```

Run E2E tests:

```bash
npm run test:e2e
```

Run E2E tests with UI:

```bash
npm run test:e2e:ui
```

Run a single test:

```bash
# Unit/component
vitest run [filename]

# E2E
npx playwright test [filename]
```

## Themes

![themes](/docs/screenshot.gif)

[Here's](/docs/themes) a list of available themes.

Switch themes using the `theme` command:

```bash
theme ls           # List all themes
theme set gruvboxdark  # Set a specific theme
```

## Use your own resume data

Commands that talk about you read a [JSON Resume](https://jsonresume.org/schema) document.
The homepage and the terminal both read `resume.json` in the project root. It ships with sample data ("Jane Doe"): replace it with your own document and the whole site follows.

The terminal commands can also load a document from elsewhere. Point `resumeUrl` in `config.json` at it:

```json
{
  "resumeUrl": "https://gist.githubusercontent.com/<user>/<gist-id>/raw/resume.json"
}
```

- **GitHub Gist**: create a gist named `resume.json` and use its raw URL (drop the commit hash from the URL to always get the latest revision). This is also what the [JSON Resume registry](https://jsonresume.org/getting-started) uses.
- **Your own site**: publish `resume.json` next to your website, e.g. `https://you.github.io/resume.json`. The server must allow cross-origin requests (GitHub Pages does).
- **Local file**: the default, `resume.json` in the project root.

Extra fields the homepage understands: `basics.image` (photo), `work[].image` (company logo), `projects[].image` (screenshot), `awards[].icon` (an icon from `public/icons`) and `education[].teaching`. Image paths are relative to `public/`.

For local development you can override the URL without touching `config.json`:

```bash
VITE_RESUME_URL=http://localhost:8080/resume.json npm run dev
```

The document is fetched once per page load. If it can't be loaded, the bundled example is used instead.

## Homepage settings

The homepage is on by default. Set `"homepage": false` in `config.json` to keep the plain full-screen terminal on every address, as before.

The `site` block in `config.json` holds the homepage copy and the terminal window's setup:

| Key | What it does |
| --- | --- |
| `owner` | Name in the top bar, and who types the terminal intro |
| `lead` | Line under your name |
| `socials` | Which `resume.json` profiles get an icon in the hero |
| `highlights` | The four facts under the hero |
| `contact` | Heading and line in the contact box |
| `themes` | Terminal themes that match the light and dark designs |
| `intro` | Lines the homepage terminal types on first load |
| `chips` | Buttons under the homepage terminal |
| `miniCommands` | Commands the homepage terminal runs itself; anything else opens the full terminal |

## Available Commands

Type `help` to see all available commands.

## Version

Current version: 3.5.0

## License

MIT License - see [LICENSE](LICENSE) for details

## Contributing

We welcome contributions! Please read [AGENTS.md](AGENTS.md) for development guidelines.

### Development Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Run tests (`npm run test:all`)
5. Commit your changes (pre-commit hooks will run tests automatically)
6. Push to your fork
7. Open a Pull Request

### Guidelines

- Write tests for new features
- Maintain 85%+ code coverage
- Follow the existing code style
- Update documentation as needed

## Important Note

This is the Svelte 4 version of [m4tt72/terminal](https://github.com/m4tt72/terminal).

The old React version is available on the [v2 branch](https://github.com/m4tt72/terminal/tree/v2) and is no longer maintained.

## Star History

[![Star History Chart](https://api.star-history.com/svg?repos=m4tt72/terminal&type=Date)](https://star-history.com/#m4tt72/terminal&Date)
