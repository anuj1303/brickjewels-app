import ProductCard from './ProductCard.jsx'

function SkeletonCard() {
  return (
    <div className="bg-jewel-card border border-jewel-border rounded-xl overflow-hidden">
      <div className="aspect-square skeleton" />
      <div className="p-3.5 space-y-2">
        <div className="h-2.5 skeleton rounded w-1/3" />
        <div className="h-4 skeleton rounded w-4/5" />
        <div className="h-3 skeleton rounded w-2/5" />
        <div className="flex justify-between items-center pt-1">
          <div className="h-5 skeleton rounded w-1/3" />
          <div className="h-7 skeleton rounded w-14" />
        </div>
      </div>
    </div>
  )
}

export default function ProductGrid({ products, loading, onProductClick }) {
  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }

  if (!products.length) return null

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4 gap-4">
      {products.map((product) => (
        <ProductCard
          key={product.product_id}
          product={product}
          onClick={onProductClick}
        />
      ))}
    </div>
  )
}
