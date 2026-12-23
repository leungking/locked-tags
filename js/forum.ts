import app from 'flarum/forum/app';
// Extension modules must use the ext: prefix in Flarum 2.x. The old
// 'flarum/tags/...' import compiled to reg.get("core", "tags/..."),
// which is undefined (TagLinkButton registers under "flarum-tags"),
// so navItems threw on redraw and the stock tag list stayed.
import TagLinkButton from 'ext:flarum/tags/forum/components/TagLinkButton';
import { extend } from 'flarum/common/extend';
import m from 'mithril';

// Locked boards in the sidebar: every primary board is listed in
// position order; boards the current user cannot access get a lock
// icon instead of a link. Directory metadata (name/slug/color/
// description) comes from /api/hooey/locked-tags; discussion
// content of restricted boards is never exposed. Accessible boards
// keep the stock TagLinkButton rendering and behaviour.

interface BoardEntry {
  id: number;
  name: string;
  slug: string;
  color: string | null;
  description: string | null;
  position: number;
  restricted: boolean;
  accessible: boolean;
  lock_reason: 'guest' | 'member' | null;
}

let directory: BoardEntry[] | null = null;
let directoryLoading = false;
let directoryRetries = 0;

// Fetch the board directory; safe to call repeatedly. navItems /
// TagsPage call this when directory is still null (e.g. sidebar
// rendered before the initializer fetch returned, or that fetch
// failed), so the sidebar self-heals on the next redraw instead
// of staying with the stock public-only list.
function loadDirectory(): void {
  if (directory || directoryLoading) return;
  directoryLoading = true;
  (app as any)
    .request({ method: 'GET', url: '/api/hooey/locked-tags' })
    .then((res: any) => {
      directory = (res && res.data) || null;
      directoryLoading = false;
      directoryRetries = 0;
      if (m && m.redraw) m.redraw();
    })
    .catch(() => {
      directory = null;
      directoryLoading = false;
      // Self-heal: a failed first fetch (e.g. during a deploy)
      // must not leave /tags on the stock accessible-only tiles
      // (8 cards, locked board missing) until manual refresh.
      if (directoryRetries < 5) {
        directoryRetries++;
        setTimeout(() => { loadDirectory(); if (m && m.redraw) m.redraw(); }, 1000 * directoryRetries);
      }
    });
}

function trans(key: string): string {
  return (app as any).translator.trans('leungking-locked-tags.forum.' + key);
}

function onLockedClick(board: BoardEntry): void {
  const a: any = app as any;
  if (!a.session || !a.session.user) {
    // Guest: prompt login (modal), with a short explanation.
    if (a.alerts) a.alerts.show({ type: 'info' }, trans('login_required'));
    // LogInModal is a lazy chunk in 2.1, not statically registered.
    if (a.modal) a.modal.show(() => (window as any).flarum.reg.asyncModuleImport('flarum/forum/components/LogInModal'));
    return;
  }
  // Logged in but not allowed (e.g. 业委会 before house
  // certification): explain and send to the certification page.
  if (a.alerts) a.alerts.show({ type: 'info' }, trans('certification_required'));
  if (m && m.route) m.route.set('/my-houses');
}

function lockedItem(board: BoardEntry): any {
  // Markup must be IDENTICAL to native TagLinkButton, which renders
  // <a class="TagLinkButton hasIcon LinkButton"> (no .Button class).
  // sideNav.less styles `.Dropdown-menu > li > a` (gap: 15px,
  // padding-inline-start: 0); a <button class="Button"> missed that
  // rule and picked up .Button padding (8px 13px), shifting locked
  // rows ~13-16px right of native rows. Only addition: lock icon.
  return m(
    'a.TagLinkButton.hasIcon.LinkButton.HooeyLockedTag',
    {
      href: '#',
      title: board.description || undefined,
      style: board.color ? { '--color': board.color } : undefined,
      onclick: (e: Event) => {
        e.preventDefault();
        onLockedClick(board);
      },
    },
    [
      m('span.Button-icon.text-colored.icon.TagIcon', {
        style: board.color ? { '--color': board.color } : undefined,
      }),
      m('span.Button-label', board.name),
      m('i.icon.fas.fa-lock.HooeyLockedTag-lock', { 'aria-hidden': 'true' }),
    ]
  );
}

