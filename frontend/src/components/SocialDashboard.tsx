import { useState, type CSSProperties } from 'react'
import type { TavaniUser } from '../auth'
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

const samplePosts = [
  {
    id: 1,
    name: 'TAVANI Community',
    username: 'tavani_community',
    time: 'Featured post',
    initials: 'TC',
    color: '#2455d6',
    caption:
      'Welcome to TAVANI! A place to connect, share ideas, discover opportunities and build meaningful relationships.',
    category: 'Community',
    likes: 128,
    comments: 24,
  },
  {
    id: 2,
    name: 'Explore Technology',
    username: 'explore_tech',
    time: 'Featured post',
    initials: 'ET',
    color: '#7c3aed',
    caption:
      'Technology creates opportunities. Keep learning, keep building and keep sharing your knowledge with the world.',
    category: 'Technology',
    likes: 86,
    comments: 12,
  },
]

function SocialDashboard({
  currentUser,
  onNavigate,
  onLogout,
}: Props) {
  const [postText, setPostText] = useState('')
  const [likedPosts, setLikedPosts] = useState<number[]>([])
  const [activeNavigation, setActiveNavigation] =
    useState<DashboardSection>('home')
  const [message, setMessage] = useState('')

  const navigation = [
    { id: 'home' as const, icon: '⌂', label: 'Home' },
    { id: 'community' as const, icon: '◎', label: 'Community' },
    { id: 'learning' as const, icon: '▤', label: 'Learning' },
    { id: 'marketplace' as const, icon: '▣', label: 'Marketplace' },
    { id: 'messages' as const, icon: '✉', label: 'Messages' },
    { id: 'groups' as const, icon: '♧', label: 'Groups' },
    { id: 'profile' as const, icon: '♙', label: 'My Profile' },
  ]

  function navigate(section: DashboardSection) {
    setActiveNavigation(section)
    onNavigate(section)
  }

  function handleCreatePost() {
    if (!postText.trim()) return

    setMessage(
      'The post composer is ready. Publishing will be connected to the Content API next.'
    )
  }

  function toggleLike(postId: number) {
    setLikedPosts((previous) =>
      previous.includes(postId)
        ? previous.filter((id) => id !== postId)
        : [...previous, postId]
    )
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
          onClick={() => {
            document.getElementById('tavani-post-input')?.focus()
          }}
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

          <button
            className="tavani-logout"
            onClick={onLogout}
          >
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
                onClick={() => {
                  setMessage(
                    'Stories creation and viewing will be connected next.'
                  )
                }}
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

        {/* REELS FEATURE */}
        <section className="tavani-reels-banner">
          <div>
            <span className="tavani-reels-label">TAVANI SHORT VIDEOS</span>
            <h2>Discover Reels</h2>
            <p>Watch and share short videos from your community.</p>
          </div>

          <button
            onClick={() => {
              setMessage(
                'The Reels screen will be built and connected to video playback next.'
              )
            }}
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
              <button type="button" onClick={() => setMessage('Photo uploads are coming next.')}>
                ▧ Photo
              </button>
              <button type="button" onClick={() => setMessage('Video uploads are coming next.')}>
                ▷ Video
              </button>
              <button type="button" onClick={() => setMessage('Reels creation is coming next.')}>
                ◉ Reel
              </button>
            </div>

            <button
              className="tavani-publish-button"
              onClick={handleCreatePost}
              disabled={!postText.trim()}
            >
              Create Post
            </button>
          </div>

          {message && (
            <p className="tavani-feedback">{message}</p>
          )}
        </section>

        {/* FEED */}
        <section className="tavani-feed">
          <div className="tavani-section-heading">
            <h2>Your Feed</h2>
            <span>Community updates</span>
          </div>

          {samplePosts.map((post) => (
            <article className="tavani-post" key={post.id}>
              <div className="tavani-post-header">
                <div
                  className="tavani-post-avatar"
                  style={{ background: post.color }}
                >
                  {post.initials}
                </div>

                <div className="tavani-post-author">
                  <strong>{post.name}</strong>
                  <span>@{post.username} · {post.time}</span>
                </div>

                <span className="tavani-post-category">
                  {post.category}
                </span>
              </div>

              <p className="tavani-post-caption">
                {post.caption}
              </p>

              <div className="tavani-post-actions">
                <button
                  className={
                    likedPosts.includes(post.id) ? 'liked' : ''
                  }
                  onClick={() => toggleLike(post.id)}
                >
                  ♥ {post.likes + (likedPosts.includes(post.id) ? 1 : 0)}
                </button>

                <button
                  onClick={() => setMessage('Comments will be connected to the Content API next.')}
                >
                  ♧ {post.comments} Comments
                </button>

                <button
                  onClick={() => setMessage('Post sharing will be connected next.')}
                >
                  ↗ Share
                </button>

                <button
                  onClick={() => setMessage('Post saving will be connected next.')}
                >
                  ♧ Save
                </button>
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
