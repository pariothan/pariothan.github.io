# prosodic.net

Plain HTML, CSS and JavaScript, served by GitHub Pages straight from this repo.

- `index.html` is the whole main site. The hello, PROJECTS, BLOG and CV are sections of that one file. The home page (ME) shows the hello, the projects and the blog list one under the other; PROJECTS, BLOG and CV each show their own section alone. `script.js` does the switching.
- `style.css` is the look of everything: the grid background, the name banner across the top, the cut-corner panels, and the side column. `print.css` makes printing the page give you just the CV.
- `tree.js` is the prosodic tree that grows in the tall panel in the side column.
- `projects/` holds the AI-AAC page and redirects from older project addresses. The other projects each have their own repo (`treditor`, `langsim`, `chesstest`, `gravity-sim`, `letter-tree-puzzles`), which GitHub Pages serves at `prosodic.net/<repo>/`.
- `posts/src/` holds blog posts as markdown.

## Writing a blog post

1. Add `posts/src/my-post.md`. Copy the YAML header of an existing post. Use a title and a date in `YYYY-MM-DD` format. The filename becomes the URL unless you supply a `slug`.
2. Add an excerpt and tags if you want them. For a preview, put the image in `assets/images/posts/my-post/` and add its filename as `preview` in the header.
3. Define words under `terms`. Use `{{word}}` or `{{display text|word}}` in the post. Definitions work with hover, keyboard focus and taps.
4. Run `npm install` once, then `npm run build`. This writes the post pages, the blog list in `index.html`, the post URLs in `sitemap.xml` and the manifest used by older mockups. Keep the generated block markers in both files.
5. Use `npm run check` to validate posts and check for stale output without writing files.

`npm start` serves the site at http://localhost:8080 for a look before pushing.

## Things that are easy to forget

- Edit the sidebar in `index.html`. The builder copies it into each post and adjusts links. The article masthead has a separate template in `build.js`.
- In the intro panel, abbreviations go in `<abbr>` and each one needs a matching entry in the key underneath (`<p class="key">`).
- Each project in `index.html` has its posted and updated dates written by hand in `<p class="project-dates">` above its title. When a change to a project goes live, set its Updated date (both the `datetime` value and the text).
- Run `npm run build` after changing `style.css`, `print.css`, `script.js` or `tree.js`. Their version strings are computed from the file contents.
- Any repo of yours with Pages turned on takes the matching address on prosodic.net, so don't add a top-level folder here with the same name as one of them.
- `.nojekyll` has to stay, otherwise GitHub Pages turns the markdown files into extra broken copies of the posts.