app.initializers.add('leungking-locked-tags', () => {
  // NOTE: app.forum is assigned in boot() AFTER initializers run
  // (Application.boot: initialize() -> store.pushPayload ->
  // this.forum = ...), so app.forum.attribute() here throws
  // synchronously and kills the whole initializer. Use a relative
  // API URL like the other leungking plugins.
  loadDirectory();

  // IndexSidebar is a lazy chunk module in Flarum 2.1
  // (addChunkModule 170): a static import evaluates to undefined
  // before the chunk loads, and extend(undefined.prototype) threw,
  // silently killing this initializer. Wait for registration.
  const reg = (window as any).flarum.reg;
  reg.onLoad('core', 'forum/components/IndexSidebar', (IndexSidebar: any) => {
    extend(IndexSidebar.prototype, 'navItems', function (items: any) {
    if (!directory || !directory.length) { loadDirectory(); return; }
    if ((app as any).current && (app as any).current.get('noTagsList')) return;

    const storeTags = (app as any).store.all('tags');
    const byId: Record<number, any> = {};
    storeTags.forEach((t: any) => {
      byId[Number(t.id())] = t;
    });

    // Rebuild the primary-board section in directory (position)
    // order so locked and accessible boards interleave correctly.
    // Stock items use keys "tag{id}" at priority -14.
    directory.forEach((board) => {
      const key = 'tag' + board.id;
      if (items.has && items.has(key)) items.remove(key);
    });

    const currentTag = (app as any).currentTag ? (app as any).currentTag() : null;
    const stickyParams =
      (app as any).search && (app as any).search.state ? (app as any).search.state.stickyParams() : {};

    directory.forEach((board) => {
      const key = 'tag' + board.id;
      if (board.accessible && byId[board.id]) {
        const model = byId[board.id];
        items.add(
          key,
          m(TagLinkButton, { model, params: stickyParams, active: currentTag === model }, board.name),
          -14
        );
      } else if (!board.accessible) {
        items.add(key, lockedItem(board), -14);
      } else {
        // Accessible but missing from the store (tag not in the
        // preloaded payload): render a plain native-identical
        // link instead of dropping the board from the sidebar.
        items.add(
          key,
          m(
            'a.TagLinkButton.hasIcon.LinkButton',
            {
              href: '/t/' + board.slug,
              title: board.description || undefined,
              style: board.color ? { '--color': board.color } : undefined,
            },
            [
              m('span.Button-icon.text-colored.icon.TagIcon', {
                style: board.color ? { '--color': board.color } : undefined,
              }),
              m('span.Button-label', board.name),
            ]
          ),
          -14
        );
      }
    });
    });
  });


  // Tags page (/tags): render ALL board cards in directory
  // (position) order so the 3x3 grid tiles form one complete
  // picture (official aerial rendering cropped into grid-1..9).
  // Native tiles are matched by board name, locked boards get
  // native-identical tiles, then children are re-sorted.
  reg.onLoad('flarum-tags', 'forum/components/TagsPage', (TagsPage: any) => {
    extend(TagsPage.prototype, 'view', function (vnode: any) {
      try {
        if (!directory || !directory.length) { loadDirectory(); return; }
        const findTiles = (node: any): any => {
          if (!node || typeof node !== 'object') return null;
          const cls = node.attrs && (node.attrs.className || node.attrs.class);
          if (typeof cls === 'string' && cls.split(/\s+/).includes('TagTiles')) return node;
          const kids = Array.isArray(node.children) ? node.children : [];
          for (const k of kids) { const hit = findTiles(k); if (hit) return hit; }
          return null;
        };
        const tiles = findTiles(vnode);
        if (!tiles || !Array.isArray(tiles.children)) return;
        tiles.attrs = tiles.attrs || {};
        tiles.attrs.className = ((tiles.attrs.className || tiles.attrs.class || '') + ' HooeyGrid').trim();
        const bgStyle = (board: BoardEntry, idx: number): any => ({
          '--tag-bg': board.color || undefined,
          backgroundImage: 'url(https://ik.imagekit.io/vid/assets/board-bg/grid-' + (idx + 1) + '.jpg?v=20261221e)',
        });
        const textOf = (node: any): string => {
          if (typeof node === 'string') return node;
          if (!node || typeof node !== 'object') return '';
          const kids = Array.isArray(node.children) ? node.children : [node.children];
          return kids.map(textOf).join('');
        };
        const order = new Map<string, number>();
        directory.forEach((b, i) => order.set(b.name, i));
        const seen = new Set<string>();
        tiles.children.forEach((tile: any) => {
          if (!tile || typeof tile !== 'object' || !tile.attrs) return;
          directory!.forEach((b) => { if (textOf(tile).includes(b.name)) seen.add(b.name); });
          const idx = directory!.findIndex((b) => b.accessible && textOf(tile).includes(b.name));
          if (idx < 0) return;
          const board = directory![idx];
          seen.add(board.name);
          tile.attrs.className = ((tile.attrs.className || tile.attrs.class || '') + ' HooeyBoardBg').trim();
          tile.attrs.style = Object.assign({}, typeof tile.attrs.style === 'object' ? tile.attrs.style : {}, bgStyle(board, idx));
          tile.attrs['data-hooey-order'] = idx;
        });
        directory.forEach((board, idx) => {
          if (board.accessible || seen.has(board.name)) return;
          tiles.children.push(
            m('li.TagTile.colored.HooeyLockedTile.HooeyBoardBg', { style: bgStyle(board, idx), 'data-hooey-order': idx },
              m('a.TagTile-info', {
                href: '#',
                onclick: (e: Event) => { e.preventDefault(); onLockedClick(board); },
              }, [
                m('div.TagTile-heading',
                  m('h3.TagTile-name', [board.name + ' ', m('i.icon.fas.fa-lock.HooeyLockedTile-lock', { 'aria-hidden': 'true' })])),
                board.description ? m('p.TagTile-description', board.description) : null,
              ]))
          );
        });
        tiles.children.sort((a: any, b: any) => {
          const oa = a && a.attrs && a.attrs['data-hooey-order'] !== undefined ? a.attrs['data-hooey-order'] : 99;
          const ob = b && b.attrs && b.attrs['data-hooey-order'] !== undefined ? b.attrs['data-hooey-order'] : 99;
          return oa - ob;
        });
      } catch (e) { /* never break the tags page */ }
    });
  });
});

