import { supabase } from '../lib/supabase';
import { CORE_SERVICES } from '../data/serviceCatalog';

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.');
  }
  return supabase;
}

// ---------------- SERVICES ----------------

export async function fetchActiveServices() {
  if (!supabase) {
    // Public catalog display fallback before Supabase credentials are connected
    return CORE_SERVICES.map((s) => ({
      id: s.slug,
      slug: s.slug,
      name: s.fullName,
      category: s.category,
      description: s.description,
      base_price: s.basePrice,
      emergency_surcharge_pct: s.emergencySurchargePct,
      estimated_duration_mins: s.durationMins,
      icon_key: s.slug,
      is_active: true,
      _isCatalogPreview: true,
    }));
  }

  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('is_active', true)
    .order('name');
  if (error) throw error;
  return data || [];
}

export async function fetchAllServicesAdmin() {
  const db = requireClient();
  const { data, error } = await db.from('services').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function upsertServiceAdmin(payload) {
  const db = requireClient();
  const { data, error } = await db.from('services').upsert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function deleteServiceAdmin(serviceId) {
  const db = requireClient();
  const { error } = await db.from('services').delete().eq('id', serviceId);
  if (error) throw error;
}

// ---------------- PROFILES & PROFESSIONALS ----------------

export async function updateBaseProfile(userId, updates) {
  const db = requireClient();
  const { data, error } = await db
    .from('profiles')
    .update({
      full_name: updates.full_name,
      phone: updates.phone,
      avatar_url: updates.avatar_url,
    })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateCustomerProfile(userId, updates) {
  const db = requireClient();
  const { data, error } = await db
    .from('customer_profiles')
    .upsert({
      id: userId,
      default_address: updates.default_address,
      locality: updates.locality ?? null,
      city: updates.city,
      state: updates.state ?? null,
      postal_code: updates.postal_code ?? null,
      latitude: updates.latitude,
      longitude: updates.longitude,
      saved_addresses: updates.saved_addresses || [],
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function updateProfessionalProfile(userId, updates) {
  const db = requireClient();
  const payload = {};
  const allowedKeys = [
    'headline',
    'bio',
    'experience_years',
    'skills',
    'business_address',
    'service_city',
    'service_locality',
    'service_state',
    'postal_code',
    'service_areas',
    'service_radius_km',
    'latitude',
    'longitude',
    'is_available',
    'base_visit_fee',
    'id_document_path',
    'certificate_path',
  ];
  allowedKeys.forEach((k) => {
    if (updates[k] !== undefined) payload[k] = updates[k];
  });

  const { data, error } = await db
    .from('professional_profiles')
    .update(payload)
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function toggleProfessionalAvailability(userId, isAvailable) {
  const db = requireClient();
  const { data, error } = await db
    .from('professional_profiles')
    .update({ is_available: isAvailable })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchVerifiedProfessionals() {
  if (!supabase) return [];
  let { data, error } = await supabase
    .from('professional_profiles')
    .select(`
      *,
      profile:profiles!professional_profiles_id_fkey(id, full_name, email, phone, avatar_url, is_active),
      services:professional_services(id, service_id, custom_price, years_experience, is_active, service:services(id, slug, name, category, base_price)),
      availability:professional_availability(day_of_week, start_time, end_time, is_available),
      service_area_rows:professional_service_areas(id, city, locality, radius_km, service_ids, is_active)
    `)
    .eq('verification_status', 'verified');

  if (error && (error.code === 'PGRST200' || error.code === 'PGRST205' || String(error.message).includes('professional_service_areas'))) {
    const fallback = await supabase
      .from('professional_profiles')
      .select(`
        *,
        profile:profiles!professional_profiles_id_fkey(id, full_name, email, phone, avatar_url, is_active),
        services:professional_services(id, service_id, custom_price, years_experience, is_active, service:services(id, slug, name, category, base_price)),
        availability:professional_availability(day_of_week, start_time, end_time, is_available)
      `)
      .eq('verification_status', 'verified');
    data = fallback.data;
    error = fallback.error;
  }

  if (error) throw error;

  return (data || []).map((row) => ({
    ...row,
    full_name: row.profile?.full_name || 'Verified Professional',
    phone: row.profile?.phone || null,
    avatar_url: row.profile?.avatar_url || null,
    is_active: row.profile?.is_active ?? true,
  }));
}

export async function fetchProfessionalById(professionalId) {
  const db = requireClient();
  let { data, error } = await db
    .from('professional_profiles')
    .select(`
      *,
      profile:profiles!professional_profiles_id_fkey(id, full_name, email, phone, avatar_url, is_active),
      services:professional_services(id, service_id, custom_price, years_experience, is_active, service:services(*)),
      availability:professional_availability(*),
      service_area_rows:professional_service_areas(*)
    `)
    .eq('id', professionalId)
    .single();

  if (error && (error.code === 'PGRST200' || error.code === 'PGRST205' || String(error.message).includes('professional_service_areas'))) {
    const fallback = await db
      .from('professional_profiles')
      .select(`
        *,
        profile:profiles!professional_profiles_id_fkey(id, full_name, email, phone, avatar_url, is_active),
        services:professional_services(id, service_id, custom_price, years_experience, is_active, service:services(*)),
        availability:professional_availability(*)
      `)
      .eq('id', professionalId)
      .single();
    data = fallback.data;
    error = fallback.error;
  }

  if (error) throw error;
  return data;
}

export async function fetchProfessionalServiceAreas(professionalId) {
  const db = requireClient();
  const { data, error } = await db
    .from('professional_service_areas')
    .select('*')
    .eq('professional_id', professionalId)
    .order('created_at');
  if (error) throw error;
  return data || [];
}

export async function saveProfessionalServiceArea(payload) {
  const db = requireClient();
  const { data, error } = await db
    .from('professional_service_areas')
    .upsert(payload, { onConflict: 'professional_id,city,locality' })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function removeProfessionalServiceArea(id) {
  const db = requireClient();
  const { error } = await db.from('professional_service_areas').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchProfessionalServices(professionalId) {
  const db = requireClient();
  const { data, error } = await db
    .from('professional_services')
    .select('*, service:services(*)')
    .eq('professional_id', professionalId);
  if (error) throw error;
  return data || [];
}

export async function saveProfessionalService(payload) {
  const db = requireClient();
  const { data, error } = await db
    .from('professional_services')
    .upsert(payload, { onConflict: 'professional_id,service_id' })
    .select('*, service:services(*)')
    .single();
  if (error) throw error;
  return data;
}

export async function removeProfessionalService(id) {
  const db = requireClient();
  const { error } = await db.from('professional_services').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchProfessionalAvailability(professionalId) {
  const db = requireClient();
  const { data, error } = await db
    .from('professional_availability')
    .select('*')
    .eq('professional_id', professionalId)
    .order('day_of_week');
  if (error) throw error;
  return data || [];
}

export async function saveProfessionalAvailability(professionalId, scheduleRows) {
  const db = requireClient();
  const rows = scheduleRows.map((row) => ({
    professional_id: professionalId,
    day_of_week: row.day_of_week,
    start_time: row.start_time,
    end_time: row.end_time,
    is_available: row.is_available,
  }));
  const { data, error } = await db
    .from('professional_availability')
    .upsert(rows, { onConflict: 'professional_id,day_of_week' })
    .select();
  if (error) throw error;
  return data || [];
}

// ---------------- STORAGE UPLOADS & SIGNED URLS ----------------

export async function uploadProfileAvatar(userId, file) {
  const db = requireClient();
  const ext = file.name?.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `${userId}/avatar-${Date.now()}.${ext}`;

  const { error: uploadErr } = await db.storage
    .from('profile-avatars')
    .upload(path, file, { upsert: true, contentType: file.type });
  if (uploadErr) throw uploadErr;

  const { data: pub } = db.storage.from('profile-avatars').getPublicUrl(path);
  const avatarUrl = pub?.publicUrl || null;

  if (avatarUrl) {
    await db.from('profiles').update({ avatar_url: avatarUrl }).eq('id', userId);
  }
  return avatarUrl;
}

export async function uploadVerificationDocument(professionalId, file, docKind = 'id') {
  const db = requireClient();
  const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
  const path = `${professionalId}/${docKind}-${Date.now()}.${ext}`;

  const { error: uploadErr } = await db.storage
    .from('verification-docs')
    .upload(path, file, { upsert: true, contentType: file.type });
  if (uploadErr) throw uploadErr;

  const { data: currentPro } = await db
    .from('professional_profiles')
    .select('verification_status')
    .eq('id', professionalId)
    .maybeSingle();

  const column = docKind === 'certificate' ? 'certificate_path' : 'id_document_path';
  const updatePayload = { [column]: path };
  if (!currentPro || ['pending', 'rejected'].includes(currentPro.verification_status)) {
    updatePayload.verification_status = 'under_review';
  }

  const { data, error: updateErr } = await db
    .from('professional_profiles')
    .update(updatePayload)
    .eq('id', professionalId)
    .select()
    .single();
  if (updateErr) throw updateErr;
  return { path, profile: data };
}

export async function getSignedStorageUrl(bucket, path, expiresInSec = 3600) {
  if (!supabase || !path) return null;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, expiresInSec);
  if (error) return null;
  return data?.signedUrl || null;
}

export async function uploadBookingProblemImages(customerId, bookingId, files = []) {
  const db = requireClient();
  const results = [];

  for (let i = 0; i < files.length; i += 1) {
    const item = files[i];
    const file = item.file || item;
    const sourceType = item.sourceType || 'upload';
    const ext = file.name?.split('.').pop()?.toLowerCase() || 'jpg';
    const path = `${customerId}/${bookingId}/problem-${Date.now()}-${i}.${ext}`;

    const { error: uploadErr } = await db.storage
      .from('booking-images')
      .upload(path, file, { contentType: file.type || 'image/jpeg' });
    if (uploadErr) throw uploadErr;

    const { data: row, error: rowErr } = await db
      .from('booking_images')
      .insert({
        booking_id: bookingId,
        uploaded_by: customerId,
        storage_path: path,
        source_type: sourceType,
      })
      .select()
      .single();
    if (rowErr) throw rowErr;
    results.push(row);
  }
  return results;
}

// ---------------- BOOKINGS ----------------

export async function createBooking(payload, problemFiles = []) {
  const db = requireClient();
  const { data: booking, error } = await db
    .from('bookings')
    .insert({
      customer_id: payload.customer_id,
      professional_id: payload.professional_id || null,
      service_id: payload.service_id,
      booking_type: payload.booking_type || 'normal',
      problem_description: payload.problem_description,
      address_text: payload.address_text,
      address_line: payload.address_line ?? null,
      locality: payload.locality ?? null,
      city: payload.city ?? null,
      state: payload.state ?? null,
      postal_code: payload.postal_code ?? null,
      customer_lat: payload.customer_lat ?? null,
      customer_lng: payload.customer_lng ?? null,
      scheduled_for: payload.scheduled_for || null,
      ai_match_score: payload.ai_match_score ?? null,
      ai_match_reasons: payload.ai_match_reasons || [],
      quoted_price: payload.quoted_price || 0,
      emergency_surcharge: payload.emergency_surcharge || 0,
      total_price: payload.total_price || 0,
    })
    .select()
    .single();
  if (error) throw error;

  if (problemFiles.length > 0) {
    await uploadBookingProblemImages(payload.customer_id, booking.id, problemFiles);
  }

  if (booking.professional_id) {
    await createNotification({
      user_id: booking.professional_id,
      booking_id: booking.id,
      title: booking.booking_type === 'emergency' ? 'Urgent Emergency Request' : 'New Booking Request',
      message: `Booking ${booking.booking_code} requires your confirmation.`,
      type: booking.booking_type === 'emergency' ? 'emergency' : 'booking',
    });
  }

  return booking;
}

export async function fetchCustomerBookings(customerId) {
  if (!supabase || !customerId) return [];
  const { data, error } = await supabase
    .from('bookings')
    .select(`
      *,
      service:services(id, name, slug, category, base_price),
      professional:professional_profiles!bookings_professional_id_fkey(
        id, avg_rating, total_reviews,
        profile:profiles!professional_profiles_id_fkey(full_name, phone, avatar_url)
      ),
      images:booking_images(*),
      review:reviews(*)
    `)
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchProfessionalBookings(professionalId) {
  if (!supabase || !professionalId) return [];
  const { data, error } = await supabase
    .from('bookings')
    .select(`
      *,
      service:services(id, name, slug, category, base_price),
      customer:profiles!bookings_customer_id_fkey(id, full_name, phone, avatar_url),
      images:booking_images(*),
      review:reviews(*)
    `)
    .eq('professional_id', professionalId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchBookingDetails(bookingId) {
  const db = requireClient();
  const { data, error } = await db
    .from('bookings')
    .select(`
      *,
      service:services(*),
      customer:profiles!bookings_customer_id_fkey(id, full_name, email, phone, avatar_url),
      professional:professional_profiles!bookings_professional_id_fkey(
        *,
        profile:profiles!professional_profiles_id_fkey(id, full_name, email, phone, avatar_url)
      ),
      images:booking_images(*),
      history:booking_status_history(*),
      review:reviews(*)
    `)
    .eq('id', bookingId)
    .single();
  if (error) throw error;

  if (data?.images?.length) {
    const signedImages = await Promise.all(
      data.images.map(async (img) => ({
        ...img,
        signedUrl: await getSignedStorageUrl('booking-images', img.storage_path),
      }))
    );
    data.images = signedImages;
  }

  return data;
}

export async function updateBookingStatus(bookingId, nextStatus, notifyUserId = null, customMessage = null) {
  const db = requireClient();
  const { data, error } = await db
    .from('bookings')
    .update({ status: nextStatus })
    .eq('id', bookingId)
    .select()
    .single();
  if (error) throw error;

  if (notifyUserId) {
    await createNotification({
      user_id: notifyUserId,
      booking_id: bookingId,
      title: `Booking ${nextStatus}`,
      message: customMessage || `Booking ${data.booking_code} status changed to ${nextStatus}.`,
      type: 'booking',
    });
  }
  return data;
}

// ---------------- GPS LIVE TRACKING ----------------

export async function upsertProfessionalLocation({
  bookingId,
  professionalId,
  latitude,
  longitude,
  accuracyMeters = null,
  heading = null,
  speedMps = null,
  isSharing = true,
}) {
  const db = requireClient();
  const { data, error } = await db
    .from('professional_locations')
    .upsert(
      {
        booking_id: bookingId,
        professional_id: professionalId,
        latitude,
        longitude,
        accuracy_meters: accuracyMeters,
        heading,
        speed_mps: speedMps,
        is_sharing: isSharing,
        recorded_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'booking_id' }
    )
    .select()
    .single();
  if (error) throw error;

  await db
    .from('bookings')
    .update({ location_sharing_active: isSharing })
    .eq('id', bookingId);

  return data;
}

export async function stopProfessionalLocationSharing(bookingId, professionalId) {
  const db = requireClient();
  const { error: locErr } = await db
    .from('professional_locations')
    .update({ is_sharing: false, updated_at: new Date().toISOString() })
    .eq('booking_id', bookingId)
    .eq('professional_id', professionalId);
  if (locErr) throw locErr;

  await db
    .from('bookings')
    .update({ location_sharing_active: false })
    .eq('id', bookingId);
}

export async function fetchBookingLiveLocation(bookingId) {
  if (!supabase || !bookingId) return null;
  const { data, error } = await supabase
    .from('professional_locations')
    .select('*')
    .eq('booking_id', bookingId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function subscribeToBookingLocation(bookingId, onChange) {
  if (!supabase || !bookingId) return () => {};
  const channel = supabase
    .channel(`booking-gps-${bookingId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'professional_locations',
        filter: `booking_id=eq.${bookingId}`,
      },
      (payload) => {
        onChange(payload.new || null);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

export function subscribeToBookingRecord(bookingId, onChange) {
  if (!supabase || !bookingId) return () => {};
  const channel = supabase
    .channel(`booking-record-${bookingId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'bookings',
        filter: `id=eq.${bookingId}`,
      },
      (payload) => {
        onChange(payload.new);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// ---------------- REVIEWS, COMPLAINTS, NOTIFICATIONS, CHAT ----------------

export async function submitReview({ booking_id, customer_id, professional_id, rating, comment }) {
  const db = requireClient();
  const { data, error } = await db
    .from('reviews')
    .insert({ booking_id, customer_id, professional_id, rating, comment })
    .select()
    .single();
  if (error) throw error;

  await createNotification({
    user_id: professional_id,
    booking_id,
    title: 'New Customer Review',
    message: `You received a ${rating}-star review.`,
    type: 'review',
  });
  return data;
}

export async function fetchReviewsForProfessional(professionalId) {
  if (!supabase || !professionalId) return [];
  const { data, error } = await supabase
    .from('reviews')
    .select('*, customer:profiles!reviews_customer_id_fkey(full_name), booking:bookings(booking_code, service:services(name))')
    .eq('professional_id', professionalId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function fetchCustomerReviews(customerId) {
  if (!supabase || !customerId) return [];
  const { data, error } = await supabase
    .from('reviews')
    .select('*, professional:professional_profiles!reviews_professional_id_fkey(profile:profiles!professional_profiles_id_fkey(full_name)), booking:bookings(booking_code, service:services(name))')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function submitComplaint(payload) {
  const db = requireClient();
  const { data, error } = await db.from('complaints').insert(payload).select().single();
  if (error) throw error;
  return data;
}

export async function fetchUserComplaints(userId) {
  if (!supabase || !userId) return [];
  const { data, error } = await supabase
    .from('complaints')
    .select('*, booking:bookings(booking_code)')
    .eq('filed_by', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function createNotification(payload) {
  if (!supabase) return null;
  const { data } = await supabase.from('notifications').insert(payload).select().maybeSingle();
  return data;
}

export async function fetchNotifications(userId) {
  if (!supabase || !userId) return [];
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

export async function markNotificationRead(notificationId) {
  const db = requireClient();
  const { error } = await db.from('notifications').update({ is_read: true }).eq('id', notificationId);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId) {
  const db = requireClient();
  const { error } = await db.from('notifications').update({ is_read: true }).eq('user_id', userId).eq('is_read', false);
  if (error) throw error;
}

export async function fetchBookingMessages(bookingId) {
  if (!supabase || !bookingId) return [];
  const { data, error } = await supabase
    .from('booking_messages')
    .select('*, sender:profiles!booking_messages_sender_id_fkey(id, full_name, role)')
    .eq('booking_id', bookingId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data || [];
}

export async function sendBookingMessage(bookingId, senderId, message) {
  const db = requireClient();
  const { data, error } = await db
    .from('booking_messages')
    .insert({ booking_id: bookingId, sender_id: senderId, message })
    .select('*, sender:profiles!booking_messages_sender_id_fkey(id, full_name, role)')
    .single();
  if (error) throw error;
  return data;
}

export function subscribeToBookingMessages(bookingId, onNewMessage) {
  if (!supabase || !bookingId) return () => {};
  const channel = supabase
    .channel(`booking-chat-${bookingId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'booking_messages',
        filter: `booking_id=eq.${bookingId}`,
      },
      (payload) => {
        onNewMessage(payload.new);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}

// ---------------- ADMIN PORTAL QUERIES ----------------

export async function fetchAdminOverview() {
  const db = requireClient();
  const [customersRes, prosRes, bookingsRes, complaintsRes, reviewsRes, servicesRes] = await Promise.all([
    db.from('profiles').select('*').eq('role', 'customer').order('created_at', { ascending: false }),
    db
      .from('professional_profiles')
      .select('*, profile:profiles!professional_profiles_id_fkey(*)')
      .order('created_at', { ascending: false }),
    db
      .from('bookings')
      .select(`
        *,
        service:services(name, slug),
        customer:profiles!bookings_customer_id_fkey(full_name, email),
        professional:professional_profiles!bookings_professional_id_fkey(
          profile:profiles!professional_profiles_id_fkey(full_name)
        )
      `)
      .order('created_at', { ascending: false }),
    db
      .from('complaints')
      .select('*, reporter:profiles!complaints_filed_by_fkey(full_name, email), booking:bookings(booking_code)')
      .order('created_at', { ascending: false }),
    db
      .from('reviews')
      .select(`
        *,
        customer:profiles!reviews_customer_id_fkey(full_name),
        professional:professional_profiles!reviews_professional_id_fkey(
          profile:profiles!professional_profiles_id_fkey(full_name)
        ),
        booking:bookings(booking_code)
      `)
      .order('created_at', { ascending: false }),
    db.from('services').select('*').order('name'),
  ]);

  if (customersRes.error) throw customersRes.error;
  if (prosRes.error) throw prosRes.error;
  if (bookingsRes.error) throw bookingsRes.error;
  if (complaintsRes.error) throw complaintsRes.error;
  if (reviewsRes.error) throw reviewsRes.error;
  if (servicesRes.error) throw servicesRes.error;

  return {
    customers: customersRes.data || [],
    professionals: prosRes.data || [],
    bookings: bookingsRes.data || [],
    complaints: complaintsRes.data || [],
    reviews: reviewsRes.data || [],
    services: servicesRes.data || [],
  };
}

export async function adminUpdateVerification(professionalId, status, notes = '') {
  const db = requireClient();
  const { data, error } = await db
    .from('professional_profiles')
    .update({ verification_status: status, verification_notes: notes })
    .eq('id', professionalId)
    .select()
    .single();
  if (error) throw error;

  await createNotification({
    user_id: professionalId,
    title: `Verification ${status === 'verified' ? 'Approved' : 'Updated'}`,
    message:
      status === 'verified'
        ? 'Your SmartServe professional profile is verified! You can now receive and accept bookings.'
        : `Your verification status is now "${status}". ${notes}`,
    type: 'verification',
  });
  return data;
}

export async function adminToggleUserActive(userId, isActive) {
  const db = requireClient();
  const { data, error } = await db
    .from('profiles')
    .update({ is_active: isActive })
    .eq('id', userId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function adminUpdateComplaint(complaintId, status, adminNotes, resolvedBy) {
  const db = requireClient();
  const { data, error } = await db
    .from('complaints')
    .update({ status, admin_notes: adminNotes, resolved_by: resolvedBy })
    .eq('id', complaintId)
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function adminToggleReviewVisibility(reviewId, isVisible) {
  const db = requireClient();
  const { data, error } = await db
    .from('reviews')
    .update({ is_visible: isVisible })
    .eq('id', reviewId)
    .select()
    .single();
  if (error) throw error;
  return data;
}
