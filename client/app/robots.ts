import { MetadataRoute } from 'next';

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.mylegalteam.cv').replace(/\/+$/, '');

export default function robots(): MetadataRoute.Robots {
  const confidentialDisallows = [
    '/admin',
    '/admin/*',
    '/workspace',
    '/workspace/*',
    '/auth',
    '/auth/*',
    '/verify',
    '/verify/*',
    '/api',
    '/api/*',
  ];

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: confidentialDisallows,
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: confidentialDisallows,
      },
      {
        userAgent: 'Bingbot',
        allow: '/',
        disallow: confidentialDisallows,
      },
      {
        userAgent: 'OAI-SearchBot',
        allow: '/',
        disallow: confidentialDisallows,
      },
      {
        userAgent: 'ChatGPT-User',
        allow: '/',
        disallow: confidentialDisallows,
      },
      {
        userAgent: 'PerplexityBot',
        allow: '/',
        disallow: confidentialDisallows,
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
