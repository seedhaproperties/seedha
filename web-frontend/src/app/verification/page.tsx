import { OwnerVerification } from '@/components/services/OwnerVerification'

export const metadata = {
  title: 'Verify Owner | Seedha',
  description: 'Prepare a rental home and owner verification draft from a saved property or a new address.',
}

export default function VerificationPage() {
  return <OwnerVerification />
}
