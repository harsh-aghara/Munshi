import { getFeatureAvailability } from '@/server/env';

/**
 * Health check route.
 * Accessible without authentication; reports non-secret integration availability.
 */
export async function GET() {
  return Response.json({
    ok: true,
    version: '4.0',
    service: 'munshi-backend',
    timestamp: new Date().toISOString(),
    features: getFeatureAvailability(),
  });
}
