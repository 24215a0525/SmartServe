/**
 * SmartServe Transparent AI-Based Professional Recommendation Engine
 *
 * Weighted Multi-Criteria Scoring (normalized 0–100):
 * Normal mode:
 *   Score = (0.25 * Rating) + (0.20 * Distance) + (0.20 * Availability) + (0.20 * Skills) + (0.15 * Performance)
 *
 * Emergency mode (prioritizes proximity and immediate readiness):
 *   Score = (0.15 * Rating) + (0.40 * Distance) + (0.25 * Availability) + (0.10 * Skills) + (0.10 * Performance)
 *
 * Distance normalization:
 *   Uses Haversine great-circle distance (km) when both customer and professional coordinates exist.
 *   Normalized linearly inside service radius R (default 15 km, max 25 km):
 *   DistanceScore = max(0, 100 * (1 - distanceKm / maxRadiusKm))
 *   If coordinates are unavailable, assigns a neutral fallback score (50) and notes distance as unverified.
 */

const SERVICE_KEYWORDS = {
  electrical: ['wiring', 'switch', 'spark', 'mcb', 'short circuit', 'fan', 'light', 'socket', 'inverter', 'breaker'],
  plumbing: ['leak', 'tap', 'pipe', 'drain', 'flush', 'tank', 'geyser', 'sink', 'valve', 'clog', 'water'],
  cleaning: ['deep clean', 'kitchen', 'bathroom', 'sofa', 'floor', 'window', 'dust', 'sanitize', 'stain', 'balcony'],
  painting: ['paint', 'wall', 'putty', 'primer', 'waterproof', 'damp', 'texture', 'ceiling', 'crack', 'exterior'],
  carpentry: ['door', 'hinge', 'wardrobe', 'table', 'drawer', 'lock', 'bed', 'shelf', 'wood', 'cabinet'],
  'appliance-repair': ['ac', 'cooling', 'gas', 'fridge', 'refrigerator', 'washing', 'microwave', 'compressor', 'noise', 'filter'],
};

export const NORMAL_WEIGHTS = {
  rating: 0.25,
  distance: 0.2,
  availability: 0.2,
  skills: 0.2,
  performance: 0.15,
};

export const EMERGENCY_WEIGHTS = {
  rating: 0.15,
  distance: 0.4,
  availability: 0.25,
  skills: 0.1,
  performance: 0.1,
};

export function haversineDistanceKm(lat1, lng1, lat2, lng2) {
  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lng1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lng2)
  ) {
    return null;
  }
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function normalizeRatingScore(avgRating, totalReviews) {
  if (!totalReviews || !Number.isFinite(Number(avgRating)) || Number(avgRating) <= 0) {
    return 65; // Fair baseline for newly verified professionals without reviews yet
  }
  const clamped = Math.max(0, Math.min(5, Number(avgRating)));
  return Math.round((clamped / 5) * 100);
}

export function normalizeDistanceScore(distanceKm, maxRadiusKm = 15, areaMatch = null) {
  if (distanceKm === null || distanceKm === undefined) {
    if (areaMatch === 'locality') return 92;
    if (areaMatch === 'city') return 74;
    return 50; // Neutral score when neither GPS nor locality match applies
  }
  const radius = Math.max(5, Number(maxRadiusKm) || 15);
  const score = Math.max(0, (1 - distanceKm / radius) * 100);
  return Math.round(score);
}

