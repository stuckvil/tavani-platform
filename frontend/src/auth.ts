const API_BASE = '/api'EEE

export interface TavaniUser {
  id: number
  full_name: string
  username: string
  email: string
  profile_picture?: string | null
  created_at?: string
}

export interface RegisterData {
  full_name: string
  username: string
  email: string
  password: string
}

export interface LoginData {
  email: string
  password: string
}

export interface LoginResponse {
  message: string
  access_token: string
  token_type: string
  user: TavaniUser
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      ...(options.body instanceof FormData
        ? {}
        : { 'Content-Type': 'application/json' }),
      ...options.headers,
    },

  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.detail || 'Something went wrong. Please try again.')
  }

  return data as T
 }

export function registerUser(data: RegisterData) {
  return apiRequest<{ message: string; user: TavaniUser }>(
    '/users/register',
    {
      method: 'POST',
      body: JSON.stringify(data),
    }
  )
}

export function loginUser(data: LoginData) {
  return apiRequest<LoginResponse>('/users/login', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function getMyProfile(token: string) {
  return apiRequest<TavaniUser>('/users/me', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}
export function updateMyProfile(
  token: string,
  data: { full_name: string; username: string }
) {
  return apiRequest<{
    message: string
    user: TavaniUser
  }>('/users/me', {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })
}
export async function uploadProfilePicture(
  token: string,
  file: File
): Promise<{ message: string; profile_picture: string }> {
  const formData = new FormData()
  formData.append('image', file)

  const response = await fetch(
    `${API_BASE}/users/me/profile-picture`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    }
  )

  const data = await response.json()

  if (!response.ok) {
    throw new Error(
      data.detail || 'Profile picture upload failed.'
    )
  }

  return data
}
export function getPublicProfile(username: string) {
  return apiRequest<{
    id: number
    full_name: string
    username: string
    profile_picture: string | null
    created_at: string
  }>(`/users/${encodeURIComponent(username)}`)
}

export function getMemberDirectory() {
  return apiRequest<{
    members: {
      id: number
      full_name: string
      username: string
      profile_picture: string | null
      created_at: string
    }[]
  }>('/users/directory')
}
export interface MarketplaceListing {
  id: number
  seller_id: number
  title: string
  description: string
  price: number | null
  currency: string
  category: string
  listing_type: 'product' | 'service'
  image_path: string | null
  location: string | null
  is_active: boolean
  created_at: string
}

export interface MarketplaceListingCreate {
  title: string
  description: string
  price: number | null
  currency: string
  category: string
  listing_type: 'product' | 'service'
  location: string | null
}

export function getMarketplaceListings() {
  return apiRequest<{ listings: MarketplaceListing[] }>('/marketplace/')
}

export function createMarketplaceListing(
  token: string,
  data: MarketplaceListingCreate
) {

  return apiRequest<{
    message: string
    listing_id: number
  }>('/marketplace/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })
}

export function uploadMarketplaceImage(
  token: string,
  listingId: number,
  image: File
) {
  const formData = new FormData()
  formData.append('image', image)

  return apiRequest<{
    message: string
    image_path: string
  }>(`/marketplace/${listingId}/image`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  })
}
// =====================================
// TAVANI CONTENT ENGINE
// =====================================

export interface ContentItem {
  id: number
  author_id: number
  content_type: 'post' | 'video' | 'reel' | 'story'
  caption: string | null
  body: string | null
  visibility: 'public' | 'followers' | 'private'
  status: 'draft' | 'published' | 'archived'
  published_at: string | null
  expires_at: string | null
  created_at: string
  updated_at: string
}

export interface ContentCreateData {
  content_type: 'post' | 'video' | 'reel' | 'story'
  caption?: string
  body?: string
  visibility?: 'public' | 'followers' | 'private'
  status?: 'draft' | 'published' | 'archived'
}

export function getContentFeed(token: string) {
  return apiRequest<ContentItem[]>('/content/', {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })
}

export function createContent(
  token: string,
  data: ContentCreateData
) {
  return apiRequest<ContentItem>('/content/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  })
}
