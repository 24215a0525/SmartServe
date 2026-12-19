import { describe, expect, it } from 'vitest';
import {
  haversineDistanceKm,
  normalizeDistanceScore,
  normalizeRatingScore,
  rankProfessionals,
} from '../lib/recommendation';

describe('AI-Based Professional Recommendation Engine', () => {
  it('computes Haversine distance accurately and handles missing coords safely', () => {
    expect(haversineDistanceKm(17.385, 78.4867, 17.385, 78.4867)).toBe(0);
    expect(haversineDistanceKm(null, 78.4, 17.3, 78.4)).toBeNull();
    const dist = haversineDistanceKm(17.385, 78.4867, 17.44, 78.498);
    expect(dist).toBeGreaterThan(5);
    expect(dist).toBeLessThan(8);
  });

  it('normalizes rating and distance safely', () => {
    expect(normalizeRatingScore(0, 0)).toBe(65);
    expect(normalizeRatingScore(5, 12)).toBe(100);
    expect(normalizeDistanceScore(null, 15)).toBe(50);
    expect(normalizeDistanceScore(0, 15)).toBe(100);
    expect(normalizeDistanceScore(15, 15)).toBe(0);
  });

  it('filters out unverified professionals and ranks verified ones by weighted score', () => {
    const pros = [
      {
        id: 'unverified-pro',
        full_name: 'Unverified User',
        verification_status: 'pending',
        is_available: true,
        avg_rating: 5,
        total_reviews: 20,
        skills: ['wiring', 'mcb'],
        services: [{ service_id: 'svc-elec', custom_price: 400 }],
      },
      {
        id: 'far-low-pro',
        full_name: 'Distant Pro',
        verification_status: 'verified',
        is_available: false,
        avg_rating: 3.6,
        total_reviews: 5,
        completed_jobs: 5,
        on_time_rate: 0.75,
        latitude: 17.5,
        longitude: 78.6,
        service_radius_km: 25,
        skills: ['fan'],
        services: [{ service_id: 'svc-elec', custom_price: 450 }],
      },
      {
        id: 'top-pro',
        full_name: 'Top Match Pro',
        verification_status: 'verified',
        is_available: true,
        avg_rating: 4.9,
        total_reviews: 32,
        completed_jobs: 48,
        on_time_rate: 0.96,
        latitude: 17.39,
        longitude: 78.49,
        service_radius_km: 15,
        skills: ['wiring', 'mcb', 'short circuit'],
        services: [{ service_id: 'svc-elec', custom_price: 400 }],
      },
    ];

    const ranked = rankProfessionals(pros, {
      serviceId: 'svc-elec',
      serviceName: 'Electrical Work',
      serviceSlug: 'electrical',
      problemDescription: 'MCB keeps tripping and wiring sparked near switchboard',
      customerLat: 17.385,
      customerLng: 78.4867,
      isEmergency: false,
    });

    expect(ranked).toHaveLength(2);
    expect(ranked[0].id).toBe('top-pro');
    expect(ranked[0].score).toBeGreaterThan(ranked[1].score);
    expect(ranked[0].reasons.length).toBeGreaterThan(0);
    expect(ranked[0].summaryReason).toContain('Recommended because this professional');
    expect(ranked[0].summaryReason).toContain('Electrical Work');
  });

  it('excludes unavailable professionals in emergency mode', () => {
    const pros = [
      {
        id: 'offline-pro',
        verification_status: 'verified',
        is_available: false,
        services: [{ service_id: 'svc-plumb' }],
      },
    ];

    const ranked = rankProfessionals(pros, {
      serviceId: 'svc-plumb',
      serviceSlug: 'plumbing',
      isEmergency: true,
    });
    expect(ranked).toHaveLength(0);
  });

  it('filters by locality/city when GPS coordinates are absent without inventing distance', () => {
    const pros = [
      {
        id: 'madhapur-pro',
        verification_status: 'verified',
        is_available: true,
        avg_rating: 4.7,
        total_reviews: 10,
        service_city: 'Hyderabad',
        service_locality: 'Madhapur',
        service_areas: ['Madhapur', 'Kondapur'],
        services: [{ service_id: 'svc-plumb', custom_price: 350 }],
      },
      {
        id: 'other-city-pro',
        verification_status: 'verified',
        is_available: true,
        avg_rating: 4.9,
        total_reviews: 40,
        service_city: 'Warangal',
        service_locality: 'Kazipet',
        service_areas: ['Kazipet'],
        services: [{ service_id: 'svc-plumb', custom_price: 300 }],
      },
    ];

    const ranked = rankProfessionals(pros, {
      serviceId: 'svc-plumb',
      serviceName: 'Plumbing',
      serviceSlug: 'plumbing',
      customerCity: 'Hyderabad',
      customerLocality: 'Madhapur',
    });

    expect(ranked).toHaveLength(1);
    expect(ranked[0].id).toBe('madhapur-pro');
    expect(ranked[0].distanceKm).toBeNull();
    expect(ranked[0].reasons.some((r) => r.includes('Serves your selected locality'))).toBe(true);
  });
});
