# PROJECT_BLUEPRINT.md

# Body Measurement & Pattern Assistant

**Document status:** Draft Blueprint --- architecture decisions are
frozen after user approval.\
**Version:** 1.0\
**Primary platform:** React web application\
**Build workflow:** Google AI Studio Build Mode, one module at a time\
**Hosting:** Netlify connected to GitHub\
**Database/Auth:** Firebase Spark Plan (Firestore + Firebase
Authentication)\
**Firestore region:** Singapore (`asia-southeast1`)\
**UI direction:** Neon Lime × Dark Editorial

------------------------------------------------------------------------

## 1. Project Goal

Create a usable web application that helps fashion design undergraduate
students and the general public record human body measurements for
preliminary garment pattern drafting for tops, trousers, and skirts.

The application should guide the user through measurements in a clear
sequence, explain measurement landmarks visually, store reusable
measurement profiles, calculate selected garment ease, and provide a
preliminary 2D pattern preview and shareable/exportable measurement
records.

The application is an assisting tool for preliminary pattern work. It
must not claim that camera-based estimates or generated previews are
professional-grade or guaranteed accurate.

## 2. Users and Security

### Target users

-   General users who record their own measurements.
-   Fashion students who measure multiple clients/models.
-   Teachers who receive measurement records shared by students, with
    the student's explicit consent.

### Security level

**Level 3 --- Public or sensitive data** is the selected target level.

Expected controls: - Account sign-in with Google via Firebase
Authentication. - Users may access only data permitted by the security
model. - Public share links/QR access must be explicit, revocable, and
time-limited. - Share recipients may view and download a PDF without
signing in only through a deliberately created share grant. -
Student-to-teacher sharing is consent-based and must not expose all
student records by default. - Collect only personal data needed for the
app's function. Provide a privacy notice appropriate to applicable Thai
PDPA obligations. - Never place secret keys or credentials in frontend
code or Firestore. - Security rules must enforce access; UI hiding is
not security.

**Important dependency:** The user requires an existing
`firestore.rules` file to be used without modification. That file has
not yet been supplied for inspection. Therefore, the proposed access
flows and schema are provisional until the exact rules are reviewed. Do
not change the rules. If a requirement cannot be supported under them,
report the incompatibility and propose an app-side adjustment for
approval.

## 3. Version 1 Scope

### MUST HAVE

-   Responsive foundation and consistent design system.
-   Google Sign-In and user session handling.
-   Measurement profiles: create, view, edit, delete, search.
-   Measurement workflow for tops, trousers, and skirts.
-   Step-by-step measurement form.
-   Interactive body guide with highlighted landmark/measurement line
    and short instructions.
-   Unit conversion between centimeters and inches.
-   Measurement validation and missing-field checks.
-   Ease calculation separated from body measurements.
-   Preliminary 2D pattern preview.
-   PDF export suitable for A4 printing.
-   Safe data ownership and sharing controls compatible with the
    approved Firestore rules.

### SHOULD HAVE

-   QR sharing for viewing/downloading PDF, with expiration and
    revocation.
-   Student-to-teacher sharing with explicit consent.
-   Fabric yardage estimator for 45-inch and 60-inch fabric widths,
    clearly marked as approximate.

### COULD HAVE

-   Standard size profiles (S, M, L, XL) as reference templates.
-   SVG export.
-   Additional pattern detail and workflow improvements.

### LATER / Phase 2

-   Camera-assisted measurement estimation.
-   AI body scan / 3D avatar.
-   DXF export and advanced CAD-grade pattern drafting.
-   AI fashion or garment-shape recommendations.

## 4. Inputs and Profile Fields

Profile fields initially requested: - Person's name - Gender (optional;
avoid forcing binary choices) - Weight - Height - Age

Measurement record metadata: - Profile/person reference - Measurement
date - Measurement unit preference - Garment category (top, trousers,
skirt) - Notes (optional) - Created/updated timestamps

Do not treat weight, height, gender, or age as substitutes for direct
garment measurements. Avoid collecting these fields if the user elects
not to provide them unless a feature demonstrably needs them.

## 5. Measurement Workflow

### Tops

-   Circumferences: bust, waist, hip
-   Shoulder/back: shoulder width, front shoulder slope/width as defined
    by the chosen drafting method, back shoulder measure
-   Neck/chest: neck circumference, bust distance, bust height
-   Length/armhole: front length, back length, garment length, armhole
    circumference
-   Optional sleeve: sleeve length, upper arm circumference, elbow
    circumference, wrist circumference

### Trousers

