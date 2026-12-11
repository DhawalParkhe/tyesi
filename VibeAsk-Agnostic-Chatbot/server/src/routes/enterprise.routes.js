import { Router } from 'express'

export const enterpriseRouter = Router()

/**
 * POST /api/enterprise/sso/login
 * Initiate SAML/SSO Login
 */
enterpriseRouter.post('/sso/login', (req, res) => {
  const { domain } = req.body
  if (!domain) return res.status(400).json({ error: 'Enterprise domain is required' })
  if (!process.env.SAML_ENTRY_POINT || !process.env.SAML_ISSUER) {
    return res.status(503).json({ error: 'Enterprise SSO is not configured' })
  }
  res.status(501).json({ error: 'SAML/SSO provider configuration detected, but callback integration is not yet enabled' })
})
