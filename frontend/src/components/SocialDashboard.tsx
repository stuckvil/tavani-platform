import { useCallback, useEffect, useState, type CSSProperties } from 'react'
import type {
  TavaniUser,
  ContentItem,
  ContentComment,
  ContentLikeResponse,
  ContentStats,
} from '../auth'

import {
  getContentFeed,
  createContent,
  getContentLikes,
  likeContent,
  unlikeContent,
  getContentComments,
  createContentComment,
  deleteContentComment,
  updateContentComment,
  uploadContentMedia,
  shareContent,
  saveContent,
  unsaveContent,
  recordContentView,
  getContentStats,
} from '../auth'
import './SocialDashboard.css'

type DashboardSection =
  | 'home'
  | 'community'
  | 'learning'
  | 'marketplace'
  | 'messages'
  | 'groups'
  | 'profile'

type Props = {
  currentUser: TavaniUser
  authToken: string
  onNavigate: (section: DashboardSection) => void
  onLogout: () => void
}

const stories = [
  { name: 'Your Story', color: '#2455d6', own: true },
  { name: 'Discover', color: '#f59e0b' },
  { name: 'Technology', color: '#8b5cf6' },
  { name: 'Travel', color: '#0d9488' },
  { name: 'Lifestyle', color: '#e11d48' },
  { name: 'Community', color: '#2563eb' },
]

