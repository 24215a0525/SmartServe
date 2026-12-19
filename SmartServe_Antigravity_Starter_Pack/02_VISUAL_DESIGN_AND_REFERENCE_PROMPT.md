# SMARTSERVE — VISUAL DESIGN & THREE.JS ANIMATION PROMPT
## Use with the attached `SmartServe_Visual_Reference.png`

Act as a senior product designer, creative director, and Three.js motion designer.

Create the SmartServe website so its visual language closely follows the attached reference image. The image is a design direction for layout, palette, visual hierarchy, depth, and overall mood. Do not copy placeholder names, sample metrics, sample user identities, or fake booking information.

## 1. THE LOOK TO RECREATE

The reference has a warm, premium, inviting home-services identity:
- Cream and ivory backgrounds.
- Peach, apricot, and beige gradient surfaces.
- Sage and deep olive navigation/actions.
- Terracotta/orange accents for energy and emergency actions.
- Large dark typography with clear hierarchy.
- Rounded, spacious content panels.
- Soft shadows and layered compositions.
- Home-service imagery and polished 3D illustrations.
- A friendly, trustworthy product feel—not a generic AI dashboard.

Suggested tokens:
- `--ivory: #FAF7F0`
- `--cream: #F3EBDD`
- `--peach: #F4C9A8`
- `--terracotta: #C8795B`
- `--sage: #A8B5A0`
- `--olive: #39483C`
- `--charcoal: #33312E`

Use gradients subtly. Keep contrast strong enough for readable text and accessible controls.

## 2. REFERENCE SCREEN COMPOSITIONS

### A. Public landing page
- A clean top navigation with brand mark, primary links, login, and a strong Get Started action.
- Large headline and short supporting copy on the left.
- A visually rich 3D home/service composition on the right.
- Service-category labels or small visual callouts around the scene.
- A restrained bottom trust/feature strip.
- Clear Book a Service and Explore Services actions.

### B. Customer dashboard
- Narrow left sidebar with brand, navigation, profile, and support/help.
- Top search field and notification/profile controls.
- Personalized welcome.
- Prominent booking and live-tracking feature panels.
- Popular services represented with small, distinct illustrations.
- Emergency Booking should be visible and clearly differentiated in terracotta.

### C. Problem photo capture
- A clear booking step layout with a problem description.
- Two obvious actions: Take a Photo and Upload from Device.
- Camera preview/capture state, thumbnail preview, remove/retake, and confirm.
- Make this screen practical, not decorative. The camera must work on supported devices.

### D. Live tracking
- Clear booking status timeline.
- Large readable map area.
- Professional marker and destination marker.
- Professional details and contact action.
- Real GPS updates only. If tracking is unavailable, show an honest status.

### E. Professional dashboard
- Similar brand system but a distinct operational layout.
- Availability/online control.
- Booking summary and upcoming requests.
- Profile/verification status.
- Ratings and completed work based on actual data.
- A warm, tasteful professional illustration may be used, but never at the cost of usable space.

### F. Admin dashboard
- Use the same design system but optimize for administration.
- Clear sidebar and compact navigation.
- Tables, filters, verification queues, booking management, and reports.
- Avoid oversized decorative 3D objects in data-heavy areas.
- Use real data or empty states only.

## 3. THREE.JS — IMPORTANT

Three.js must be a meaningful part of the overall visual experience. Do not limit it to a single small object on the homepage.

Use React Three Fiber and Drei to build a consistent family of 3D visual elements:
- A hero home/service scene.
- Service-category 3D vignettes or a shared scene that changes based on selected category.
- A visual journey for the How It Works section.
- Carefully selected supporting 3D scenes/accents on public-facing pages.
- Small, lightweight 3D or depth effects in selected dashboard areas only where they improve understanding.

Use GSAP for scroll-linked storytelling and timeline sequences. Use Framer Motion for UI transitions, cards, dialogs, navigation, and page entrances. Use CSS for lightweight hover/focus feedback.

### Motion quality
- Smooth and intentional, never chaotic.
- Natural easing and restrained spring motion.
- Subtle camera movement and parallax.
- Scroll reveals that do not hide content or hijack scrolling.
- Hover interactions that communicate interactivity.
- Consistent transition timing across pages.

### Performance and accessibility
- Lazy-load large 3D scenes.
- Optimize geometry, textures, lighting, and rendering.
- Reduce or disable expensive effects on mobile/low-power devices.
- Respect `prefers-reduced-motion`.
- Provide a static visual fallback if WebGL is unavailable.
- Never block forms, navigation, camera capture, maps, or GPS.
- Avoid using 3D in every card or every data row. Use it where it makes the product memorable.

## 4. DESIGN SYSTEM REQUIREMENTS

Create reusable design tokens for:
- Colours and gradients
- Typography scale
- Spacing
- Border radii
- Shadows
- Buttons
- Inputs
- Navigation
- Status badges
- Cards/panels
- Empty states
- Modals and toasts

Use Lucide icons consistently. Use a small number of type styles and consistent spacing. Keep text readable over gradients. Provide visible keyboard focus and accessible labels.

Do not make all panels look identical. Use different compositions for hero, service discovery, booking, tracking, and dashboards while preserving a coherent brand.

## 5. IMPLEMENTATION ORDER

1. Inspect the supplied reference image.
2. Build the palette, typography, spacing, and component tokens.
3. Build the landing page composition first and compare it visually against the reference.
4. Implement the core Three.js scene and reusable 3D component patterns.
5. Add scroll storytelling with GSAP.
6. Add UI transitions with Framer Motion.
7. Build customer, professional, and admin pages using the same design system.
8. Verify responsive layouts, accessibility, and performance.

## FINAL VISUAL TARGET

The finished application should feel like the supplied SmartServe reference: a warm, premium, animated home-service platform with a memorable 3D visual identity, clear workflows, distinct role-based dashboards, and practical interfaces.

Do not turn it into a black futuristic website, a purple AI SaaS template, or a static dashboard with a few hover effects.