-   Waist
-   Upper hip (lower abdomen area; the landmark must be explained rather
    than relying only on a fixed distance from waist)
-   Lower/full hip (widest seat area)
-   Trouser length (waist to hem)
-   Crotch depth/length (the selected measurement method must be clearly
    described)
-   Thigh, knee, calf, hem circumference

### Skirts

-   Waist
-   Optional upper hip
-   Lower/full hip
-   Skirt length from waistline to desired hem

Measurement terminology and landmark definitions must be consistent
throughout the app and guide. Where more than one drafting convention
exists, define the convention used by the app and do not silently mix
methods.

## 6. Measurement and Calculation Rules

-   Store canonical measurement values in centimeters. Display values in
    cm or inch based on the user's selected unit.
-   Conversion: 1 inch = 2.54 cm. Convert display values from canonical
    cm; avoid repeated conversion/rounding drift.
-   Preserve body measurements as raw body measurements.
-   Ease is stored/calculated separately as garment ease; pattern
    dimensions are derived from body measurement + applicable ease and
    drafting rules.
-   Ease presets: fitted, regular/comfortable, oversized. Exact ease
    values must be defined by garment type and relevant measurement, not
    a single blanket amount. Treat initial values as editable drafting
    defaults and clearly label them.
-   Validation should flag missing required values, non-positive values,
    extreme/inconsistent entries, and possible unit mistakes. Warnings
    should be advisory and allow override with confirmation when
    appropriate; do not silently rewrite user-entered measurements.
-   Do not assert that waist must always be smaller than hip for every
    body. Use broad plausibility checks and contextual warnings.
-   Pattern preview is an educational preliminary outline, not a
    production-ready pattern unless later validated against a defined
    drafting method.

## 7. Proposed Data Model (Provisional; must be reconciled with firestore.rules)

The schema below is a design proposal, not permission to alter the
provided rules.

### `users`

-   `uid` (Firebase Auth UID)
-   `displayName`
-   `email`
-   `createdAt`
-   `updatedAt`
-   minimal preferences (unit, language)

### `measurementProfiles`

-   `profileId`
-   `ownerUid`
-   `personName`
-   optional profile fields (age, gender, heightCm, weightKg)
-   `createdAt`
-   `updatedAt`
-   `archived` or deletion state only if supported by rules

### `measurementRecords`

-   `recordId`
-   `profileId`
-   `ownerUid`
-   `garmentCategories`
-   `measurementsCm` (typed named measurement keys)
-   `unitPreference`
-   `easePreset`
-   `easeValuesCm`
-   `notes`
-   `measurementDate`
-   `createdAt`
-   `updatedAt`

### `shareGrants` (only if supported by the unchanged rules)

-   `shareId` (unguessable token)
-   `ownerUid`
-   resource reference(s)
-   permission: view/download PDF
-   `expiresAt`
-   `revokedAt` or active state
-   created timestamp

Sharing implementation must not rely on unrestricted public Firestore
reads. If existing rules cannot securely support share grants, use a
compatible alternative only after review and approval. Do not introduce
Cloud Functions or paid services without approval.

## 8. Authentication, Sharing, and Privacy

-   Firebase Google Authentication for account access.
-   Firestore access controlled by the existing `firestore.rules` file,
    unchanged.
-   Student-to-teacher sharing is explicit, limited to selected records,
    and revocable where supported.
-   QR code contains a share URL/token, not raw measurement data.
-   QR share page reveals only the selected record and only within the
    configured expiration.
-   PDF export should be generated client-side where feasible, avoiding
    server-side processing and unnecessary data transfer.
-   Email sharing should use the device's email compose flow or another
    approved method; do not claim automated email delivery without a
    server integration.
-   Do not store Gemini API keys in the browser. AI features are out of
    scope for V1.
-   Camera scan is out of scope for V1; V1 uses tape-measure entry with
    visual guidance.

## 9. UI/UX Design System

### Visual direction

Neon Lime × Dark Editorial, based on the latest user-provided reference.

### Colors

-   Neon Lime: `#C6FF00` --- primary action, selected state, key
    highlights
-   Charcoal: `#202124` --- main dark background
-   Soft White: `#F5F5F5` --- readable text/light export surfaces
-   Mid Gray: `#777777` --- secondary text
-   Border Gray: `#454545` --- separators and subtle borders
-   Alert Red: `#FF4D4D` --- error/danger only

### UX rules

-   Minimal menus and concise copy.
-   Use bold editorial display typography for page headings, but
    readable Thai-capable font for forms and measurements.
