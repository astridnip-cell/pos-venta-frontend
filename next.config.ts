/** @type {import('next').NextConfig} */
const nextConfig = {
  // Wompi no acepta "localhost" como dirección de regreso del pago, así que en
  // desarrollo la tienda también se abre en http://velora.lvh.me:3000 (apunta a este computador).
  allowedDevOrigins: ["velora.lvh.me"],
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '1337',
        pathname: '/uploads/**',
      },
      // Fotos de productos guardadas en Cloudinary (backend publicado en internet)
      {
        protocol: "https",
        hostname: "res.cloudinary.com"
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com"
      },
      {
        protocol: "https",
        hostname: "images.pexels.com"
      }
    ],
  },
};

export default nextConfig;