// --- Auth modal guidance (owner-community wording) ---
// Injects plain-Chinese hints into login/sign-up modals: username
// rules, nickname/display-name behaviour, email verification and
// invite-code/house binding. Purely presentational; no auth logic.
function injectAuthHints(): void {
  try {
    const signup = document.querySelector('.SignUpModal .Modal-body');
    if (signup && !signup.querySelector('.HooeyAuthHint')) {
      const hint = document.createElement('div');
      hint.className = 'HooeyAuthHint';
      hint.innerHTML =
        '<strong>业主注册小提示</strong>' +
        '<div>① 用户名是登录账号，注册后不能改</div>' +
        '<div>② 填邀请码，房屋会自动带出</div>' +
        '<div>③ 昵称注册后再设置，不用现在填</div>' +
        '<div>④ 验证邮件没收到，看一下垃圾箱</div>';
      signup.prepend(hint);
    }
    const login = document.querySelector('.LogInModal .Modal-body');
    if (login && !login.querySelector('.HooeyAuthHint')) {
      const hint = document.createElement('div');
      hint.className = 'HooeyAuthHint';
      hint.innerHTML = '<strong>登录小提示</strong><div>用户名、邮箱都能登录；填房号（如 xxxx）会带出房屋和昵称，点选后输密码</div><div>忘记密码点下方「忘记密码」，重置邮件没收到看垃圾箱</div>';
      login.prepend(hint);
    }
  } catch (e) { /* never break auth */ }
}
if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  new MutationObserver(() => injectAuthHints()).observe(document.documentElement, { childList: true, subtree: true });
}

// --- Infinite scroll + back-to-top ---
// Core DiscussionList only renders a "load more" button (no scroll
// loading); core PostStream already auto-loads on scroll, its button
// is observed too as a harmless fallback. We auto-click the core
// button once it comes within 600px of the viewport, so neighbours
// just keep scrolling. Each button element is clicked at most once
// (core replaces it with a spinner while loading, then renders a
// fresh button if another page exists), which prevents duplicates.
// The button stays in the DOM as a manual fallback.
let hooeyAutoLoaded = false;
function hooeyWatchLoadMore(): void {
  try {
    if (typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const btn = entry.target as HTMLButtonElement;
          if (!entry.isIntersecting || btn.dataset.hooeyAutoClicked) return;
          btn.dataset.hooeyAutoClicked = '1';
          hooeyAutoLoaded = true;
          io.unobserve(btn);
          btn.click();
        });
      },
      { rootMargin: '600px 0px' }
    );
    const scan = () => {
      document
        .querySelectorAll<HTMLButtonElement>(
          '.DiscussionList-loadMore button:not([data-hooey-watched]), .PostStream-loadMore button:not([data-hooey-watched])'
        )
        .forEach((btn) => {
          btn.dataset.hooeyWatched = '1';
          io.observe(btn);
        });
      // End-of-list hint: only after at least one auto-load, when the
      // list has items, no button and no spinner remain.
      if (hooeyAutoLoaded) {
        document.querySelectorAll('.DiscussionList-loadMore').forEach((box) => {
          const list = box.closest('.DiscussionList');
          if (
            list &&
            list.querySelector('.DiscussionList-discussions > li') &&
            !box.querySelector('button') &&
            !box.querySelector('.LoadingIndicator') &&
            !box.querySelector('.HooeyListEnd')
          ) {
            const end = document.createElement('div');
            end.className = 'HooeyListEnd';
            end.textContent = '— 已经到底啦 —';
            box.appendChild(end);
          }
        });
      }
    };
    scan();
    new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) { /* never break scrolling */ }
}

// Back-to-top: core has no such button. Floating round button at
// bottom-right, below the language capsule (bottom:84px), appears
// after scrolling one viewport, smooth-scrolls to top.
function hooeyBackToTop(): void {
  try {
    if (document.querySelector('.HooeyBackToTop')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'HooeyBackToTop';
    btn.setAttribute('aria-label', '回到顶部');
    btn.title = '回到顶部';
    btn.innerHTML = '<i class="icon fas fa-arrow-up" aria-hidden="true"></i>';
    btn.addEventListener('click', () => {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
    document.body.appendChild(btn);
    let ticking = false;
    const update = () => {
      ticking = false;
      btn.classList.toggle('is-visible', window.scrollY > window.innerHeight);
    };
    window.addEventListener(
      'scroll',
      () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true }
    );
    update();
  } catch (e) { /* never break the page */ }
}
if (typeof document !== 'undefined') {
  const hooeyInitScroll = () => {
    hooeyWatchLoadMore();
    hooeyBackToTop();
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', hooeyInitScroll);
  } else {
    hooeyInitScroll();
  }
}
