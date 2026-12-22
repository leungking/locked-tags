<?php

namespace Hooey\LockedTags\Listeners;

use Flarum\Post\Post;
use Hooey\LockedTags\LockedTagDirectory;

/**
 * Deletes discussion event posts (discussionStickied,
 * discussionRenamed, discussionTagged, discussionLocked, ...) as
 * soon as they are created or updated, so threads show content
 * posts only.
 *
 * Event posts never raise Flarum\Post\Event\Posted (that event is
 * CommentPost-only); extensions create them via
 * Discussion::mergePost(). The Eloquent created/updated hooks are
 * therefore the one place that sees every event-post type,
 * including merged updates of a surviving event post.
 *
 * Deletion goes through the Post model, which fires the core
 * Deleted event; core's DiscussionMetadataUpdater then recalculates
 * comment count / participant count / last post. Comment posts are
 * never touched. A CSS rule (.EventPost) additionally hides any
 * event post that somehow survives, as a display fallback.
 */
class SuppressEventPosts
{
    public function handle(Post $post): void
    {
        if (LockedTagDirectory::isEventPostType((string) $post->type)) {
            $post->delete();
        }
    }
}
