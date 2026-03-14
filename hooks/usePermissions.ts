'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PERMISSIONS } from '@/lib/constants/roles'
import type { UserRole } from '@/lib/supabase/types'
import { demoUser, isDemoMode } from '@/lib/demo'

type Resource = keyof typeof PERMISSIONS[UserRole]
type Action = string

interface PermissionsState {
  role: UserRole | null
  pharmacyId: string | null
  isLoading: boolean
  can: (action: Action, resource: Resource) => boolean
  isAdmin: () => boolean
}

export function usePermissions(): PermissionsState {
  const demoEnabled = isDemoMode()
  const [role, setRole] = useState<UserRole | null>(demoEnabled ? demoUser.role : null)
  const [pharmacyId, setPharmacyId] = useState<string | null>(demoEnabled ? demoUser.pharmacyId : null)
  const [isLoading, setIsLoading] = useState(!demoEnabled)

  useEffect(() => {
    if (demoEnabled) {
      return
    }

    const supabase = createClient()

    async function loadProfile() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { setIsLoading(false); return }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, pharmacy_id')
        .eq('id', user.id)
        .single<{ role: string; pharmacy_id: string | null }>()

      if (profile) {
        setRole(profile.role as UserRole)
        setPharmacyId(profile.pharmacy_id)
      }
      setIsLoading(false)
    }

    loadProfile()
  }, [demoEnabled])

  function can(action: Action, resource: Resource): boolean {
    if (!role) return false
    const allowed = PERMISSIONS[role]?.[resource] as string[] | undefined
    return allowed?.includes(action) ?? false
  }

  function isAdmin(): boolean {
    return role === 'super_admin' || role === 'pharmacy_admin'
  }

  return { role, pharmacyId, isLoading, can, isAdmin }
}
