import ListingExplorer from '@/components/properties/ListingExplorer'

export const metadata = {
  title: 'Sharing Flat | Seedha',
  description: 'Browse private and shared rooms in flats around Hyderabad.',
}

export default function SharingFlatPage() {
  return <ListingExplorer mode="flatmates" />
}
