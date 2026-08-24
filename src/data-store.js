export const DEFAULT_BOOK_TITLE = 'RecipeBook';

export function normalizeBookTitle(value) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed || DEFAULT_BOOK_TITLE;
}

export function seedData() {
  return [
    {
      id: uid(),
      title: 'Overview',
      children: [],
      content: `# GitBook CLI

GitBook CLI helps you build, serve, and publish documentation from your project.

- Use the CLI to generate a GitBook site
- Preview local changes quickly
- Publish your book when ready

> This example nav mirrors a GitBook CLI documentation structure.`
    },
    {
      id: uid(),
      title: 'Getting Started',
      children: [
        {
          id: uid(),
          title: 'Installation',
          children: [],
          content: `## Installation\n\nInstall the CLI using npm:\n\n\`\`\`bash\nnpm install -g gitbook-cli\n\`\`\``
        },
        {
          id: uid(),
          title: 'Configuration',
          children: [],
          content: `## Configuration\n\nConfigure the book using a \`book.json\` file and set your preferred output settings.`
        },
        {
          id: uid(),
          title: 'Quick Start',
          children: [],
          content: `## Quick Start\n\nRun the CLI in your documentation folder to build and preview the site locally.`
        }
      ],
      content: `# Getting Started\n\nThis section covers the basic setup and first steps for GitBook CLI.`
    },
    {
      id: uid(),
      title: 'Commands',
      children: [
        {
          id: uid(),
          title: 'build',
          children: [],
          content: `## build\n\nGenerate the static output for your GitBook project.`
        },
        {
          id: uid(),
          title: 'serve',
          children: [],
          content: `## serve\n\nRun a local preview server with hot reload during authoring.`
        },
        {
          id: uid(),
          title: 'install',
          children: [],
          content: `## install\n\nInstall plugins and dependencies for the current GitBook project.`
        }
      ],
      content: `# Commands\n\nUse the command set below to build, serve, and manage documentation projects.`
    }
  ];
}

export function uid() {
  return 'p_' + Math.random().toString(36).slice(2, 10);
}

export function normalizeDocumentState(raw = {}) {
  const pages = Array.isArray(raw.pages) && raw.pages.length > 0 ? raw.pages : seedData();
  const activeId = raw.activeId || pages[0]?.id || null;
  const bookTitle = normalizeBookTitle(raw.bookTitle);

  return {
    pages,
    activeId,
    bookTitle
  };
}