-   Choose a Thai font (e.g. Noto Sans Thai) with legible numerals.
-   Forms should have clear labels, large numeric values, and generous
    spacing.
-   Keep decorative pixel/geometric graphics mostly to landing/dashboard
    surfaces.
-   Measurement screens must prioritize legibility and accuracy over
    decoration.
-   PDF export uses a print-friendly white background and dark text.
-   Responsive layouts for mobile, tablet, and desktop.
-   Thai UI copy; date display should allow B.E. or A.D. choice.

## 10. Technology and Deployment

-   React frontend.
-   Firebase Authentication and Firestore on Spark plan.
-   Netlify deployment connected to GitHub.
-   No service requiring credit-card billing unless the user explicitly
    approves.
-   Do not use Cloud Run, Cloud Functions, Firebase Cloud Storage, or
    paid APIs without explicit approval.
-   Store larger files outside Firestore; V1 PDF is generated
    client-side and downloaded/shared.
-   Firebase web config may be included in frontend; secret credentials
    may not.
-   Firestore region: Singapore (`asia-southeast1`); confirm before
    creating the database because location is difficult/impossible to
    change later.

## 11. Module Plan (8 Modules)

### Module 1 --- Foundation & UI Design System

-   React project foundation and existing-project conventions.
-   App shell, responsive layout, navigation, theme tokens.
-   Landing/dashboard UI scaffolding using Neon Lime × Dark Editorial.
-   Placeholder routes/pages only as structural scaffolding, not fake
    working features.
-   No Firebase Auth or Firestore implementation yet.

### Module 2 --- Authentication & Security

-   Google Sign-In and session states.
-   Integrate only after `firestore.rules` review.
-   Implement security-level-3 UI behavior compatible with unchanged
    rules.

### Module 3 --- Measurement Profiles & Database

-   Profile CRUD, search, record structure, ownership.
-   Firestore queries and rules compatibility.

### Module 4 --- Measurement Engine & Interactive Body Guide

-   Measurement categories and step workflow.
-   Body-guide landmark interactions.
-   Unit conversion and validation.

### Module 5 --- Ease Calculation & 2D Pattern Preview

-   Garment-specific ease presets and derived dimensions.
-   Preliminary 2D front/back pattern outline and annotations.

### Module 6 --- PDF Export & QR Code Sharing

-   A4 print-friendly PDF.
-   Time-limited, revocable share URL/QR if supported securely by
    unchanged rules.
-   PDF view/download page.

### Module 7 --- Fabric Yardage & Student-Teacher Collaboration

-   Approximate fabric estimator for 45-inch/60-inch widths.
-   Explicit consent-based record sharing to teachers.

### Module 8 --- Final QA, Optimization & Deployment

-   Regression, responsive, accessibility basics, data protection
    review.
-   Netlify/GitHub deployment and final audit.
-   No new features during final QA.

## 12. Definition of Done

A module is not considered verified until the user tests it.

Status labels: - Designed - Implemented - Tested - Verified

For each module: 1. Save a restore point (AI Studio checkpoint or GitHub
sync). 2. Apply one prompt. 3. Test the specified cases. 4. Report
issues with error text or screenshots. 5. Repair the smallest affected
area. 6. Update `PROJECT_STATUS.md` after user verification.

## 13. Decisions Log

-   Target users: fashion undergraduate students and general public.
-   Measurement approach: hybrid (tape-measure workflow as V1,
    camera-assisted estimation later).
-   Student user may maintain multiple person profiles.
-   Student-to-teacher sharing is consent-based.
-   QR recipients may view/download PDF without login using an explicit
    share grant; expiration/revocation required.
-   Security target: Level 3.
-   Firestore region: Singapore (`asia-southeast1`).
-   V1 pattern functionality: ease calculation and preliminary 2D
    preview.
-   UI reference: latest Neon Lime × Dark Editorial image.
-   Hosting: Netlify via GitHub.
-   Firebase plan: Spark/free; no credit-card-required services.
-   `firestore.rules` must remain unchanged; exact file review is a
    blocking dependency for final security/data architecture.
-   Blueprint is frozen only after user approval.

## 14. Open Dependencies / Risks

1.  Exact `firestore.rules` file must be supplied and reviewed before
    Module 2--3 security/data implementation.
2.  Measurement drafting conventions and ease values must be
    specified/validated before treating 2D preview as pattern drafting
    output.
3.  Public share URLs without login must be compatible with existing
    rules; otherwise the feature needs a revised approved approach.
4.  The app must describe pattern and fabric estimates as preliminary
    unless validated.
5.  Netlify environment/configuration details must be handled without
    exposing secret keys.