export function evaluateServiceAreaMatch(pro, customerCity = '', customerLocality = '') {
  const cCity = String(customerCity || '').trim().toLowerCase();
  const cLoc = String(customerLocality || '').trim().toLowerCase();
  if (!cCity && !cLoc) return { matches: true, matchType: null, matchedLabel: null };

  const areaRows = Array.isArray(pro.service_area_rows) ? pro.service_area_rows : [];
  const areaTags = Array.isArray(pro.service_areas) ? pro.service_areas : [];
  const proCity = String(pro.service_city || '').trim().toLowerCase();
  const proLoc = String(pro.service_locality || '').trim().toLowerCase();

  const hasDefinedCoverage =
    Boolean(proCity) || Boolean(proLoc) || areaTags.length > 0 || areaRows.length > 0;

  if (!hasDefinedCoverage) {
    return { matches: false, matchType: null, matchedLabel: null };
  }

  // Check exact/partial locality match first
  if (cLoc) {
    const rowLocMatch = areaRows.find(
      (a) =>
        a.is_active !== false &&
        (String(a.locality || '').toLowerCase().includes(cLoc) ||
          cLoc.includes(String(a.locality || '').toLowerCase()))
    );
    const tagLocMatch = areaTags.find(
      (t) => String(t).toLowerCase().includes(cLoc) || cLoc.includes(String(t).toLowerCase())
    );
    const primaryLocMatch = proLoc && (proLoc.includes(cLoc) || cLoc.includes(proLoc));

    if (rowLocMatch || tagLocMatch || primaryLocMatch) {
      return {
        matches: true,
        matchType: 'locality',
        matchedLabel: rowLocMatch?.locality || tagLocMatch || pro.service_locality || customerLocality,
      };
    }
  }

  // Check city match
  if (cCity) {
    const rowCityMatch = areaRows.find(
      (a) =>
        a.is_active !== false &&
        (String(a.city || '').toLowerCase().includes(cCity) ||
          cCity.includes(String(a.city || '').toLowerCase()))
    );
    const primaryCityMatch = proCity && (proCity.includes(cCity) || cCity.includes(proCity));
    if (rowCityMatch || primaryCityMatch) {
      return {
        matches: true,
        matchType: 'city',
        matchedLabel: rowCityMatch?.city || pro.service_city || customerCity,
      };
    }
  }

  return { matches: false, matchType: null, matchedLabel: null };
}

export function normalizeAvailabilityScore(isAvailable, isEmergency = false) {
  if (isAvailable) return 100;
  return isEmergency ? 0 : 25;
}

export function normalizeSkillsScore(skills = [], problemDescription = '', serviceSlug = '') {
  const proSkills = (Array.isArray(skills) ? skills : []).map((s) => String(s).toLowerCase());
  const desc = String(problemDescription || '').toLowerCase();
  const domainKeywords = SERVICE_KEYWORDS[serviceSlug] || [];

  let keywordHitsInDesc = 0;
  let matchedByPro = 0;

  domainKeywords.forEach((kw) => {
    if (desc.includes(kw)) {
      keywordHitsInDesc += 1;
      if (proSkills.some((sk) => sk.includes(kw) || kw.includes(sk))) {
        matchedByPro += 1;
      }
    }
  });

  // Also check direct overlap between words in description and professional's skill tags
  proSkills.forEach((sk) => {
    if (sk.length >= 3 && desc.includes(sk)) {
      matchedByPro += 1;
    }
  });

  const baseCoverage = Math.min(35, proSkills.length * 8);
  if (keywordHitsInDesc === 0 && proSkills.length > 0) {
    return Math.min(100, 65 + Math.min(25, proSkills.length * 5));
  }
  if (matchedByPro > 0) {
    return Math.min(100, 65 + baseCoverage + matchedByPro * 12);
  }
  return proSkills.length > 0 ? 55 + Math.min(20, proSkills.length * 4) : 45;
}

export function normalizePerformanceScore(completedJobs = 0, onTimeRate = 0.9) {
  const jobsFactor = Math.min(1, Math.max(0, Number(completedJobs) || 0) / 50);
  const onTimeFactor = Math.min(1, Math.max(0, Number(onTimeRate) || 0.85));
  return Math.round((onTimeFactor * 0.65 + jobsFactor * 0.35) * 100);
}

/**
 * Rank eligible professionals for a customer request.
 * Filters out unverified professionals, non-matching services, and unavailable pros in emergency mode.
 */
