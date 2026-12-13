// Build the static blog, sitemap entries and asset links with npm run build.
const { createHash } = require('node:crypto');
const fs = require('fs');
const path = require('path');
const matter = require('gray-matter');
const { Marked } = require('marked');

const SRC = path.join(__dirname, 'posts', 'src');
const OUT = path.join(__dirname, 'posts');
const SITE = 'https://prosodic.net';

const read = file => fs.readFileSync(path.join(__dirname, file), 'utf8');
const index = read('index.html');
const assets = ['style.css', 'print.css', 'script.js', 'tree.js'];
const versions = new Map(assets.map(file => [
  file, createHash('sha256').update(read(file)).digest('hex').slice(0, 10),
]));

function versionAssets(html) {
  return html.replace(/(href|src)="((?:\.\.\/)*)([\w.-]+)\?v=[\w.-]+"/g, (match, attr, prefix, file) =>
    versions.has(file) ? `${attr}="${prefix}${file}?v=${versions.get(file)}"` : match);
}

function formatDate(str) {
  return new Date(str + 'T12:00:00').toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Only expand glossary references in Markdown text. Leave code examples alone.
function renderMarkdown({ slug, terms, _content }) {
  const definitions = new Map(Object.entries(terms).map(([key, value]) => [key.trim().toLowerCase(), value]));
  const markdown = new Marked({
    extensions: [{
      name: 'glossary',
      level: 'inline',
      start: source => source.indexOf('{{'),
      tokenizer(source) {
        const match = /^\{\{([^{}|\n]+?)(?:\|([^{}|\n]+?))?\}\}/.exec(source);
        if (!match) return;
        const [raw, display, key = display] = match;
        const def = definitions.get(key.trim().toLowerCase());
        if (!def) throw new Error(`${slug}: no definition for ${raw}`);
        return { type: 'glossary', raw, display: display.trim(), def };
      },
      renderer({ display, def }) {
        return `<button type="button" class="term" data-def="${escapeHtml(def)}" aria-label="${escapeHtml(display)} — ${escapeHtml(def)}">${escapeHtml(display)}</button>`;
      },
    }],
  });
  return markdown.parse(_content).replace(/<img src="([^"]+)"/g, (match, src) => {
    let size = '';
    if (/^\.\.\/\.\.\/assets\/images\/[\w/-]+\.png$/.test(src)) {
      const image = fs.readFileSync(path.join(OUT, slug, src));
      size = ` width="${image.readUInt32BE(16)}" height="${image.readUInt32BE(20)}"`;
    }
    return `${match}${size} loading="lazy" decoding="async"`;
  });
}

function tagsHtml(tags) {
  if (!tags.length) return '';
  return '<div class="tags">' + tags.map(t => `<span class="tag">${escapeHtml(t)}</span>`).join('') + '</div>';
}

// Keep contact links and section navigation in one place.
const sidebar = index.match(/<aside class="sidebar"[^]*?<\/aside>/)?.[0]
  .replace('href="#me"', 'href="../../"')
  .replaceAll('href="#', 'href="../../#')
  .replace('href="../../#blog"', 'href="../../#blog" aria-current="page"');
if (!sidebar) throw new Error('Missing sidebar in index.html');

