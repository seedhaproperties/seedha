export const attributes = ['Price', 'Area', 'BHK', 'Bathrooms', 'Furnishing', 'Parking', 'Floor', 'Price/sqft', 'Possession', 'Year Built'] as const
export const amenityNames = ['Gym', 'Swimming Pool', 'Parking', 'Security', 'Lift', 'Power Backup', 'Clubhouse', 'WiFi'] as const
export type ComparisonProperty = {
  id: string
  title: string
  location: string
  price: string
  status: 'For Sale' | 'For Rent' | 'Commercial'
  image: string
  facts: Partial<Record<Exclude<(typeof attributes)[number], 'Price'>, string>>
  amenities?: Partial<Record<(typeof amenityNames)[number], boolean>>
}

const photo = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=960&q=85`
export const baseline: ComparisonProperty = {
  id: 'vizag-apartment', title: '3 BHK Apartment', location: 'Madhurawada, Vizag', status: 'For Sale', price: '₹85,00,000',
  image: photo('photo-1545324418-cc1a3fa10c00'),
  facts: { Area: '1450 sq.ft', BHK: '3 BHK', Bathrooms: '2', Furnishing: 'Semi Furnished', Parking: 'Available', Floor: '8th', 'Price/sqft': '₹5,862', Possession: 'Ready to Move', 'Year Built': '2020' },
  amenities: { Gym: true, 'Swimming Pool': true, Parking: true, Security: true, Lift: true, 'Power Backup': true, Clubhouse: false, WiFi: false },
}
export const candidates: ComparisonProperty[] = [
  {
    id: 'gajuwaka-house', title: '2 BHK Independent House', location: 'Gajuwaka, Vizag', price: '₹15,000/month', status: 'For Rent',
    image: photo('photo-1613977257363-707ba9348227'),
    facts: { Area: '1200 sq.ft', BHK: '2 BHK', Bathrooms: '2', Furnishing: 'Semi Furnished', Parking: 'Available', Floor: 'Ground' },
    amenities: { Gym: false, 'Swimming Pool': false, Parking: true, Security: true, Lift: false, 'Power Backup': true, Clubhouse: false, WiFi: false },
  },
  { id: 'gachibowli-villa', title: '4 BHK Premium Villa', location: 'Gachibowli, Hyderabad', price: '₹1,85,00,000', status: 'For Sale', image: photo('photo-1613490493576-7fde63acd811'), facts: { BHK: '4 BHK' } },
  { id: 'kondapur-flat', title: '3 BHK Flat', location: 'Kondapur, Hyderabad', price: '₹22,000/month', status: 'For Rent', image: photo('photo-1600210492486-724fe5c67fb0'), facts: { BHK: '3 BHK' } },
  { id: 'madhapur-apartment', title: '2 BHK Apartment', location: 'Madhapur, Hyderabad', price: '₹65,00,000', status: 'For Sale', image: photo('photo-1460317442991-0ec209397118'), facts: { BHK: '2 BHK' } },
  { id: 'hitec-office', title: 'Premium Office Space', location: 'HITEC City, Hyderabad', price: '₹45,000/month', status: 'Commercial', image: photo('photo-1497366754035-f200968a6e72'), facts: {} },
]
export const comparisonProperties = [baseline, ...candidates]
export const comparisonHref = (id: string) => `/compare/${id}`
