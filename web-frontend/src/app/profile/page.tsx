import type { Metadata } from 'next'
import { ProfileWorkspace } from '@/components/profile/ProfileWorkspace'

export const metadata: Metadata = {
  title: 'My Profile | Seedha',
  description: 'Your saved properties, activity and preferences in one place.',
}

export default function ProfilePage() {
  return <ProfileWorkspace name="" email="" />
}
