import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  Briefcase,
  Camera,
  CheckCircle2,
  FileUp,
  Lock,
  Mail,
  MapPin,
  Phone,
  User,
} from 'lucide-react';
import BrandLogo from '../../components/common/BrandLogo';
import { AlertBanner, SupabaseConfigNotice } from '../../components/common/UiPrimitives';
import { useAuth } from '../../context/AuthContext';
import { CORE_SERVICES } from '../../data/serviceCatalog';
import {
  fetchActiveServices,
  saveProfessionalService,
  saveProfessionalServiceArea,
  updateProfessionalProfile,
  uploadProfileAvatar,
  uploadVerificationDocument,
} from '../../services/smartserveApi';
import { getReadableError } from '../../lib/formatters';

export default function ProRegisterPage() {
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const [services, setServices] = useState([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [headline, setHeadline] = useState('');
  const [experienceYears, setExperienceYears] = useState('2');
  const [baseVisitFee, setBaseVisitFee] = useState('400');
  const [skillsText, setSkillsText] = useState('');

  const [businessAddress, setBusinessAddress] = useState('');
  const [city, setCity] = useState('');
  const [locality, setLocality] = useState('');
  const [stateName, setStateName] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [coverageAreasText, setCoverageAreasText] = useState('');
  const [coverageRadiusKm, setCoverageRadiusKm] = useState('15');

  const [selectedServices, setSelectedServices] = useState({});
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [idDocFile, setIdDocFile] = useState(null);
  const [certDocFile, setCertDocFile] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successInfo, setSuccessInfo] = useState(null);

  useEffect(() => {
    fetchActiveServices()
      .then((rows) => {
        setServices(rows);
      })
      .catch(() => {
        setServices(
          CORE_SERVICES.map((s) => ({
            id: s.slug,
            slug: s.slug,
            name: s.fullName,
            base_price: s.basePrice,
            _isCatalogPreview: true,
          }))
        );
      });
  }, []);

  const toggleService = (svc) => {
    setSelectedServices((prev) => {
      const next = { ...prev };
      if (next[svc.id]) {
        delete next[svc.id];
      } else {
        next[svc.id] = {
          service_id: svc.id,
          name: svc.name,
          custom_price: String(svc.base_price || 400),
          isCatalogPreview: Boolean(svc._isCatalogPreview),
        };
      }
      return next;
    });
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setError('Profile photo must be under 3 MB.');
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessInfo(null);

    if (!fullName.trim() || !email.trim() || !phone.trim()) {
      setError('Please enter your full name, email address, and phone number.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Password and confirm password do not match.');
      return;
    }
    if (!city.trim() || !locality.trim() || !businessAddress.trim()) {
      setError('Please provide your business/service address, city, and locality.');
      return;
    }

    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const coverageAreas = Array.from(
      new Set(
        [
          locality.trim(),
          ...coverageAreasText
            .split(',')
            .map((a) => a.trim())
            .filter(Boolean),
        ].filter(Boolean)
      )
    );

    setSubmitting(true);
    try {
      const data = await signUp({
        email: email.trim(),
        password,
        fullName: fullName.trim(),
        phone: phone.trim(),
        role: 'professional',
        serviceCity: city.trim(),
        headline: headline.trim() || 'Home Service Specialist',
        extraMetadata: {
          business_address: businessAddress.trim(),
          service_locality: locality.trim(),
          service_state: stateName.trim(),
          postal_code: postalCode.trim(),
          service_radius_km: Number(coverageRadiusKm) || 15,
          experience_years: Number(experienceYears) || 0,
          base_visit_fee: Number(baseVisitFee) || 400,
          skills,
          service_areas: coverageAreas,
        },
      });

      const userId = data?.user?.id;
      const hasSession = Boolean(data?.session && userId);
      const warnings = [];

      if (hasSession) {
        // Persist professional details, services, areas, avatar, and verification documents
        await updateProfessionalProfile(userId, {
          headline: headline.trim() || 'Home Service Specialist',
          experience_years: Number(experienceYears) || 0,
          base_visit_fee: Number(baseVisitFee) || 400,
          skills,
          business_address: businessAddress.trim(),
          service_city: city.trim(),
          service_locality: locality.trim(),
          service_state: stateName.trim(),
          postal_code: postalCode.trim(),
          service_areas: coverageAreas,
          service_radius_km: Number(coverageRadiusKm) || 15,
        });

        for (const item of Object.values(selectedServices)) {
          if (!item.isCatalogPreview) {
            await saveProfessionalService({
              professional_id: userId,
              service_id: item.service_id,
              custom_price: Number(item.custom_price) || 400,
              years_experience: Number(experienceYears) || 0,
            });
          }
        }

        for (const area of coverageAreas) {
          await saveProfessionalServiceArea({
            professional_id: userId,
            city: city.trim(),
            locality: area,
            radius_km: Number(coverageRadiusKm) || 15,
          });
        }

        if (avatarFile) {
          try {
            await uploadProfileAvatar(userId, avatarFile);
          } catch (upErr) {
            warnings.push(`Profile photo upload deferred: ${getReadableError(upErr)}`);
          }
        }

        if (idDocFile) {
          try {
            await uploadVerificationDocument(userId, idDocFile, 'id');
          } catch (docErr) {
            warnings.push(`ID document upload failed: ${getReadableError(docErr)}`);
          }
        }

        if (certDocFile) {
          try {
            await uploadVerificationDocument(userId, certDocFile, 'certificate');
          } catch (docErr) {
            warnings.push(`Certificate upload failed: ${getReadableError(docErr)}`);
          }
        }

        setSuccessInfo({
          hasSession: true,
          verificationStatus: idDocFile || certDocFile ? 'under_review' : 'pending',
          warnings,
        });
      } else {
        setSuccessInfo({
          hasSession: false,
          verificationStatus: 'pending',
          warnings:
            avatarFile || idDocFile || certDocFile || Object.keys(selectedServices).length > 0
              ? [
                  'Email confirmation is enabled on your Supabase project. Verify your email first, then sign in via Professional Login to upload your photo/documents and link service pricing.',
                ]
              : [],
        });
      }
    } catch (err) {
      setError(getReadableError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen ss-peach-glow flex flex-col justify-between p-4 sm:p-8">
      <div className="mx-auto w-full max-w-5xl flex items-center justify-between">
        <BrandLogo />
        <div className="flex items-center gap-4 text-xs font-semibold">
          <Link to="/pro/login" className="text-olive hover:underline">
            Professional Login
          </Link>
          <Link to="/" className="text-warm-muted hover:text-olive">
            ← Back to Home
          </Link>
        </div>
      </div>

      <div className="mx-auto w-full max-w-3xl my-8">
        <div className="ss-surface rounded-[2rem] p-6 sm:p-8 space-y-6 shadow-warm-lg">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-4">
            <div>
              <span className="inline-block rounded-full bg-peach/45 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-charcoal">
                Professional Registration
              </span>
              <h1 className="mt-2 font-display text-2xl sm:text-3xl font-extrabold text-charcoal">
                Register as a SmartServe Professional
              </h1>
              <p className="mt-1 text-sm text-warm-muted">
                Create your verified partner profile, define your service coverage areas, and manage bookings.
              </p>
            </div>
            <Link to="/register" className="text-xs font-semibold text-olive hover:underline">
              Looking to book a service? Customer Sign Up →
            </Link>
          </div>

          <SupabaseConfigNotice />

          {error && <AlertBanner type="error" message={error} onClose={() => setError('')} />}

          {successInfo ? (
            <div className="rounded-3xl border border-sage bg-sage-soft/50 p-6 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-6 w-6 text-olive shrink-0 mt-0.5" />
                <div>
                  <h2 className="font-display text-lg font-bold text-charcoal">
                    Professional Account Registered
                  </h2>
                  <p className="mt-1 text-sm text-charcoal/85">
                    {successInfo.hasSession
                      ? 'Your professional profile is active. Admin verification is required before you can accept customer bookings.'
                      : 'Please check your email inbox and click the verification link to confirm your email before signing in.'}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl bg-ivory border border-sand px-4 py-3 text-xs flex items-center justify-between">
                <span className="font-semibold text-charcoal flex items-center gap-1.5">
                  <BadgeCheck className="h-4 w-4 text-terracotta-bright" />
                  Verification Status
                </span>
                <span className="rounded-full bg-peach/50 px-3 py-1 font-bold uppercase text-charcoal">
                  {successInfo.verificationStatus}
                </span>
              </div>

              {successInfo.warnings?.map((w) => (
                <p key={w} className="text-xs text-warm-muted leading-relaxed">
                  {w}
                </p>
              ))}

              <div className="flex flex-wrap gap-3 pt-1">
                {successInfo.hasSession ? (
                  <button
                    type="button"
                    onClick={() => navigate('/pro/dashboard')}
                    className="ss-btn-olive"
                  >
                    Open Professional Dashboard <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <Link to="/pro/login" className="ss-btn-olive">
                    Proceed to Professional Login <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* 1. Account Identity */}
              <div className="space-y-3">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-olive">
                  1. Account Credentials
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-warm-muted mb-1">Full Name *</label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Rahul Sharma"
                        className="ss-input pl-10"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-warm-muted mb-1">Phone Number *</label>
                    <div className="relative">
                      <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98..."
                        className="ss-input pl-10"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-warm-muted mb-1">Email Address *</label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-warm-muted" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="pro@example.com"
                        className="ss-input pl-10"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-warm-muted mb-1">Password *</label>
                      <div className="relative">
                        <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-warm-muted" />
                        <input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min 6 chars"
                          minLength={6}
                          className="ss-input pl-8"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-warm-muted mb-1">Confirm *</label>
                      <input
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Confirm"
                        minLength={6}
                        className="ss-input"
                        required
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Business Address & Service Coverage */}
              <div className="space-y-3 pt-4 border-t border-sand/70">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-olive flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-terracotta-bright" />
                  2. Business Address & Service Coverage Areas
                </h2>

                <div>
                  <label className="block text-xs font-semibold text-warm-muted mb-1">Business / Base Address *</label>
                  <input
                    type="text"
                    value={businessAddress}
                    onChange={(e) => setBusinessAddress(e.target.value)}
                    placeholder="Shop/House No, Street, Landmark"
                    className="ss-input"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-warm-muted mb-1">Locality / Area *</label>
                    <input
                      type="text"
                      value={locality}
                      onChange={(e) => setLocality(e.target.value)}
                      placeholder="e.g. Madhapur"
                      className="ss-input"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-warm-muted mb-1">City *</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Hyderabad"
                      className="ss-input"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-warm-muted mb-1">State</label>
                    <input
                      type="text"
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      placeholder="Telangana"
                      className="ss-input"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-warm-muted mb-1">Postal Code</label>
                    <input
                      type="text"
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="500081"
                      className="ss-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-warm-muted mb-1">
                      Service Coverage Areas / Localities (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={coverageAreasText}
                      onChange={(e) => setCoverageAreasText(e.target.value)}
                      placeholder="e.g. Gachibowli, Kondapur, Jubilee Hills"
                      className="ss-input"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-warm-muted mb-1">Coverage Radius (km)</label>
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={coverageRadiusKm}
                      onChange={(e) => setCoverageRadiusKm(e.target.value)}
                      className="ss-input"
                    />
                  </div>
                </div>
              </div>

              {/* 3. Experience, Services & Pricing */}
              <div className="space-y-3 pt-4 border-t border-sand/70">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-olive flex items-center gap-1.5">
                  <Briefcase className="h-4 w-4 text-terracotta-bright" />
                  3. Skills, Service Categories & Pricing
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-warm-muted mb-1">Specialty Headline</label>
                    <input
                      type="text"
                      value={headline}
                      onChange={(e) => setHeadline(e.target.value)}
                      placeholder="Licensed Electrician"
                      className="ss-input"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-warm-muted mb-1">Experience (Years)</label>
                    <input
                      type="number"
                      min="0"
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      className="ss-input"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-warm-muted mb-1">Base Visit Fee (₹)</label>
                    <input
                      type="number"
                      min="100"
                      value={baseVisitFee}
                      onChange={(e) => setBaseVisitFee(e.target.value)}
                      className="ss-input"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-warm-muted mb-1.5">
                    Select Services You Offer & Custom Pricing
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {services.map((svc) => {
                      const picked = selectedServices[svc.id];
                      return (
                        <div
                          key={svc.id}
                          className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${
                            picked ? 'bg-cream border-olive' : 'bg-ivory/80 border-sand'
                          }`}
                        >
                          <label className="flex items-center gap-2 text-xs font-semibold text-charcoal cursor-pointer">
                            <input
                              type="checkbox"
                              checked={Boolean(picked)}
                              onChange={() => toggleService(svc)}
                              className="h-4 w-4 accent-olive"
                            />
                            {svc.name}
                          </label>
                          {picked && (
                            <input
                              type="number"
                              min="100"
                              value={picked.custom_price}
                              onChange={(e) =>
                                setSelectedServices((prev) => ({
                                  ...prev,
                                  [svc.id]: { ...prev[svc.id], custom_price: e.target.value },
                                }))
                              }
                              aria-label={`${svc.name} price`}
                              className="w-20 rounded-xl border border-sand bg-white px-2 py-1 text-xs"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-warm-muted mb-1">
                    Skills (comma-separated, used for AI matching)
                  </label>
                  <input
                    type="text"
                    value={skillsText}
                    onChange={(e) => setSkillsText(e.target.value)}
                    placeholder="e.g. pipe leak, sink trap, MCB repair, AC gas refill"
                    className="ss-input"
                  />
                </div>
              </div>

              {/* 4. Profile Photo & Verification Documents */}
              <div className="space-y-3 pt-4 border-t border-sand/70">
                <h2 className="font-display text-sm font-bold uppercase tracking-wider text-olive flex items-center gap-1.5">
                  <FileUp className="h-4 w-4 text-terracotta-bright" />
                  4. Profile Photo & Verification Documents
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="rounded-2xl border border-dashed border-sand bg-ivory/80 p-3 text-center cursor-pointer hover:bg-cream transition">
                    <div className="flex flex-col items-center gap-1.5">
                      {avatarPreview ? (
                        <img src={avatarPreview} alt="Avatar preview" className="h-10 w-10 rounded-full object-cover" />
                      ) : (
                        <Camera className="h-5 w-5 text-olive" />
                      )}
                      <span className="text-xs font-semibold text-charcoal">
                        {avatarFile ? avatarFile.name : 'Upload Profile Photo'}
                      </span>
                    </div>
                    <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                  </label>

                  <label className="rounded-2xl border border-dashed border-sand bg-ivory/80 p-3 text-center cursor-pointer hover:bg-cream transition">
                    <div className="flex flex-col items-center gap-1.5">
                      <BadgeCheck className="h-5 w-5 text-terracotta-bright" />
                      <span className="text-xs font-semibold text-charcoal truncate max-w-full">
                        {idDocFile ? idDocFile.name : 'Upload Govt ID Proof'}
                      </span>
                    </div>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => setIdDocFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>

                  <label className="rounded-2xl border border-dashed border-sand bg-ivory/80 p-3 text-center cursor-pointer hover:bg-cream transition">
                    <div className="flex flex-col items-center gap-1.5">
                      <FileUp className="h-5 w-5 text-olive" />
                      <span className="text-xs font-semibold text-charcoal truncate max-w-full">
                        {certDocFile ? certDocFile.name : 'Trade Certificate (Opt.)'}
                      </span>
                    </div>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => setCertDocFile(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="ss-btn-olive w-full py-3.5">
                {submitting ? 'Submitting Registration...' : 'Register as Professional'}
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="pt-3 border-t border-sand/80 text-center text-xs text-warm-muted">
                Already have an account?{' '}
                <Link to="/pro/login" className="font-bold text-olive hover:underline">
                  Login as Professional →
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>

      <div className="text-center text-xs text-warm-muted">
        SmartServe · Verified Professional Onboarding (Default verification status: pending)
      </div>
    </div>
  );
}
