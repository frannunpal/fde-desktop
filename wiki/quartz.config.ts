import { QuartzConfig } from './quartz/cfg';
import * as Plugin from './quartz/plugins';

// Detect environment: production when CI=true or WIKI_ENV=production
const isProduction = process.env.CI === 'true' || process.env.WIKI_ENV === 'production';

// Quartz adds https:// automatically, so baseUrl should NOT include protocol
const baseUrl = isProduction ? 'frannunpal.github.io/wiki' : 'localhost:5173/wiki';

console.log(
  `[quartz.config.ts] Building with baseUrl: ${baseUrl} (${isProduction ? 'production' : 'development'})`,
);

const config: QuartzConfig = {
  configuration: {
    pageTitle: 'FDE Desktop Wiki',
    pageTitleSuffix: '',
    enableSPA: false,
    enablePopovers: true,
    analytics: null,
    locale: 'en-US',
    baseUrl,
    ignorePatterns: ['private', 'templates', '.obsidian', 'quartz.config.ts'],
    defaultDateType: 'modified',
    theme: {
      fontOrigin: 'googleFonts',
      cdnCaching: true,
      typography: {
        header: 'Inter',
        body: 'Inter',
        code: 'JetBrains Mono',
      },
      colors: {
        lightMode: {
          light: '#ffffff',
          lightgray: '#e5e5e5',
          gray: '#b8b8b8',
          darkgray: '#4e4e4e',
          dark: '#2b2b2b',
          secondary: '#284b63',
          tertiary: '#84a98c',
          highlight: 'rgba(143, 159, 169, 0.15)',
          textHighlight: '#fff23688',
        },
        darkMode: {
          light: '#161618',
          lightgray: '#393639',
          gray: '#646464',
          darkgray: '#d4d4d4',
          dark: '#ebebec',
          secondary: '#7b97aa',
          tertiary: '#84a98c',
          highlight: 'rgba(143, 159, 169, 0.15)',
          textHighlight: '#b3aa0288',
        },
      },
    },
  },
  plugins: {
    transformers: [
      Plugin.FrontMatter(),
      Plugin.CreatedModifiedDate({ priority: ['frontmatter', 'filesystem'] }),
      Plugin.SyntaxHighlighting({
        theme: { light: 'github-light', dark: 'github-dark' },
        keepBackground: false,
      }),
      Plugin.ObsidianFlavoredMarkdown({ enableInHtmlEmbed: false }),
      Plugin.GitHubFlavoredMarkdown(),
      Plugin.TableOfContents(),
      Plugin.CrawlLinks({ markdownLinkResolution: 'shortest' }),
      Plugin.Description(),
      Plugin.Latex({ renderEngine: 'katex' }),
    ],
    filters: [Plugin.RemoveDrafts()],
    emitters: [
      Plugin.AliasRedirects(),
      Plugin.ComponentResources(),
      Plugin.ContentPage(),
      Plugin.FolderPage(),
      Plugin.TagPage(),
      Plugin.ContentIndex({ enableSiteMap: true, enableRSS: true }),
      Plugin.Assets(),
      Plugin.Static(),
      Plugin.NotFoundPage(),
    ],
  },
};

export default config;