function SocialDashboard({
  currentUser,
  authToken,
  onNavigate,
  onLogout,
}: Props) {
  const [postText, setPostText] = useState('')
  const [posts, setPosts] = useState<ContentItem[]>([])
  const [visibility, setVisibility] = useState<
    'public' | 'followers' | 'private'
  >('public')
  const [activeNavigation, setActiveNavigation] =
    useState<DashboardSection>('home')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isPublishing, setIsPublishing] = useState(false)
  // TAVANI SOCIAL FEATURE STATE
  const [likes, setLikes] = useState<Record<number, ContentLikeResponse>>({})
  const [comments, setComments] = useState<Record<number, ContentComment[]>>({})
  const [commentInputs, setCommentInputs] = useState<Record<number, string>>({})
  const [replyingTo, setReplyingTo] = useState<Record<number, number | null>>({})
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null)
  const [editingCommentBody, setEditingCommentBody] = useState('')
  const [expandedComments, setExpandedComments] = useState<Record<number, boolean>>({})
  const [savedPosts, setSavedPosts] = useState<Record<number, boolean>>({})
  const [postStats, setPostStats] = useState<Record<number, ContentStats>>({})
  const [selectedMedia, setSelectedMedia] = useState<File | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [activeContentType, setActiveContentType] = useState<'post' | 'reel' | 'video'>('post')

  const navigation = [
    { id: 'home' as const, icon: '⌂', label: 'Home' },
    { id: 'community' as const, icon: '◎', label: 'Community' },
    { id: 'learning' as const, icon: '▤', label: 'Learning' },
    { id: 'marketplace' as const, icon: '▣', label: 'Marketplace' },
    { id: 'messages' as const, icon: '✉', label: 'Messages' },
    { id: 'groups' as const, icon: '♧', label: 'Groups' },
    { id: 'profile' as const, icon: '♙', label: 'My Profile' },
  ]

  // LOAD REAL POSTS FROM THE TAVANI BACKEND
  async function loadFeed() {
    setIsLoading(true)
    setError('')

    try {
      const feed = await getContentFeed(authToken)
      setPosts(feed)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load your feed.'
      )
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
  let cancelled = false

  async function fetchFeed() {
    setError('')

    try {
      const feed = await getContentFeed(authToken)

      if (!cancelled) {
        setPosts(feed)
      }
    } catch (err) {
      if (!cancelled) {
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to load your feed.'
        )
      }
    } finally {
      if (!cancelled) {
        setIsLoading(false)
      }
    }
  }

  void fetchFeed()

  return () => {
    cancelled = true
  }
}, [authToken])
  // LOAD LIKES
  const loadLikes = useCallback(async (contentId: number) => {
    try {
      const result = await getContentLikes(authToken, contentId)
      setLikes(previous => ({ ...previous, [contentId]: result }))
    } catch (err) {
      console.error('Unable to load likes:', err)
    }
  }, [authToken])

  useEffect(() => {
    posts.forEach(post => {
      if (!likes[post.id]) {
        void loadLikes(post.id)
      }
    })
  }, [posts, likes, loadLikes])

  function navigate(section: DashboardSection) {
    setActiveNavigation(section)
    onNavigate(section)
  }

  // PUBLISH A REAL POST
  async function handleCreatePost() {
    if (!postText.trim() || isPublishing) return

    setIsPublishing(true)
    setMessage('')
    setError('')

    try {
      await createContent(authToken, {
        content_type: 'post',
        caption: postText.trim(),
        visibility,
        status: 'published',
      })

      setPostText('')
      setVisibility('public')
      setMessage('Your post has been published successfully.')

      await loadFeed()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to publish your post.'
      )
    } finally {
      setIsPublishing(false)
    }
  }
  // LIKE OR UNLIKE
  async function handleLike(contentId: number) {
    try {
      const current = likes[contentId]
      const result = current?.liked
        ? await unlikeContent(authToken, contentId)
        : await likeContent(authToken, contentId)

      setLikes(previous => ({ ...previous, [contentId]: result }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update like.')
    }
  }

  // LOAD COMMENTS
  async function loadComments(contentId: number) {
    try {
      const result = await getContentComments(authToken, contentId)
      setComments(previous => ({ ...previous, [contentId]: result }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load comments.')
    }
  }

  // CREATE COMMENT OR REPLY
  async function handleComment(contentId: number, parentCommentId?: number) {
    const body = commentInputs[contentId]?.trim()
    if (!body) return

    try {
      const newComment = await createContentComment(
        authToken,
        contentId,
        body,
        parentCommentId
      )

      setComments(previous => ({
        ...previous,
        [contentId]: [...(previous[contentId] || []), newComment],
      }))

      setCommentInputs(previous => ({ ...previous, [contentId]: '' }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add comment.')
    }
  }

  // UPDATE OWN COMMENT
  async function handleUpdateComment(
    contentId: number,
    commentId: number
  ) {
    const body = editingCommentBody.trim()
    if (!body) return

    try {
      const updatedComment = await updateContentComment(
        authToken,
        contentId,
        commentId,
        body
      )

      setComments(previous => ({
        ...previous,
        [contentId]: (previous[contentId] || []).map(comment =>
          comment.id === commentId ? updatedComment : comment
        ),
      }))

      setEditingCommentId(null)
      setEditingCommentBody('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update comment.')
    }
  }

  // DELETE OWN COMMENT
  async function handleDeleteComment(contentId: number, commentId: number) {
    try {
      await deleteContentComment(authToken, contentId, commentId)
      setComments(previous => ({
        ...previous,
        [contentId]: (previous[contentId] || []).filter(
          comment => comment.id !== commentId
        ),
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete comment.')
    }
  }

  // SAVE OR UNSAVE POST
  async function handleSave(contentId: number) {
    try {
      const result = savedPosts[contentId]
        ? await unsaveContent(authToken, contentId)
        : await saveContent(authToken, contentId)

      setSavedPosts(previous => ({
        ...previous,
        [contentId]: result.saved,
      }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save post.')
    }
  }

  // SHARE POST
  async function handleShare(contentId: number) {
    try {
      const result = await shareContent(authToken, contentId, 'internal')
      setMessage(result.message)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to share post.')
    }
  }

  // LOAD OWNER ANALYTICS
  async function handleLoadStats(contentId: number) {
    try {
      const result = await getContentStats(authToken, contentId)
      setPostStats(previous => ({ ...previous, [contentId]: result }))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load statistics.')
    }
  }

  // RECORD A CONTENT VIEW
  async function handleRecordView(contentId: number) {
    try {
      await recordContentView(authToken, contentId)
    } catch (err) {
      console.error('Unable to record content view:', err)
    }

    }

  // SELECT MEDIA TYPE
  function chooseMediaType(type: 'post' | 'video' | 'reel') {
    setActiveContentType(type)
    setSelectedMedia(null)

    setMessage(
      type === 'post'
        ? 'Choose a photo for your post.'
        : type === 'video'
          ? 'Choose a video to publish.'
          : 'Choose a short video for your Reel.'
    )
  }

  // UPLOAD SELECTED MEDIA
  async function handleMediaUpload() {
    if (!selectedMedia || isUploading) return

    setIsUploading(true)
    setError('')
    setMessage('Uploading your media...')

    try {
      const content = await createContent(authToken, {
        content_type: activeContentType,
        caption: postText.trim() || undefined,
        visibility,
        status: 'published',
      })

      const uploaded = await uploadContentMedia(
        authToken,
        content.id,
        selectedMedia
      )

      setSelectedMedia(null)
      setPostText('')
      setActiveContentType('post')

      setMessage(uploaded.message || 'Media uploaded successfully.')
      await loadFeed()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to upload media.'
      )
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <div className="tavani-social">

      {/* LEFT SIDEBAR */}
      <aside className="tavani-sidebar">
        <div className="tavani-brand">
          <div className="tavani-brand-icon">T</div>
          <span>TAVANI</span>
        </div>

        <button
          className="tavani-create-button"
          onClick={() =>
            document.getElementById('tavani-post-input')?.focus()
          }
        >
          + Create Post
        </button>

        <nav className="tavani-navigation">
          <p className="tavani-nav-heading">MENU</p>

          {navigation.map((item) => (
            <button
              key={item.id}
              className={`tavani-nav-item ${
                activeNavigation === item.id ? 'active' : ''
              }`}
              onClick={() => navigate(item.id)}
            >
              <span className="tavani-nav-icon">{item.icon}</span>
              {item.label}
            </button>
          ))}

          <p className="tavani-nav-heading">DISCOVER</p>

          <button
            className="tavani-nav-item"
            onClick={() => navigate('community')}
          >
            <span className="tavani-nav-icon">⌕</span>
            Explore People
          </button>
        </nav>

        <div className="tavani-sidebar-bottom">
          <div className="tavani-sidebar-user">
            <div className="tavani-avatar">
              {currentUser.full_name.charAt(0).toUpperCase()}
            </div>
            <div>
              <strong>{currentUser.full_name}</strong>
              <small>@{currentUser.username}</small>
            </div>
          </div>

          <button className="tavani-logout" onClick={onLogout}>
            Log out
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="tavani-main">

        <header className="tavani-topbar">
          <div>
            <h1>Home Feed</h1>
            <p>Connect. Communicate. Navigate.</p>
          </div>

          <button
            className="tavani-profile-button"
            onClick={() => navigate('profile')}
          >
            {currentUser.full_name.charAt(0).toUpperCase()}
          </button>
        </header>

        {/* STORIES */}
        <section className="tavani-stories">
          <div className="tavani-section-heading">
            <h2>Stories</h2>
            <span>Discover moments</span>
          </div>

          <div className="tavani-story-list">
            {stories.map((story) => (
              <button
                className="tavani-story"
                key={story.name}
                onClick={() =>
                  setMessage(
                    'Stories will be connected to the backend in our next stage.'
                  )
                }
              >
                <div
                  className="tavani-story-ring"
                  style={{ '--story-color': story.color } as CSSProperties}
                >
                  <div className="tavani-story-inner">
                    {story.own ? '+' : story.name.charAt(0)}
                  </div>
                </div>
                <span>{story.name}</span>
              </button>
            ))}
          </div>
        </section>

        {/* REELS */}
        <section className="tavani-reels-banner">
          <div>
            <span className="tavani-reels-label">
              TAVANI SHORT VIDEOS
            </span>
            <h2>Discover Reels</h2>
            <p>Watch and share short videos from your community.</p>
          </div>

          <button
            onClick={() =>
              setMessage(
                'Reels playback and publishing will be implemented in our video stage.'
              )
            }
          >
            Explore Reels →
          </button>
        </section>

        {/* POST COMPOSER */}
        <section className="tavani-composer">
          <div className="tavani-composer-user">
            <div className="tavani-avatar">
              {currentUser.full_name.charAt(0).toUpperCase()}
            </div>
            <strong>{currentUser.full_name}</strong>
          </div>

          <textarea
            id="tavani-post-input"
            placeholder="What's happening? Share something with TAVANI..."
            value={postText}
            onChange={(event) => setPostText(event.target.value)}
          />
           <input
  id="tavani-photo-input"
  type="file"
  accept="image/jpeg,image/png,image/webp"
  hidden
  onChange={event => {
    setActiveContentType('post')
    setSelectedMedia(event.target.files?.[0] ?? null)
    event.target.value = ''
  }}
/>

<input
  id="tavani-video-input"
      type="file"
      accept="video/mp4,video/webm,video/quicktime"
      hidden
      onChange={event => {
        setActiveContentType('video')
        setSelectedMedia(event.target.files?.[0] ?? null)
        event.target.value = ''
     }}
   />

  <input
    id="tavani-reel-input"
    type="file"
    accept="video/mp4,video/webm,video/quicktime"
    hidden
    onChange={event => {
      setActiveContentType('reel')
      setSelectedMedia(event.target.files?.[0] ?? null)
      event.target.value = ''
    }}
  />

          <div className="tavani-composer-footer">
            <div className="tavani-media-actions">
              <button
                type="button"
                onClick={() => {
                  chooseMediaType('post')
                  document.getElementById('tavani-photo-input')?.click()
                }}
              >
                ▧ Photo
              </button>

             <button
               type="button"
               onClick={() => {
                 chooseMediaType('video')
                 document.getElementById('tavani-video-input')?.click()
               }}
             >
                ▷ Video
              </button>

            <button
              type="button"
              onClick={() => {
                chooseMediaType('reel')
                document.getElementById('tavani-reel-input')?.click()
              }}
            >
              ◉ Reel
            </button>
          </div>
          <button
            className="tavani-publish-button"
            onClick={() => {
              if (selectedMedia) {
                void handleMediaUpload()
              } else {
                void handleCreatePost()
              }
            }}
          disabled={
            isPublishing ||
            isUploading ||
            (!selectedMedia && !postText.trim())
          }
        >
          {isUploading
            ? 'Uploading...'
            : isPublishing
              ? 'Publishing...'
              : selectedMedia
                ? 'Publish Media'
                : 'Create Post'}
        </button>
          </div>

          <div style={{ marginTop: '12px' }}>
            <label htmlFor="post-visibility">Who can see this post?</label>
            <select
              id="post-visibility"
              value={visibility}
              onChange={(event) =>
                setVisibility(
                  event.target.value as 'public' | 'followers' | 'private'
                )
              }
            >
              <option value="public">Everyone</option>
              <option value="followers">Followers</option>
              <option value="private">Only me</option>
            </select>
          </div>

          {message && <p className="tavani-feedback">{message}</p>}
          {error && <p className="tavani-feedback">{error}</p>}
        </section>

        {/* REAL DATABASE FEED */}
        <section className="tavani-feed">
          <div className="tavani-section-heading">
            <h2>Your Feed</h2>
            <button type="button" onClick={() => void loadFeed()}>
              ↻ Refresh
            </button>
          </div>

          {isLoading && <p>Loading TAVANI posts...</p>}

          {!isLoading && error && (
            <p className="tavani-feedback">{error}</p>
          )}

          {!isLoading && !error && posts.length === 0 && (
            <p>
              No posts yet. Be the first to share something with TAVANI!
            </p>
          )}

          {!isLoading &&
            posts.map((post) => (
              <article className="tavani-post" key={post.id}>
              {!likes[post.id] && void loadLikes(post.id)}
                <div className="tavani-post-header">
                  <div className="tavani-post-avatar">
                    {post.author_id === currentUser.id
                      ? currentUser.full_name.charAt(0).toUpperCase()
                      : 'T'}
                  </div>

                  <div className="tavani-post-author">
                    <strong>
                      {post.author_id === currentUser.id
                        ? currentUser.full_name
                        : `TAVANI Member #${post.author_id}`}
                    </strong>

                    <span>
                      @{post.author_id === currentUser.id
                        ? currentUser.username
                        : `member_${post.author_id}`}
                      {' · '}
                      {new Date(post.created_at).toLocaleString()}
                    </span>
                  </div>

                  <span className="tavani-post-category">
                    {post.content_type}
                  </span>
                </div>

                {post.caption && (
                  <p className="tavani-post-caption">
                    {post.caption}
                  </p>
                )}

                {post.body && <p>{post.body}</p>}


<div className="tavani-post-actions">
  <button
    type="button"
    onClick={() => void handleLike(post.id)}
  >
    {likes[post.id]?.liked ? '♥ Liked' : '♡ Like'}
    ({likes[post.id]?.like_count ?? 0})
  </button>

  <button
    type="button"
    onClick={() => {
      const isExpanded = !expandedComments[post.id]
      setExpandedComments(previous => ({
        ...previous,
        [post.id]: isExpanded,
      }))
      if (isExpanded) {
        void loadComments(post.id)
        void handleRecordView(post.id)
      }
    }}
  >
    💬 Comments
  </button>

  <button
    type="button"
    onClick={() => void handleSave(post.id)}
  >
    {savedPosts[post.id] ? '★ Saved' : '☆ Save'}
  </button>

  <button
    type="button"
    onClick={() => void handleShare(post.id)}
  >
    ↗ Share
  </button>

  {post.author_id === currentUser.id && (
    <button
      type="button"
      onClick={() => void handleLoadStats(post.id)}
    >
      📊 Analytics
    </button>
  )}
</div>

{expandedComments[post.id] && (
  <div className="tavani-comments">
    <h4>Comments</h4>

    {(comments[post.id] ?? [])
      .filter(comment => comment.parent_comment_id === null)
      .map(comment => (
        <div key={comment.id} className="tavani-comment">
          {editingCommentId === comment.id ? (
            <div className="tavani-comment-form">
              <input
                type="text"
                value={editingCommentBody}
                onChange={event => setEditingCommentBody(event.target.value)}
                aria-label="Edit comment"
              />
              <button
                type="button"
                onClick={() => void handleUpdateComment(post.id, comment.id)}
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingCommentId(null)
                  setEditingCommentBody('')
                }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <p>{comment.body}</p>
          )}

          <small>Member #{comment.user_id}</small>

          <button
            type="button"
            onClick={() =>
              setReplyingTo(previous => ({
                ...previous,
                [post.id]: comment.id,
              }))
            }
          >
            Reply
          </button>

          {comment.user_id === currentUser.id && (
            <>
              <button
                type="button"
                onClick={() => {
                  setEditingCommentId(comment.id)
                  setEditingCommentBody(comment.body)
                }}
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Delete this comment and its replies?')) {
                    void handleDeleteComment(post.id, comment.id)
                  }
                }}
              >
                Delete
              </button>
            </>
          )}

          {(comments[post.id] ?? [])
            .filter(reply => reply.parent_comment_id === comment.id)
            .map(reply => (
              <div key={reply.id} className="tavani-comment tavani-comment-reply">
                {editingCommentId === reply.id ? (
                  <div className="tavani-comment-form">
                    <input
                      type="text"
                      value={editingCommentBody}
                      onChange={event => setEditingCommentBody(event.target.value)}
                      aria-label="Edit reply"
                    />
                    <button
                      type="button"
                      onClick={() => void handleUpdateComment(post.id, reply.id)}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCommentId(null)
                        setEditingCommentBody('')
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <p>{reply.body}</p>
                )}

                <small>Member #{reply.user_id}</small>

                {reply.user_id === currentUser.id && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCommentId(reply.id)
                        setEditingCommentBody(reply.body)
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteComment(post.id, reply.id)}
                    >
                      Delete
                    </button>
                  </>
                )}
              </div>
            ))}
        </div>
      ))}

    <div className="tavani-comment-form">
      <input
        type="text"
        placeholder={
          replyingTo[post.id]
            ? 'Write a reply...'
            : 'Write a comment...'
        }
        value={commentInputs[post.id] ?? ''}
        onChange={event =>
          setCommentInputs(previous => ({
            ...previous,
            [post.id]: event.target.value,
          }))
        }
      />

      <button
        type="button"
        onClick={() =>
          void handleComment(post.id, replyingTo[post.id] ?? undefined)
        }
      >
        {replyingTo[post.id] ? 'Reply' : 'Comment'}
      </button>

      {replyingTo[post.id] && (
        <button
          type="button"
          onClick={() =>
            setReplyingTo(previous => ({
              ...previous,
              [post.id]: null,
            }))
          }
        >
          Cancel Reply
        </button>
      )}
    </div>
  </div>
)}

{postStats[post.id] && (
  <div className="tavani-post-stats">
    <h4>Post Analytics</h4>
    <pre>{JSON.stringify(postStats[post.id], null, 2)}</pre>
  </div>
)}

              </article>
            ))}
        </section>
      </main>

      {/* RIGHT SIDEBAR */}
      <aside className="tavani-rightbar">
        <div className="tavani-search">
          <span>⌕</span>
          <input placeholder="Search TAVANI..." />
        </div>

        <section className="tavani-right-card">
          <h3>Welcome to TAVANI</h3>
          <p>
            Your place to connect with people, share ideas
            and discover opportunities.
          </p>
        </section>

        <section className="tavani-right-card">
          <h3>Explore TAVANI</h3>

          <button onClick={() => navigate('community')}>
            ◎ Discover people
          </button>

          <button onClick={() => navigate('marketplace')}>
            ▣ Visit Marketplace
          </button>

          <button onClick={() => navigate('groups')}>
            ♧ Explore Groups
          </button>
        </section>

        <section className="tavani-right-card">
          <h3>Platform Features</h3>
          <p>Posts · Stories · Reels · Videos</p>
          <p>Messages · Groups · Community</p>
          <p>Marketplace · Learning · GPS</p>
        </section>

        <footer className="tavani-footer">
          © 2026 TAVANI
          <br />
          Connect. Communicate. Navigate.
        </footer>
      </aside>

    </div>
  )
}

export default SocialDashboard
