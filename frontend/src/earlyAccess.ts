export interface EarlyAccessData {
  full_name: string
  email: string
  marketing_consent: boolean
}

export interface EarlyAccessResponse {
  message: string
  id: number
}

export async function joinEarlyAccess(
  data: EarlyAccessData
): Promise<EarlyAccessResponse> {
  const response = await fetch('/api/early-access/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(data),
  })

  const result = await response.json()

  if (!response.ok) {
    throw new Error(result.detail || 'Unable to join the early-access list.')
  }

  return result as EarlyAccessResponse
}
