# 带锁版块目录 (leungking/locked-tags)

Flarum 2.1 extension for a community forum.

## What it does

1. **Locked boards visible in the sidebar.** Restricted boards are
   normally invisible to users without `viewForum`. This extension
   lists every primary board in position order; boards the current
   user cannot access show a lock icon instead of a link.
   - Guest clicking a locked board: login prompt （登录后查看）.
   - Logged-in member without access (e.g. 业委会 before house
     certification): hint 完成房屋认证后可见 and route to
     `/my-houses`.
   - Accessible boards keep stock `TagLinkButton` rendering.
   - The directory endpoint `GET /api/hooey/locked-tags` exposes
     only board name/slug/color/description/position and an
     `accessible` flag — never restricted discussion titles,
     content or counts. No `group_permission` rows are changed;
     content access remains enforced by flarum/tags.

2. **Discussion event posts suppressed.** Posts of type other than
   `comment` (discussionStickied, discussionRenamed,
   discussionTagged, discussionLocked, ...) are deleted via the
   Post model as soon as they are posted, so threads show content
   only. Core recalculates discussion metadata on deletion. A CSS
   rule hides any survivor as a display fallback.

## Install

```bash
composer require leungking/locked-tags
php flarum extension:enable leungking-locked-tags
php flarum cache:clear
```

Requires `flarum/core ^2.1`, `flarum/tags ^2.1`, PHP `^8.3`.
MIT license.

## Core upgrade notes

All custom behaviour lives in this extension; no core files are
patched. It uses public extension points (`Extend\Frontend/Routes/
Event/Locales`) and frontend `extend()` on core components
(`IndexSidebar`, `TagsPage`), plus the lazy `LogInModal` chunk via
`flarum.reg.asyncModuleImport`. `composer.json` requires
`flarum/core ^2.1`: minor 2.x upgrades follow backup ->
`composer update flarum/core -W` -> `php flarum migrate` ->
`php flarum cache:clear` -> regression (sidebar locks, nine-grid,
event-post suppression, login modal). A major core release needs
the constraint widened and the lazy-component names re-checked.

## 后台配置（1.2.0）

后台 → 扩展 → 带锁版块目录可开关（默认全开）：显示带锁版块、隐藏系统事件帖、无限滚动、回到顶部按钮。
