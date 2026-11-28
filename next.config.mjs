const basePath=(process.env.SITE_BASE || '').replace(/\/$/,'')
export default {
  output: 'export',
  trailingSlash: true,
  basePath,
  env: { SITE_BASE: basePath },
  devIndicators: false,
  agentRules: false,
  experimental: { globalNotFound: true },
}
