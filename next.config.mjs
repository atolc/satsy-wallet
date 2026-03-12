/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone', // Para builds Docker optimizados
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
