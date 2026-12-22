# 带锁版块目录 (leungking/locked-tags)

Flarum 2.1 extension for the 璟邻 community forum.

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
