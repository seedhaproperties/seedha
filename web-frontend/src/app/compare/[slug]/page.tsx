import ComparisonDetailClient from '@/components/properties/ComparisonDetailClient'
import { comparisonProperties } from '@/data/comparison-properties'

export function generateStaticParams() {
  return comparisonProperties.map(({ id }) => ({ slug: id }))
}

export default async function ComparisonListing({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const item = comparisonProperties.find(({ id }) => id === slug) ?? null
  return <ComparisonDetailClient slug={slug} fallbackItem={item} />
}
