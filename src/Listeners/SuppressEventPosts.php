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
 * Discussion::mergePost(). Each event-post type is its own Post
 * subclass, and Eloquent model events are named after the concrete
 * subclass ("eloquent.created: Flarum\Sticky\Post\..."), so an
 * exact "eloquent.created: Flarum\Post\Post" listener never fires
 * for them. Wildcard listeners are the one place that sees every
 * current and future event-post type, including merged updates.
 *
 * Deletion goes through the Post model, which fires the core
 * Deleted event; core's DiscussionMetadataUpdater then recalculates
 * comment count / participant count / last post. Comment posts are
 * never touched. A CSS rule (.EventPost) additionally hides any
 * event post that somehow survives, as a display fallback.
 */
class SuppressEventPosts
{
    /**
     * Wildcard Eloquent listener: receives the event name and the
     * payload array, whose first element is the model instance.
     */
    public function handle(string $event, array $payload): void
    {
        $post = $payload[0] ?? null;

        if ($post instanceof Post
            && LockedTagDirectory::isEventPostType((string) $post->type)) {
            $post->delete();
        }
    }
}
