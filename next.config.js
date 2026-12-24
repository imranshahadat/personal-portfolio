/** @type {import('next').NextConfig} */
const nextConfig = {
    // `pg` is a native CJS driver — keep it out of the server bundle.
    serverComponentsExternalPackages: ['pg'],
}

module.exports = nextConfig
