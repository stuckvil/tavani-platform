import { useEffect, useState, type CSSProperties } from 'react'
import type { TavaniUser, ContentItem } from '../auth'
import { getContentFeed, createContent } from '../auth'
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

          <div className="tavani-composer-footer">
            <div className="tavani-media-actions">
              <button
                type="button"
                onClick={() =>
                  setMessage('Photo upload is our next implementation stage.')
                }
              >
                ▧ Photo
              </button>

              <button
                type="button"
                onClick={() =>
                  setMessage('Video upload is our next implementation stage.')
                }
              >
                ▷ Video
              </button>

              <button
                type="button"
                onClick={() =>
                  setMessage('Reels creation is our next implementation stage.')
                }
              >
                ◉ Reel
              </button>
            </div>

            <button
              className="tavani-publish-button"
              onClick={handleCreatePost}
              disabled={!postText.trim() || isPublishing}
            >
              {isPublishing ? 'Publishing...' : 'Create Post'}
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
                  <span>{post.visibility}</span>
                  <span>{post.status}</span>
                </div>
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
