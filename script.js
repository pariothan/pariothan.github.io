// The homepage combines the introduction, projects and blog. The other views
// show a single section. With JavaScript off, the anchors still work.
const content = document.getElementById('content');
const sections = Array.from(document.querySelectorAll('.view'));
const links = document.querySelectorAll('.button-frame .navbtn');
const homeTitle = document.title;

function render() {
  const hash = location.hash.slice(1);
  if (!sections.length) return;
  const view = sections.some(section => section.id === hash) ? hash : 'me';
  if (document.body.dataset.view === view) return;

  for (const section of sections) {
    section.hidden = view === 'me' ? section.id === 'cv' : section.id !== view;
  }
  document.body.dataset.view = view;
  document.title = view === 'me' ? homeTitle
    : (view === 'cv' ? 'CV' : view === 'blog' ? 'Blog' : 'Projects') + ' — Samuel Lederer';
  for (const link of links) {
    if (link.hash === '#' + view) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  window.rebuildTree?.();
}

document.querySelector('.skip-link')?.addEventListener('click', event => {
  event.preventDefault();
  content.focus();
  content.scrollIntoView();
});

if (sections.length) {
  render();
  for (const link of links) {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      if (link.hash !== location.hash) history.pushState(null, '', link.href);
      render();
      window.scrollTo({ top: 0, behavior: 'instant' });
      content.focus({ preventScroll: true });
    });
  }
  window.addEventListener('popstate', render);
  window.addEventListener('hashchange', render);
}

// The build writes the post list. Only offer filters when they narrow the list.
const filters = document.getElementById('blog-tag-filters');
if (filters) {
  const posts = Array.from(document.querySelectorAll('.post-link'), link => ({
    link, tags: Array.from(link.querySelectorAll('.tag'), tag => tag.textContent),
  }));
  const tags = new Set(posts.flatMap(post => post.tags));
  const choices = [...tags].filter(tag => posts.some(post => !post.tags.includes(tag))).sort();
  if (choices.length) {
    for (const tag of [null, ...choices]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'blog-tag-btn';
      button.textContent = tag ?? 'All';
      button.setAttribute('aria-pressed', tag === null);
      button.addEventListener('click', () => {
        for (const item of filters.children) item.setAttribute('aria-pressed', item === button);
        for (const post of posts) post.link.hidden = tag !== null && !post.tags.includes(tag);
      });
      filters.append(button);
    }
  }
}

const printButton = document.querySelector('.print-cv');
if (printButton) {
  printButton.hidden = false;
  printButton.addEventListener('click', () => window.print());
}

const website = document.getElementById('personal-website-link');
let resetLink;
website?.addEventListener('click', () => {
  clearTimeout(resetLink);
  website.textContent = "You're already there!";
  resetLink = setTimeout(() => { website.textContent = 'WEBSITE'; }, 2400);
});

// --- Glossary term tooltips ---
// One shared popover appended to <body>, positioned in JS and clamped to
// the viewport so it can't be clipped by the layout's overflow:hidden
// panels or hidden behind other cards' stacking contexts.
(function () {
  if (!document.querySelector('.term')) return;
  const popover = document.createElement('div');
  popover.className = 'term-popover';
  popover.setAttribute('role', 'tooltip');
  document.body.appendChild(popover);

  let activeTerm = null;
  let pinned = false;

  function positionPopover(term) {
    const margin = 8;
    const termRect = term.getBoundingClientRect();
    const popRect = popover.getBoundingClientRect();

    if (termRect.bottom < 0 || termRect.top > innerHeight) { hidePopover(); return; }
    let left = termRect.left + termRect.width / 2 - popRect.width / 2;
    left = Math.max(margin, Math.min(left, window.innerWidth - popRect.width - margin));

    let top = termRect.top - popRect.height - margin;
    if (top < margin) top = termRect.bottom + margin;

    popover.style.left = `${left}px`;
    popover.style.top = `${Math.max(margin, Math.min(top, innerHeight - popRect.height - margin))}px`;
  }

  function showPopover(term) {
    const def = term.getAttribute('data-def');
    if (!def) return;
    if (activeTerm && activeTerm !== term) activeTerm.classList.remove('is-active');
    popover.textContent = def;
    if (activeTerm !== term) pinned = false;
    activeTerm = term;
    term.classList.add('is-active');
    popover.classList.add('is-visible');
    positionPopover(term);
  }

  function hidePopover() {
    if (activeTerm) activeTerm.classList.remove('is-active');
    pinned = false;
    activeTerm = null;
    popover.classList.remove('is-visible');
  }

  document.addEventListener('mouseover', (e) => {
    const term = e.target.closest('.term');
    if (term) showPopover(term);
  });

  document.addEventListener('mouseout', (e) => {
    const term = e.target.closest('.term');
    if (!pinned && term && term !== document.activeElement && !term.contains(e.relatedTarget)) hidePopover();
  });

  document.addEventListener('focusin', (e) => {
    const term = e.target.closest('.term');
    if (term) showPopover(term);
  });

  document.addEventListener('focusout', (e) => {
    if (e.target.closest('.term')) hidePopover();
  });

  document.addEventListener('click', (e) => {
    const term = e.target.closest('.term');
    if (!term) { hidePopover(); return; }
    if (activeTerm === term && pinned) { hidePopover(); return; }
    showPopover(term);
    pinned = true;
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') hidePopover();
  });

  window.addEventListener('scroll', () => {
    if (activeTerm) positionPopover(activeTerm);
  }, { passive: true });

  window.addEventListener('resize', () => {
    if (activeTerm) positionPopover(activeTerm);
  });
})();

// Private demo: the button first asks for a password, then hands it to the demo page (which is what checks it).
(function () {
  const form = document.getElementById('private-demo');
  if (!form) return;
  const key = document.getElementById('private-demo-key');
  form.addEventListener('submit', (e) => {
    if (key.hidden) { e.preventDefault(); key.hidden = false; key.focus(); return; }
    if (!key.value) { e.preventDefault(); key.focus(); return; }
    try { sessionStorage.setItem('private-demo-key', key.value); } catch {}
    key.value = '';
  });
})();