function buildPostHtml({ slug, title, date, tags, excerpt, content, prev, next }) {
  const prevHtml = prev
    ? `<a class="navbtn post-nav-btn" href="../${prev.slug}/">&#8592; ${escapeHtml(prev.title)}</a>`
    : `<span class="navbtn post-nav-btn post-nav-btn--empty"></span>`;
  const nextHtml = next
    ? `<a class="navbtn post-nav-btn" href="../${next.slug}/">${escapeHtml(next.title)} &#8594;</a>`
    : `<span class="navbtn post-nav-btn post-nav-btn--empty"></span>`;

  const url = `${SITE}/posts/${slug}/`;
  // The excerpt doubles as the description search engines and link previews show
  const description = excerpt.replace(/^"|"$/g, '');
  // Only posts with code blocks need the syntax highlighter
  const hasCode = content.includes('<pre><code');

  // Keep the name at the top and the side column below the same as the ones in index.html.
  // Here the name is a link back home, and the post title is the page's main heading.
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#0a0a0a" />
    <title>${escapeHtml(title)} — Samuel Lederer</title>
    ${description ? `<meta name="description" content="${escapeHtml(description)}" />` : ''}
    <meta name="author" content="Samuel Lederer" />
    <link rel="canonical" href="${url}" />
    <meta property="og:type" content="article" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    ${description ? `<meta property="og:description" content="${escapeHtml(description)}" />` : ''}
    <link rel="icon" href="../../favicon.svg" type="image/svg+xml" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Quantico:ital,wght@0,400;0,700;1,400;1,700&family=Roboto:ital,wght@0,100..900;1,100..900&family=JetBrains+Mono:wght@400;700&display=swap" rel="stylesheet" />
    <link rel="stylesheet" href="../../style.css?v=auto" />
    <link rel="stylesheet" href="../../print.css?v=auto" media="print" />
    ${hasCode ? '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/atom-one-dark.min.css" />' : ''}
  </head>
  <body>
    <a class="skip-link" href="#content">Skip to article</a>
    <div class="site">
      <header class="top">
        <a href="../../"><img src="../../assets/images/headshot.webp" alt="Samuel Lederer headshot" class="headshot" width="300" height="347" /></a>
        <div>
          <p class="site-name"><a href="../../"><span class="kanji" aria-hidden="true">颯</span>Samuel Lederer</a></p>
          <p class="tagline">If you seek info on me <span>this is a place</span></p>
        </div>
      </header>
      ${sidebar}
      <main id="content" class="page" tabindex="-1">
        <article class="post panel">
          <header class="post-header">
            <div class="post-header-meta">
              <time class="post-date" datetime="${date}">${formatDate(date)}</time>
            </div>
            <h1>${escapeHtml(title)}</h1>
            ${tagsHtml(tags)}
          </header>
          <section class="post-body">
            ${content}
          </section>
          <nav class="entry post-nav" aria-label="Post navigation">
            ${prevHtml}
            <a class="navbtn" href="../../#blog">ALL POSTS</a>
            ${nextHtml}
          </nav>
        </article>
      </main>
    </div>
    <script src="../../script.js?v=auto"></script>
    <script src="../../tree.js?v=auto"></script>
    ${hasCode ? `<script src="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/highlight.min.js"></script>
    <script>window.hljs?.highlightAll();</script>` : ''}
  </body>
</html>`;
}

function readPost(file) {
  const raw = read(path.join('posts', 'src', file));
  const error = message => { throw new Error(`${file}: ${message}`); };
  if (!/^---[ \t]*\r?\n/.test(raw)) error('Expected YAML front matter');
  const { data, content, matter: header } = matter(raw);
  if (!content.trim()) error('Missing post text or closing ---');
  const slug = data.slug ?? path.basename(file, '.md');
  if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9_-]*$/.test(slug) || slug === 'src') {
    error(`Invalid slug "${slug}"`);
  }
  if (typeof data.title !== 'string' || !data.title.trim()) error('Missing title');
  if (data.excerpt != null && typeof data.excerpt !== 'string') error('Expected a text excerpt');

  // YAML parses bare dates as Date objects, normalizing e.g. February 30 to March.
  const date = data.date instanceof Date ? /^date:\s*(\S+)/m.exec(header)?.[1] : data.date;
  if (typeof date !== 'string') error('Expected a date in YYYY-MM-DD format');
  const parsed = new Date(date + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(parsed) || parsed.toISOString().slice(0, 10) !== date) {
    error('Expected a valid date in YYYY-MM-DD format');
  }

  const preview = data.preview;
  if (preview != null && (typeof preview !== 'string' || !/^[\w-]+\.(?:svg|webp|png|jpg)$/.test(preview) ||
      !fs.existsSync(path.join(__dirname, 'assets', 'images', 'posts', slug, preview)))) {
    error('Expected an existing preview image in assets/images/posts/' + slug);
  }

  const tags = typeof data.tags === 'string' ? data.tags.split(',') : data.tags ?? [];
  if (!Array.isArray(tags) || tags.some(t => typeof t !== 'string')) error('Expected text tags');
  const terms = data.terms ?? {};
  if (typeof terms !== 'object' || Array.isArray(terms) || terms instanceof Date ||
      Object.values(terms).some(t => typeof t !== 'string' || !t.trim())) {
    error('Expected a mapping of terms to definitions');
  }
  return {
    slug, title: data.title.trim(), date,
    tags: [...new Set(tags.map(t => t.trim()).filter(Boolean))],
    excerpt: data.excerpt ?? '', terms, preview, _content: content,
  };
}

function postCard({ slug, date, title, tags, excerpt, preview }) {
  return `            <a class="entry post-link" href="./posts/${slug}/">
              <div>
                <time class="post-date" datetime="${date}">${formatDate(date)}</time>
                <h3>${escapeHtml(title)}</h3>
                ${excerpt ? `<p class="post-excerpt">${escapeHtml(excerpt)}</p>` : ''}
                ${tagsHtml(tags)}
              </div>${preview ? `
              <img class="post-preview" src="./assets/images/posts/${slug}/${preview}" alt="" loading="lazy" />` : ''}
            </a>`;
}

function replacePosts(source, entries) {
  const start = '<!-- BEGIN GENERATED POSTS -->';
  const end = '<!-- END GENERATED POSTS -->';
  const from = source.indexOf(start);
  const to = source.indexOf(end);
  if (from < 0 || to < from || from !== source.lastIndexOf(start) || to !== source.lastIndexOf(end)) {
    throw new Error('Expected exactly one generated posts block');
  }
  const indent = source.slice(source.lastIndexOf('\n', from) + 1, from);
  return source.slice(0, from + start.length) + '\n' + entries.join('\n') + '\n' + indent + source.slice(to);
}

// Prepare every output before touching the existing site.
const posts = fs.readdirSync(SRC).filter(f => f.endsWith('.md')).sort()
  .map(readPost).sort((a, b) => b.date.localeCompare(a.date));
const outputs = new Map();
posts.forEach((post, i) => {
  const file = `posts/${post.slug}/index.html`;
  if (outputs.has(file)) throw new Error(`Duplicate post slug: ${post.slug}`);
  outputs.set(file, versionAssets(buildPostHtml({
    ...post, content: renderMarkdown(post), prev: posts[i + 1], next: posts[i - 1],
  })));
});

// Older previews in mockups/ still read the manifest.
const manifest = posts.map(({ _content, terms, preview, ...entry }) => entry);
outputs.set('posts/manifest.js', `window.__blogPosts__ = ${JSON.stringify(manifest)};`);
outputs.set('index.html', versionAssets(replacePosts(index, posts.length
  ? posts.map(postCard) : ['            <p class="blog-status">No posts yet — check back soon.</p>'])));
outputs.set('sitemap.xml', replacePosts(read('sitemap.xml'), posts.map(({ slug }) =>
  `  <url>
    <loc>${SITE}/posts/${slug}/</loc>
    <changefreq>yearly</changefreq>
    <priority>0.8</priority>
  </url>`)));

const check = process.argv.includes('--check');
for (const [file, result] of outputs) {
  const target = path.join(__dirname, file);
  if (fs.existsSync(target) && read(file) === result) continue;
  if (check) {
    console.error(`Out of date: ${file}. Run npm run build.`);
    process.exitCode = 1;
  } else {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, result);
    console.log(`  updated ${file}`);
  }
}
