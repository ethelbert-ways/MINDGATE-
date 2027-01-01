# Notifications, PWA and account recovery
- Private in-app notifications are owner-scoped with RLS. Review changes, completed reports, 10-minute processing delays and terminal failures create persistent notices.
- The dashboard receives Realtime events and uses a 45-second visible-tab refresh fallback.
- Browser push is an optional second channel; the inbox works without VAPID configuration.
- Configure Vercel variables: NEXT_PUBLIC_VAPID_PUBLIC_KEY (public), VAPID_PRIVATE_KEY (server-only), VAPID_SUBJECT (operator-controlled mailto/contact URI). Generate keys locally in a trusted environment. Never commit the private key. Redeploy after configuration.
- Next.js serves /manifest.webmanifest. /sw.js handles push and an offline fallback. Authenticated routes, APIs and private data are not cached.
- iOS users can use Share → Add to Home Screen where supported.
- Password reset already uses Supabase Auth resetPasswordForEmail and updateUser. The callback exchanges the one-time PKCE code. Configure Supabase Auth URL allow-list and email template for production /auth/callback and /reset-password. Test with a dedicated test account.
