
import { useEffect, useRef, useState } from 'react'
import './App.css'
import Auth from './Auth'
import SocialDashboard from './components/SocialDashboard'
import {
  uploadProfilePicture,
  uploadCoverPhoto,
  updateMyProfile,
  getMyProfile,
  getPublicProfile,
  getMemberDirectory,
  getMarketplaceListings,
  createMarketplaceListing,
  uploadMarketplaceImage,
  type MarketplaceListing,
  type MarketplaceListingCreate,
  type TavaniUser,
} from './auth'
import EarlyAccessForm from './EarlyAccessForm'

const welcomeLines = [
  'Welcome to TAVANI.',
  'A world where people connect, friendships grow, and ideas come together.',
  'Share your moments. Communicate with people who matter.',
  'Discover new places and explore your world.',
  'No matter where you are, you are part of something bigger.',
  'TAVANI brings the world together.',
  'Connect. Communicate. Navigate.',
  'Welcome to TAVANI!',
]

function App() {
  const [currentLine, setCurrentLine] = useState('')
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [finished, setFinished] = useState(false)
  const [currentView, setCurrentView] = useState<
    'home' | 'auth' | 'dashboard'
  >('home')

  const [currentUser, setCurrentUser] = useState<TavaniUser | null>(null)
  const [authToken, setAuthToken] = useState<string | null>(null)
  const [isUploadingPicture, setIsUploadingPicture] = useState(false)
  const [pictureMessage, setPictureMessage] = useState('')
  const [isUploadingCover, setIsUploadingCover] = useState(false)
  const [coverMessage, setCoverMessage] = useState('')
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [editFullName, setEditFullName] = useState('')
  const [editUsername, setEditUsername] = useState('')
  const [isSavingProfile, setIsSavingProfile] = useState(false)
  const [profileEditMessage, setProfileEditMessage] = useState('')
  const [dashboardSection, setDashboardSection] = useState<
    'home' | 'community' | 'learning' | 'marketplace' | 'messages' | 'groups' | 'profile'
  >('home')
  const [memberUsername, setMemberUsername] = useState('')
  const [publicProfile, setPublicProfile] = useState<
    Awaited<ReturnType<typeof getPublicProfile>> | null
  >(null)
  const [isLoadingPublicProfile, setIsLoadingPublicProfile] = useState(false)
  const [publicProfileMessage, setPublicProfileMessage] = useState('')
  const [directoryMembers, setDirectoryMembers] = useState<
    Awaited<ReturnType<typeof getMemberDirectory>>['members']
  >([])
  const [isLoadingDirectory, setIsLoadingDirectory] = useState(false)
  const [directoryMessage, setDirectoryMessage] = useState('')
  // Marketplace state
  const [marketplaceListings, setMarketplaceListings] = useState<
    MarketplaceListing[]
  >([])
  const [isLoadingMarketplace, setIsLoadingMarketplace] = useState(false)
  const [marketplaceMessage, setMarketplaceMessage] = useState('')
  const [marketplaceSearch, setMarketplaceSearch] = useState('')
  const [isCreatingListing, setIsCreatingListing] = useState(false)
  const [isSavingListing, setIsSavingListing] = useState(false)

  // New listing form
  const [listingTitle, setListingTitle] = useState('')
  const [listingDescription, setListingDescription] = useState('')
  const [listingPrice, setListingPrice] = useState('')
  const [listingCategory, setListingCategory] = useState('')
  const [listingType, setListingType] = useState<'product' | 'service'>('product')
  const [listingLocation, setListingLocation] = useState('')
  const [listingImage, setListingImage] = useState<File | null>(null)

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const lineIndexRef = useRef(0)
  const pianoRef = useRef<HTMLAudioElement | null>(null)
  function handleLogin(user: TavaniUser, token: string) {
  localStorage.setItem('tavani_token', token)
  setCurrentUser(user)
  setAuthToken(token)
  setCurrentView('dashboard')
}

  function handleLogout() {
    localStorage.removeItem('tavani_token')
    setCurrentUser(null)
    setAuthToken(null)
    setCurrentView('home')
  }

  async function handleProfilePictureChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0]

    if (!file || !authToken) return

    setPictureMessage('')

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

    if (!allowedTypes.includes(file.type)) {
      setPictureMessage('Please select a JPG, PNG, or WebP image.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setPictureMessage('The image must be 5 MB or smaller.')
      return
    }

    setIsUploadingPicture(true)

    try {
      const result = await uploadProfilePicture(authToken, file)

      setCurrentUser((previousUser) =>
        previousUser
          ? { ...previousUser, profile_picture: result.profile_picture }
          : previousUser
      )

      setPictureMessage('Profile picture uploaded successfully!')
    } catch (error) {
      setPictureMessage(
        error instanceof Error
          ? error.message
          : 'Could not upload the profile picture.'
      )
    } finally {
      setIsUploadingPicture(false)
      event.target.value = ''
    }
  }
    async function handleCoverPhotoChange(
  event: React.ChangeEvent<HTMLInputElement>
) {
  const file = event.target.files?.[0]

  if (!file || !authToken) return

  setCoverMessage('')

  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

  if (!allowedTypes.includes(file.type)) {
    setCoverMessage('Please select a JPG, PNG, or WebP image.')
    return
  }

  if (file.size > 5 * 1024 * 1024) {
    setCoverMessage('The image must be 5 MB or smaller.')
    return
  }

  setIsUploadingCover(true)

  try {
    const result = await uploadCoverPhoto(authToken, file)

    setCurrentUser((previousUser) =>
      previousUser
        ? { ...previousUser, cover_photo: result.cover_photo }
        : previousUser
    )

    setCoverMessage('Cover photo uploaded successfully!')
  } catch (error) {
    setCoverMessage(
      error instanceof Error
        ? error.message
        : 'Could not upload the cover photo.'
    )
  } finally {
    setIsUploadingCover(false)
    event.target.value = ''
  }
}
  async function handleProfileSave(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    if (!authToken) return

    setProfileEditMessage('')
    setIsSavingProfile(true)

    try {
      const result = await updateMyProfile(authToken, {
        full_name: editFullName.trim(),
        username: editUsername.trim(),
      })

      setCurrentUser((previousUser) =>
        previousUser
          ? { ...previousUser, ...result.user }
          : previousUser
      )

      setProfileEditMessage(result.message)
      setIsEditingProfile(false)
    } catch (error) {
      setProfileEditMessage(
        error instanceof Error
          ? error.message
          : 'Could not update your profile.'
      )
    } finally {
      setIsSavingProfile(false)
    }
  }
  async function handlePublicProfileSearch(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault()

    const username = memberUsername.trim()

    if (!username) {
      setPublicProfileMessage('Please enter a username.')
      setPublicProfile(null)
      return
    }

    setIsLoadingPublicProfile(true)
    setPublicProfile(null)
    setPublicProfileMessage('')

    try {
      const profile = await getPublicProfile(username)
      setPublicProfile(profile)
    } catch (error) {
      setPublicProfileMessage(
        error instanceof Error
          ? error.message
          : 'Could not find this member.'
      )
    } finally {
      setIsLoadingPublicProfile(false)
    }
  }
  async function handleLoadDirectory() {
  setIsLoadingDirectory(true)
  setDirectoryMessage('')

  try {
    const result = await getMemberDirectory()
    setDirectoryMembers(result.members)

    if (result.members.length === 0) {
      setDirectoryMessage('No members found yet.')
    }
  } catch (error) {
    setDirectoryMessage(
      error instanceof Error
        ? error.message
        : 'Could not load the member directory.'
    )
  } finally {
    setIsLoadingDirectory(false)
  }
}
  async function handleLoadMarketplace() {
    setIsLoadingMarketplace(true)
    setMarketplaceMessage('')

    try {
      const result = await getMarketplaceListings()
      setMarketplaceListings(result.listings)

      if (result.listings.length === 0) {
        setMarketplaceMessage(
          'No listings yet. Be the first to offer a product or service!'
        )
      }
    } catch (error) {
      setMarketplaceMessage(
        error instanceof Error
          ? error.message
          : 'Could not load Marketplace listings.'
      )
    } finally {
      setIsLoadingMarketplace(false)
    }
  }
  async function handleCreateMarketplaceListing() {
    if (!authToken) {
      setMarketplaceMessage('Please log in to create a listing.')
      return
    }

    const title = listingTitle.trim()
    const description = listingDescription.trim()
    const category = listingCategory.trim()

    if (title.length < 3 || description.length < 10 || category.length < 2) {
      setMarketplaceMessage(
        'Enter a title, a description of at least 10 characters, and a category.'
      )
      return
    }

    const parsedPrice =
      listingPrice.trim() === '' ? null : Number(listingPrice)

    if (
      parsedPrice !== null &&
      (!Number.isFinite(parsedPrice) || parsedPrice <= 0)
    ) {
      setMarketplaceMessage('Enter a valid price greater than zero.')
      return
    }

    const listingData: MarketplaceListingCreate = {
      title,
      description,
      price: parsedPrice,
      currency: 'USD',
      category,
      listing_type: listingType,
      location: listingLocation.trim() || null,
    }

    setIsSavingListing(true)
    setMarketplaceMessage('')

    try {
      const result = await createMarketplaceListing(authToken, listingData)
      if (listingImage) {
        await uploadMarketplaceImage(
          authToken,
          result.listing_id,
          listingImage
        )
      }
      setListingImage(null)
      setListingTitle('')
      setListingDescription('')
      setListingPrice('')
      setListingCategory('')
      setListingLocation('')
      setListingType('product')
      setIsCreatingListing(false)

      await handleLoadMarketplace()
      setMarketplaceMessage(result.message)
    } catch (error) {
      setMarketplaceMessage(
        error instanceof Error
          ? error.message
          : 'Could not create your listing.'
      )
    } finally {
      setIsSavingListing(false)
    }
  }

  useEffect(() => {
    return () => {
      window.speechSynthesis?.cancel()
    }
  }, [])
  useEffect(() => {
    async function restoreSession() {
    const savedToken = localStorage.getItem('tavani_token')

    if (!savedToken) return

    try {
      const user = await getMyProfile(savedToken)

      setCurrentUser(user)
      setAuthToken(savedToken)
      setCurrentView('dashboard')
    } catch (error) {
      console.error('Session restoration failed:', error)
      localStorage.removeItem('tavani_token')
    }
  }

  restoreSession()
 }, [])

  function playWelcome() {
    if (!('speechSynthesis' in window)) {
      alert('Your browser does not support voice narration.')
      return
    }

   window.speechSynthesis.cancel()

    if (pianoRef.current) {
      pianoRef.current.currentTime = 0
      pianoRef.current.volume = 0.12

      pianoRef.current.play().catch(error => {
      console.error('Piano playback failed:', error)
    })
  }

  lineIndexRef.current = 0

    setCurrentLine('')
    setFinished(false)
    setIsSpeaking(true)
    setIsPaused(false)

    const voices = window.speechSynthesis.getVoices()

    const englishVoices = voices.filter(voice =>
      voice.lang.toLowerCase().startsWith('en')
    )

    const femaleVoice =
      englishVoices.find(voice =>
        /female|samantha|victoria|karen|zira|ava|susan|aria|jenny/i.test(voice.name)
      ) || englishVoices[0]

    function speakNextLine() {
      const index = lineIndexRef.current

      if (index >= welcomeLines.length) {
        setIsSpeaking(false)
        setIsPaused(false)
        setFinished(true)
        setCurrentLine('Welcome to TAVANI!')
        return
      }

      const sentence = welcomeLines[index]
      const utterance = new SpeechSynthesisUtterance(sentence)

      utteranceRef.current = utterance
      utterance.lang = 'en-US'
      utterance.rate = 0.92
      utterance.pitch = 1.08
      utterance.volume = 1

      if (femaleVoice) {
        utterance.voice = femaleVoice
      }

      setCurrentLine(sentence)

      utterance.onend = () => {
        lineIndexRef.current += 1
        speakNextLine()
      }

      utterance.onerror = () => {
        setIsSpeaking(false)
        setIsPaused(false)
      }

      window.speechSynthesis.speak(utterance)
    }

    speakNextLine()
  }

  function togglePlayback() {
    if (!('speechSynthesis' in window)) return

     if (!isSpeaking && !isPaused) {
       playWelcome()
       return
     }

     if (isPaused) {
       window.speechSynthesis.resume()

       if (pianoRef.current) {
         pianoRef.current.play().catch(error => {
           console.error('Piano playback failed:', error)
        })
     }

     setIsPaused(false)
     return
   }

   window.speechSynthesis.pause()

   if (pianoRef.current) {
     pianoRef.current.pause()
   }

    setIsPaused(true)
  }

  function stopWelcome() {
    window.speechSynthesis.cancel()


    if (pianoRef.current) {
      pianoRef.current.pause()
      pianoRef.current.currentTime = 0
    }

    setIsSpeaking(false )
    setIsPaused(false)
    setCurrentLine('')
    setFinished(false)

    lineIndexRef.current = 0
  }
  if (currentView === 'auth') {
    return (
      <Auth onLogin={handleLogin} />

    )
  }

  if (currentView === 'dashboard' && currentUser && authToken) {
  const sectionTitles = {
    community: 'Community',
    learning: 'TAVANI Learning',
    marketplace: 'Marketplace',
    messages: 'Messages',
    groups: 'Groups',
    profile: 'My Profile',
  }

  return (
    <div className="auth-dashboard">
      <header className="dashboard-header">
        <h1>TAVANI</h1>
        <button className="auth-logout" onClick={handleLogout}>
          Log out
        </button>
      </header>

      {dashboardSection === 'home' ? (
        <SocialDashboard
         currentUser={currentUser}
         authToken={authToken}
         onNavigate={setDashboardSection}
         onLogout={handleLogout}
       />
       ) : (
        <main className="dashboard-content">
          <button
            className="dashboard-back-button"
            onClick={() => setDashboardSection('home')}
          >
            ← Back to dashboard
          </button>

          <h2>{sectionTitles[dashboardSection]}</h2>

          {dashboardSection === 'community' ? (
  <div className="dashboard-section-panel">
    <h3>Find TAVANI Members</h3>
    <p>Search for another member using their username.</p>

    <form onSubmit={handlePublicProfileSearch}>
      <label htmlFor="member-username">Member username</label>
      <input
        id="member-username"
        type="text"
        value={memberUsername}
        onChange={(event) => setMemberUsername(event.target.value)}
        placeholder="Enter username"
        required
      />

      <button type="submit" disabled={isLoadingPublicProfile}>
        {isLoadingPublicProfile ? 'Searching...' : 'Find Member'}
      </button>
    </form>

    {publicProfileMessage && <p>{publicProfileMessage}</p>}

    {publicProfile && (
      <div className="dashboard-section-panel">
        {publicProfile.profile_picture ? (
          <img
            src={`http://localhost:8001${publicProfile.profile_picture}`}
            alt={`${publicProfile.full_name}'s profile`}
            width="120"
            height="120"
            style={{ borderRadius: '50%', objectFit: 'cover' }}
          />
        ) : (
          <p>No profile picture uploaded.</p>
        )}

        <h3>{publicProfile.full_name}</h3>
        <p>@{publicProfile.username}</p>
        <p>
          Member since:{' '}
          {new Date(publicProfile.created_at).toLocaleDateString()}
        </p>
      </div>
    )}
    <div className="dashboard-section-panel">
      <h3>TAVANI Member Directory</h3>
      <p>Discover people who are part of TAVANI.</p>

      <button
        type="button"
        onClick={handleLoadDirectory}
        disabled={isLoadingDirectory}
      >
        {isLoadingDirectory ? 'Loading members...' : 'Load Member Directory'}
      </button>

      {directoryMessage && <p>{directoryMessage}</p>}

      <div className="dashboard-feature-grid">
        {directoryMembers.map((member) => (
          <div className="dashboard-section-panel" key={member.id}>
            {member.profile_picture ? (
              <img
                src={`http://localhost:8001${member.profile_picture}`}
                alt={`${member.full_name}'s profile`}
                width="80"
                height="80"
                style={{ borderRadius: '50%', objectFit: 'cover' }}
              />
            ) : (
              <p>No profile picture</p>
            )}

            <h3>{member.full_name}</h3>
            <p>@{member.username}</p>
            <p>
              Member since:{' '}
              {new Date(member.created_at).toLocaleDateString()}
            </p>

            <button
              type="button"
              onClick={async () => {
                setIsLoadingPublicProfile(true)
                setPublicProfile(null)
                setPublicProfileMessage('')

                try {
                  const profile = await getPublicProfile(member.username)
                  setPublicProfile(profile)
                } catch (error) {
                  setPublicProfileMessage(
                    error instanceof Error
                      ? error.message
                      : 'Could not open this member profile.'
                  )
                } finally {
                  setIsLoadingPublicProfile(false)
                }
              }}
              disabled={isLoadingPublicProfile}
            >
              View Profile
            </button>
          </div>
        ))}
      </div>
    </div>
  </div>
) : dashboardSection === 'profile' ? (
  <div className="dashboard-section-panel">
    <h3>Your Profile</h3>

<div className="tavani-profile-header">
  <div
    className="tavani-cover-photo"
    style={{
      backgroundImage: currentUser.cover_photo
        ? `url(http://localhost:8001${currentUser.cover_photo})`
        : 'none',
    }}
  >
    <label htmlFor="cover-photo-upload" className="cover-edit-button">
      {isUploadingCover ? 'Uploading...' : 'Edit Cover Photo'}
    </label>
  </div>

  <div className="tavani-profile-info">
    {currentUser.profile_picture ? (
      <img
        src={`http://localhost:8001${currentUser.profile_picture}`}
        alt="Your TAVANI profile"
        className="tavani-profile-avatar"
      />
    ) : (
      <div className="tavani-profile-avatar avatar-placeholder">
        {currentUser.full_name.charAt(0).toUpperCase()}
      </div>
    )}

    <div>
      <h2>{currentUser.full_name}</h2>
      <p>@{currentUser.username}</p>
    </div>
  </div>
</div>

<input
  id="cover-photo-upload"
  type="file"
  accept="image/jpeg,image/png,image/webp"
  onChange={handleCoverPhotoChange}
  disabled={isUploadingCover}
  hidden
/>

{coverMessage && <p>{coverMessage}</p>}

    <button
      type="button"
      onClick={() => {
        setEditFullName(currentUser.full_name)
        setEditUsername(currentUser.username)
        setProfileEditMessage('')
        setIsEditingProfile(true)
      }}
    >
      Edit Profile Details
    </button>

    {isEditingProfile && (
      <form onSubmit={handleProfileSave}>
        <h3>Edit Your Details</h3>

        <label htmlFor="edit-full-name">Full Name</label>
        <input
          id="edit-full-name"
          type="text"
          value={editFullName}
          onChange={(event) => setEditFullName(event.target.value)}
          required
        />

        <label htmlFor="edit-username">Username</label>
        <input
          id="edit-username"
          type="text"
          value={editUsername}
          onChange={(event) => setEditUsername(event.target.value)}
          required
        />

        <button type="submit" disabled={isSavingProfile}>
          {isSavingProfile ? 'Saving...' : 'Save Changes'}
        </button>

        <button
          type="button"
          onClick={() => setIsEditingProfile(false)}
          disabled={isSavingProfile}
        >
          Cancel
        </button>
      </form>
    )}

    {profileEditMessage && <p>{profileEditMessage}</p>}

    <hr />
<div
  style={{
    width: '100%',
    height: '220px',
    backgroundColor: '#dbeafe',
    backgroundImage: currentUser.cover_photo
      ? `url(http://localhost:8001${currentUser.cover_photo})`
      : 'none',
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    borderRadius: '12px',
    position: 'relative',
    marginBottom: '20px',
  }}
>
  <label
    htmlFor="cover-photo-upload"
    style={{
      position: 'absolute',
      right: '15px',
      bottom: '15px',
      background: 'white',
      padding: '10px 15px',
      borderRadius: '8px',
      cursor: 'pointer',
    }}
  >
     {isUploadingCover ? 'Uploading...' : 'Edit Cover Photo'}
    </label>
  </div>

 <input
  id="cover-photo-upload"
  type="file"
  accept="image/jpeg,image/png,image/webp"
  onChange={handleCoverPhotoChange}
  disabled={isUploadingCover}
  style={{ display: 'none' }}
 />

 {coverMessage && <p>{coverMessage}</p>}

    <h3>Profile Picture</h3>

    <label htmlFor="profile-picture">
      {currentUser.profile_picture
        ? 'Edit Profile Picture'
        : 'Add Profile Picture'}
    </label>

    <input
      id="profile-picture"
      type="file"
      accept="image/jpeg,image/png,image/webp"
      onChange={handleProfilePictureChange}
      disabled={isUploadingPicture}
    />

    {isUploadingPicture && <p>Uploading picture...</p>}
    {pictureMessage && <p>{pictureMessage}</p>}
   </div>
 ) : dashboardSection === 'marketplace' ? (
   <div className="dashboard-section-panel">

    <h3>TAVANI Marketplace</h3>
    <p>Discover products and services offered by the TAVANI community.</p>

    <button
      type="button"
      onClick={() => {
        setIsCreatingListing(!isCreatingListing)
        setMarketplaceMessage('')
      }}
    >
      {isCreatingListing ? 'Close Listing Form' : 'Create a Listing'}
    </button>

    <button
      type="button"
      onClick={handleLoadMarketplace}
      disabled={isLoadingMarketplace}
    >
      {isLoadingMarketplace ? 'Loading...' : 'Refresh Listings'}
    </button>

    {isCreatingListing && (
      <form
        onSubmit={(event) => {
          event.preventDefault()
          handleCreateMarketplaceListing()
        }}
      >
        <h3>Publish a Product or Service</h3>

        <label htmlFor="listing-title">Listing Title</label>
        <input
          id="listing-title"
          type="text"
          value={listingTitle}
          onChange={(event) => setListingTitle(event.target.value)}
          minLength={3}
          maxLength={150}
          required
        />

        <label htmlFor="listing-description">Description</label>
        <textarea
          id="listing-description"
          value={listingDescription}
          onChange={(event) => setListingDescription(event.target.value)}
          minLength={10}
          maxLength={5000}
          rows={5}
          required
        />

        <label htmlFor="listing-type">What are you offering?</label>
        <select
          id="listing-type"
          value={listingType}
          onChange={(event) =>
            setListingType(event.target.value as 'product' | 'service')
          }
        >
          <option value="product">Product</option>
          <option value="service">Service</option>
        </select>

        <label htmlFor="listing-category">Category</label>
        <input
          id="listing-category"
          type="text"
          value={listingCategory}
          onChange={(event) => setListingCategory(event.target.value)}
          minLength={2}
          maxLength={100}
          placeholder="Example: Electronics, Clothing, Education"
          required
        />

        <label htmlFor="listing-price">Price in USD (optional)</label>
        <input
          id="listing-price"
          type="number"
          min="0.01"
          step="0.01"
          value={listingPrice}
          onChange={(event) => setListingPrice(event.target.value)}
          placeholder="Leave blank if free or price is negotiable"
        />

        <label htmlFor="listing-location">Location (optional)</label>
        <input
          id="listing-location"
          type="text"
          value={listingLocation}
          onChange={(event) => setListingLocation(event.target.value)}
          maxLength={150}
          placeholder="City or service area"
        />

        <label htmlFor="listing-image">Product photo (optional)</label>
        <input
          id="listing-image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) =>
            setListingImage(event.target.files?.[0] ?? null)
          }
        />
        <p>JPG, PNG, or WebP. Maximum 5 MB.</p>
        <button type="submit" disabled={isSavingListing}>
          {isSavingListing ? 'Publishing...' : 'Publish Listing'}
        </button>
      </form>
    )}

    {marketplaceMessage && <p>{marketplaceMessage}</p>}

    <label htmlFor="marketplace-search">Search Marketplace</label>
    <input
      id="marketplace-search"
      type="search"
      value={marketplaceSearch}
      onChange={(event) => setMarketplaceSearch(event.target.value)}
      placeholder="Search products, services or categories"
    />

    <div className="marketplace-listings">
      {marketplaceListings
        .filter((listing) => {
          const search = marketplaceSearch.trim().toLowerCase()

          if (!search) return true

          return [
            listing.title,
            listing.description,
            listing.category,
            listing.listing_type,
            listing.location || '',
          ].some((value) => value.toLowerCase().includes(search))
        })
        .map((listing) => (
          <article className="marketplace-listing-card" key={listing.id}>
          {listing.image_path && (
           <img
             src={`http://localhost:8001${listing.image_path}`}
             alt={listing.title}
             className="marketplace-listing-image"
           />
         )}
         <h4>{listing.title}</h4>

            <p>
              <strong>Type:</strong> {listing.listing_type}
            </p>

            <p>
              <strong>Category:</strong> {listing.category}
            </p>

            <p>{listing.description}</p>

            <p>
              <strong>Price:</strong>{' '}
              {listing.price !== null
                ? new Intl.NumberFormat('en-US', {
                    style: 'currency',
                    currency: listing.currency || 'USD',
                  }).format(Number(listing.price))
                : 'Contact seller'}
            </p>

            {listing.location && (
              <p>
                <strong>Location:</strong> {listing.location}
              </p>
            )}

            <p>
              <small>
                Seller #{listing.seller_id} ·{' '}
                {new Date(listing.created_at).toLocaleDateString()}
              </small>
            </p>
          </article>
        ))}

      {!isLoadingMarketplace &&
        marketplaceListings.length > 0 &&
        marketplaceListings.filter((listing) => {
          const search = marketplaceSearch.trim().toLowerCase()

          return (
            !search ||
            [
              listing.title,
              listing.description,
              listing.category,
              listing.listing_type,
              listing.location || '',
            ].some((value) => value.toLowerCase().includes(search))
          )
        }).length === 0 && <p>No listings match your search.</p>}
    </div>
  </div>
) : (

            <div className="dashboard-section-panel">
              <h3>We're preparing this section.</h3>
              <p>
                This is the starting point for {sectionTitles[dashboardSection]}.
                We'll build its features step by step.
              </p>
            </div>
          )}
        </main>
      )}
    </div>
  )
}

  return (
    <div className="tavani-app">


      <audio
        ref={pianoRef}
        src="/audio/tavani-cinematic.wav"
        preload="auto"
      />

      <header className="navbar">
        <a href="#home" className="brand">
          <span className="brand-icon">T</span>
          <span>TAVANI</span>
        </a>

        <nav className="nav-links">
          <a href="#home">Home</a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </nav>

        <div className="nav-actions">
  <a
    href="#login"
    className="login-link"
    onClick={(event) => {
      event.preventDefault()
      setCurrentView('auth')
    }}
  >
    Log in
  </a>

  <a
    href="#join"
    className="signup-button"
    onClick={(event) => {
      event.preventDefault()
      setCurrentView('auth')
    }}
  >
    Get Started
  </a>
        </div>
      </header>

      <main>
        <section className="hero-section" id="home">
          <div className="hero-content">
            <span className="eyebrow">WELCOME TO TAVANI</span>

            <h1>
              One platform.
              <br />
              <span>Many ways to connect.</span>
            </h1>

            <h2 className="mission-line">
              TAVANI brings the world together.
            </h2>

            <p className="hero-description">
              Connect with people, share your moments, communicate
              with friends, and discover your world — all in one place.
            </p>

            <div className="hero-actions">
              <a href="#join" className="primary-button">
                Join TAVANI
              </a>

              <a href="#features" className="secondary-button">
                Explore Features
              </a>
            </div>

            <div className="welcome-player">
              <span className="eyebrow">A MESSAGE FROM TAVANI</span>

              <h3>Discover a world of connection.</h3>

              <p className="welcome-caption" aria-live="polite">
                {currentLine || 'Press play to hear our welcome message.'}
              </p>

              <div className="welcome-controls">
                <button
                  className="primary-button"
                  onClick={togglePlayback}
                >
                  {isPaused
                    ? 'Resume'
                    : isSpeaking
                      ? 'Pause'
                      : finished
                        ? 'Play Again'
                        : '▶ Play Welcome'}
                </button>

                <button
                  className="secondary-button"
                  onClick={stopWelcome}
                >
                  Stop
                </button>
              </div>

              {finished && (
                <a href="#join" className="welcome-join">
                  Join TAVANI →
                </a>
              )}
            </div>

            <p className="hero-tagline">
              Connect. Communicate. Navigate.
            </p>
          </div>

          <div className="hero-visual">
            <div className="visual-circle">
              <div className="visual-card">
                <div className="visual-logo">T</div>
                <h2>Your world, connected.</h2>
                <p>Discover. Share. Communicate.</p>

                <div className="visual-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="features-section" id="features">
          <div className="section-heading">
            <span className="eyebrow">WHAT YOU CAN DO</span>
            <h2>Everything starts with connection.</h2>

            <p>
              TAVANI is being built to bring your digital world
              together in one platform.
            </p>
          </div>

          <div className="feature-grid">
            <article className="feature-card">
              <div className="feature-icon">01</div>
              <h3>Connect</h3>

              <p>
                Find people, build friendships, follow creators,
                and grow your community.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-icon">02</div>
              <h3>Communicate</h3>

              <p>
                Share messages and build meaningful conversations
                with people who matter.
              </p>
            </article>

            <article className="feature-card">
              <div className="feature-icon">03</div>
              <h3>Navigate</h3>

              <p>
                Explore places and discover new ways to move
                around your world.
              </p>
            </article>
          </div>
        </section>

        <section className="about-section" id="about">
          <span className="eyebrow">OUR VISION</span>

          <h2>Technology that brings people closer.</h2>

          <p>
            We are building TAVANI with a vision of making
            communication, connection, and useful technology
            accessible to more people around the world.
          </p>
        </section>

          <section className="join-section" id="join">
          <span className="eyebrow">COMING SOON</span>

          <h2>A new world of connection is coming.</h2>

          <p>
            TAVANI is bringing social networking, video sharing,
            private messaging, and an online marketplace together
            in one platform.
          </p>

          <p>Connect. Share. Discover. Trade.</p>

          <EarlyAccessForm />
        </section>
      </main>

      <footer className="footer">
        <a href="#home" className="brand">
          <span className="brand-icon">T</span>
          <span>TAVANI</span>
        </a>

        <p>Connect. Communicate. Navigate.</p>

        <span>© 2026 TAVANI. All rights reserved.</span>
      </footer>
    </div>
  )
}

export default App