export function rankProfessionals(professionals = [], request = {}) {
  const {
    serviceId,
    serviceName = '',
    serviceSlug = '',
    problemDescription = '',
    customerLat = null,
    customerLng = null,
    customerCity = '',
    customerLocality = '',
    onlyAvailable = false,
    isEmergency = false,
  } = request;

  const weights = isEmergency ? EMERGENCY_WEIGHTS : NORMAL_WEIGHTS;

  return professionals
    .filter((pro) => {
      if (pro.verification_status !== 'verified') return false;
      if (pro.is_active === false) return false;
      if (serviceId && Array.isArray(pro.services)) {
        const offersService = pro.services.some((s) => s.service_id === serviceId && s.is_active !== false);
        if (!offersService) return false;
      }
      if ((isEmergency || onlyAvailable) && !pro.is_available) return false;

      // Location coverage filter: check GPS radius if both have coordinates, or city/locality service area
      const distanceKm = haversineDistanceKm(customerLat, customerLng, pro.latitude, pro.longitude);
      const areaCheck = evaluateServiceAreaMatch(pro, customerCity, customerLocality);
      if (distanceKm !== null) {
        const maxRange = Math.max(Number(pro.service_radius_km) || 15, isEmergency ? 25 : 40);
        if (distanceKm > maxRange && !areaCheck.matches) return false;
      } else if ((customerCity || customerLocality) && !areaCheck.matches) {
        return false;
      }

      return true;
    })
    .map((pro) => {
      const distanceKm = haversineDistanceKm(customerLat, customerLng, pro.latitude, pro.longitude);
      const radius = Number(pro.service_radius_km) || 15;
      const areaCheck = evaluateServiceAreaMatch(pro, customerCity, customerLocality);

      const breakdown = {
        rating: normalizeRatingScore(pro.avg_rating, pro.total_reviews),
        distance: normalizeDistanceScore(distanceKm, radius, areaCheck.matchType),
        availability: normalizeAvailabilityScore(pro.is_available, isEmergency),
        skills: normalizeSkillsScore(pro.skills, problemDescription, serviceSlug),
        performance: normalizePerformanceScore(pro.completed_jobs, pro.on_time_rate),
      };

      const score = Math.round(
        weights.rating * breakdown.rating +
          weights.distance * breakdown.distance +
          weights.availability * breakdown.availability +
          weights.skills * breakdown.skills +
          weights.performance * breakdown.performance
      );

      const matchedService = Array.isArray(pro.services)
        ? pro.services.find((s) => s.service_id === serviceId)
        : null;
      const resolvedServiceName = serviceName || matchedService?.service?.name || '';

      const reasons = [];
      if (resolvedServiceName) {
        reasons.push(`Provides ${resolvedServiceName}`);
      }
      if (areaCheck.matchType === 'locality') {
        reasons.push(`Serves your selected locality (${areaCheck.matchedLabel})`);
      } else if (areaCheck.matchType === 'city') {
        reasons.push(`Serves ${areaCheck.matchedLabel}`);
      }
      if (distanceKm !== null) {
        reasons.push(`${distanceKm.toFixed(1)} km from your service address`);
      }
      if (pro.is_available) {
        reasons.push(isEmergency ? 'Available for immediate emergency dispatch' : 'Currently available');
      }
      if (pro.total_reviews > 0 && Number(pro.avg_rating) >= 4.2) {
        reasons.push(`Highly rated (${Number(pro.avg_rating).toFixed(1)}★ · ${pro.total_reviews} reviews)`);
      }
      if (breakdown.skills >= 80) {
        reasons.push('Strong skill match for your issue');
      }
      if (reasons.length === 0) {
        reasons.push('Verified specialist offering this service');
      }

      const summaryParts = [];
      if (resolvedServiceName) {
        summaryParts.push(`provides ${resolvedServiceName} services`);
      }
      if (areaCheck.matchType === 'locality') {
        summaryParts.push(`serves your selected locality (${areaCheck.matchedLabel})`);
      } else if (distanceKm !== null) {
        summaryParts.push(`is ${distanceKm.toFixed(1)} km from your service address`);
      } else if (areaCheck.matchType === 'city') {
        summaryParts.push(`covers ${areaCheck.matchedLabel}`);
      }
      if (pro.total_reviews > 0) {
        summaryParts.push(`holds a ${Number(pro.avg_rating).toFixed(1)}★ rating`);
      }
      summaryParts.push(pro.is_available ? 'is currently available' : 'is verified and bookable for scheduled slots');
      const summaryReason = `Recommended because this professional ${summaryParts.join(', ')}.`;

      return {
        ...pro,
        distanceKm,
        areaMatch: areaCheck,
        score,
        breakdown,
        reasons,
        summaryReason,
        quotedPrice:
          matchedService?.custom_price != null
            ? Number(matchedService.custom_price)
            : Number(pro.base_visit_fee || 350),
      };
    })
    .sort((a, b) => b.score - a.score);
}
