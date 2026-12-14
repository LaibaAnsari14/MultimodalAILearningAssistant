# CurioCortex – Screen-by-Screen UI Prompts

One detailed, self-contained prompt per frontend screen of `Frontend_final` (Next.js 14 + Tailwind), for AI UI generators such as v0, Google Stitch, Figma Make or Lovable. Every prompt restates the design tokens (Inter, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6) and uses the real labels, copy, states and navigation from the code. Paste the shell prompt for a role first if your tool supports multi-step context. Alternative prompts for the most complex screens are in [SCREEN_PROMPT_VARIANTS.md](SCREEN_PROMPT_VARIANTS.md).

## Contents

- **Part 1 – Entry flow & core student screens**
  - Student app shell
  - Splash
  - Onboarding
  - Sign In
  - Forgot Password
  - Reset Password
  - Home dashboard
  - Materials
  - Course
  - Course Materials
  - Material Viewer
  - Upload / Add Material
  - Search
  - Notifications
  - Bookmarks
- **Part 2 – Student learning screens**
  - AI Tutor
  - Practice hub
  - Generate Summary
  - Summary result
  - Create Quiz
  - Quiz play
  - Quiz Results
  - Quiz Review
  - Generate Flashcards
  - Study Flashcards
  - Exam Prep
  - Exam Summary
  - Progress
  - Profile
  - Settings
- **Part 3 – Teacher portal**
  - Teacher portal shell
  - Teacher Dashboard
  - Topic Tracker
  - Teacher Materials (Uploads)
  - Upload Material
  - Material Processing
  - Review Student Upload
  - Teacher Exam
  - Teacher Notifications
  - Teacher Profile
  - Edit Teacher Profile
- **Part 4 – Admin panel**
  - Admin panel shell
  - Admin Overview
  - Admin Users
  - Admin Courses
  - Admin Section detail
  - Admin Sessions
  - Admin Materials
  - Admin Exam coverage

---

## Part 1 – Entry flow & core student screens

### Student app shell
**Route:** all signed-in student routes · **Role:** Student · **Source:** `components/layout/AppShell.jsx`, `components/layout/NavLinks.jsx`, `components/layout/NavigationDrawer.jsx`, `config/navigation.js`

```text
Design the signed-in app shell for CurioCortex, a "University Learning Companion": an AI learning assistant for university students. Every student screen sits inside this shell. It is responsive and mobile-first, built with Next.js and Tailwind.

Design system: Inter font. Canvas #EEF0F8, ink text #1B1D4A, primary #2F3192, accent/hover #3A3DAE, muted text #8A8FA6, borders #E6E8F2 / #E2E5F0. lucide-react icons. Subtle fade-in entrance animations that respect reduced motion.

DESKTOP (lg and up): a fixed left sidebar, 248px wide, full height, on the canvas colour with a 1px #E2E5F0 right border. At the top is the brand mark: a 44px white rounded-12 logo tile (a small brain/book logo image) next to the bold 22px wordmark "CurioCortex" in ink. The logo tilts slightly on hover. Below it, with 32px gap, is a vertical nav of 44px rows (12px radius, 20px icon plus a 14.5px label): Home (House), Materials (Files), Tutor (MessageCircle), Practice (Brain), Progress (ChartLine). The active row is a white pill with primary text, semibold weight and a faint shadow. Inactive rows use muted text and turn white/70 with ink text on hover. Page content sits to the right (left padding 248px).

MOBILE / TABLET: no sidebar. A fixed bottom tab bar, 64px tall, white at 95% opacity with backdrop blur and a 1px #E6E8F2 top border. It has 5 equal columns with the same items, each showing a 20px icon above an 11px label. The active tab uses primary colour and semibold weight; inactive tabs are muted. Respect the safe-area inset. Content gets 88px of bottom padding. Materials stays active on /upload and /courses/*/materials. The tab bar is hidden on the full-screen focus pages Search and Notifications.

SIDE DRAWER (all sizes, opened from the hamburger button on the Home header): a #1B1D4A overlay at 35% opacity, plus a white panel that slides in from the left. The panel is 305px wide (max 85vw), with 18px side padding and a 2xl shadow.
- Top: identity row with a 50px circular avatar (photo, or initials such as "AR" in accent on a #E2E4F7 circle), the name "Amna Rashid" (16px bold), the ARID number "2023-ARID-1259" (11.5px muted) and a 36px X close button.
- Primary list of 42px rows, each with a 19px icon and a 14px label: Dashboard (LayoutDashboard), Courses (BookOpen, with an accent ChevronDown that rotates when expanded), Bookmarks, Progress, Exam Preparation (GraduationCap).
- Courses expands smoothly into an indented sub-list of 12px course links: "Natural Language Processing (NLP)", "Artificial Neural Networks and Deep Learning (ANN&DL)", "Operating Systems (OS)", "Applied Physics (AP)", "Human Computer Interaction & Computer Graphics (HCI&CG)". With no courses it shows "No courses yet".
- A #E6E8F2 divider, then Profile (User) and Settings (Settings).
- Last, a red "Log Out" row (LogOut icon, #D63A4A, semibold, hover #FCEBEC) that signs out and returns to /sign-in.
- Active rows are #E6E7F9 with primary semibold text. Courses auto-expands while viewing a course. Escape or a backdrop click closes the drawer, and body scroll locks while it is open.
```

### Splash
**Route:** `/splash` · **Role:** Student (all users) · **Source:** `components/screens/SplashScreen.jsx`

```text
Design a full-screen splash/boot screen for CurioCortex, an AI-powered university learning companion. Every user sees it first while the app checks the backend and prepares the session. It then auto-redirects to the onboarding screen. There is no user interaction.

Layout: one full-viewport navy screen (background #252A78; the navy family in the brand is #1E2265 / #171A52 / #141747) with white text, all content centred. It looks the same on mobile and desktop, just scaled up from md.

Centre stack, shifted slightly above centre:
1. App logo tile: a white rounded square, 82px with 22px radius on mobile and 104px with 28px radius on desktop, showing the CurioCortex brain/book logo, with a soft shadow. It scales in on load and tilts slightly on hover.
2. Wordmark "CurioCortex": 36px (52px desktop), bold, tight tracking, white, 24–32px below the logo.
3. Two tagline lines in lavender #CAD0EE, 15.5px (18px desktop): "Your learning materials, understood." and "Your study plan, personalized."
4. A pill badge: background #D2F5F2 (teal family #D7F8F5), text #077D74 (teal #0B8C83), with a small graduation-cap icon and the uppercase, bold, letter-spaced 10–11px label "UNIVERSITY LEARNING COMPANION".
The items fade up one after another (120ms, 220ms, 320ms delays).

Bottom loading area, about 44px from the bottom (64px desktop): a thin progress bar, 160px wide (220px desktop) and 5px tall, with a rounded track of #3B3F88 and a white fill that animates its width. Under it is an 11–13px status line in muted lavender #9A9FCB (subtext #8F99CF). The bar steps through 25% "Checking system status...", then 50% "Verifying secure credentials...", then 70% and 100% "Preparing your study space...". The initial text is "Preparing your study space...". Mark it up as a live status region and a progressbar.

Behaviour: after the bar reaches 100% and the backend health check finishes, wait about 400ms, then navigate to /onboarding. No buttons, no error UI. The text is unselectable and overflow is hidden. Keep it calm, premium and minimal.
```

### Onboarding
**Route:** `/onboarding` · **Role:** Student (new users) · **Source:** `components/screens/OnboardingScreen.jsx`, `content/onboarding.js`, `components/onboarding/*`

```text
Design a 3-step onboarding carousel for CurioCortex, an AI-powered university learning companion. New students see it before signing in.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, lavender #CAD0EE, teal badge #D7F8F5 background with #0B8C83 text. Primary button: 48px tall, 14px radius, #2F3192, white 15px semibold, hover #3A3DAE with a glow shadow, pressed scale 0.98.

Header (max width 1152px, centred): on the left the brand mark (a 38–44px white rounded logo tile plus the bold 20–22px wordmark "CurioCortex"). On the right a plain muted 15px "Skip" text button that ends onboarding and goes to sign-in.

Main area: on mobile, a single column with the hero card on top and the copy below. On desktop (lg), a 2-column grid with the hero card on the left (max 500px) and the copy plus actions on the right, vertically centred, with an 80px gap.

Hero card: a photo card with a 350:381 aspect ratio, 40–48px corner radius, deep soft shadow and a lavender fallback background. It carries a light white wash and zooms slightly on hover. In the top-left corner sits a small uppercase teal pill badge. In the bottom area sit 3 stacked frosted-white feature chips, 34px tall (44px desktop), 12–14px radius, each with an accent lucide icon and a 12–14px semibold ink label. The chips nudge right on hover and fade up in sequence.

Copy: a large, light-weight headline (28px mobile, 40px tablet, 52px desktop, normal weight) with one phrase coloured accent #3A3DAE. Below it, a muted 14.5–17px description, max 480px wide.

Below the copy: a step indicator with 3 pager dots. The active dot is a 28×7px primary pill; inactive dots are 7px #C8CBD8 circles, clickable to jump. Then the primary button (full width on mobile, 260px on desktop).

Slides (real content):
1. Badge "ANY FORMAT". Photo: two students on laptops in a computer lab. Chips: "Lecture PDFs & slides" (FileText), "Handwriting & diagrams" (ScanLine), "Recorded explanations" (AudioLines). Title "Bring every way you learn", with "every way" highlighted. Description: "Upload lecture PDFs, screenshots, handwritten notes, recordings, or quick text. CurioCortex turns them into one searchable study library." Button "Next".
2. Badge "GROUNDED INTELLIGENCE". Photo: a student in headphones. Chips: "Cited AI tutoring" (MessageCircle), "Exam-ready summaries" (AlignLeft), "Quizzes & flashcards" (Layers). Title "Answers you can trust", with "trust" highlighted. Description: "Ask questions in your own words. Every explanation is grounded in your uploaded courses, with page-level citations you can open instantly." Button "Next".
3. Badge "STUDY SMARTER". Photo: students revising in an evening study space. Chips: "Weekly progress signals" (ChartLine), "Weak-topic revision" (Target), "Personalized study plan" (CalendarCheck). Title "Revision that adapts to you", with "adapts" highlighted. Description: "See strong and weak topics, track quiz trends, and get a focused revision plan that changes as your understanding grows." Button "Continue to sign in", with an ArrowRight icon that nudges right on hover.

Behaviour: Next advances the slide. On the last slide the button (or Skip) fades the whole page out and navigates to /sign-in. Keyboard: Right arrow or Enter goes to the next slide, Left arrow to the previous one. Each slide's content animates in (scale-in card, fade-up text).
```

### Sign In
**Route:** `/sign-in` · **Role:** Student (also teachers/admins) · **Source:** `components/screens/SignInScreen.jsx`, `hooks/useSignInForm.js`, `lib/validators.js`

```text
Design a clean "Welcome back" sign-in screen for CurioCortex, an AI-powered university learning companion. Students (and teachers/admins) sign in here with their university (ARID) email.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, input border #E2E5F0. lucide icons.

Layout: the whole page is the canvas colour, with one centred column 342px wide (420px from md) and vertical padding. No card wrapper: the form sits directly on the canvas. The same layout on desktop, just larger type.

Top to bottom:
1. App logo: 84px (96px desktop) white rounded square (18–22px radius) with the CurioCortex logo and an indigo-tinted drop shadow, centred. It scales in and tilts slightly on hover.
2. Headline "Welcome back": 28px (34px desktop), bold, left-aligned.
3. Subtitle "Continue with your university learning companion.": 15–16px, muted.
4. Form:
   - Field label "ARID Email" (11.5–13px, medium). The input is 46px tall (50px desktop), 14px radius, white with a 1px #E2E5F0 border and a leading User icon. Placeholder "2023-arid-1259@biit.edu.pk". On focus the border turns accent, a soft 3px accent ring appears and the icon turns accent. Hover darkens the border to #C9CDE3.
   - Field label "Password": same style with a leading Lock icon, placeholder "••••••••••" and a trailing Eye / EyeOff button to show or hide the password.
   - A right-aligned link "Forgot password?" (11.5–13px, bold, accent, underlines on hover) that goes to /forgot-password.
   - Primary button "Sign in" (full width, 48px, 52px desktop, 14px radius, #2F3192, white semibold) with a leading ArrowRight icon that slides right on hover.

Validation and states:
- Inline field errors in 12px red under the field, and the field border turns red-400 with a red icon. Errors: "Enter your ARID email."; "Enter a valid email or ARID number." (an ARID number such as 2023-ARID-1259 is also accepted); "Enter your password." Errors clear as the user types.
- Form-level error (for example wrong credentials) is a red 13px alert line above the button, defaulting to "Sign in failed. Please try again."
- Submitting: the button is disabled at 60% opacity, shows a spinning LoaderCircle and reads "Signing in...".
- Success: redirect by role. Students go to /home, teachers to /teacher, admins to /admin.

Motion: the headline, subtitle and form fade up in sequence (100ms / 170ms / 240ms). Minimal, airy and trustworthy.
```

### Forgot Password
**Route:** `/forgot-password` · **Role:** Student · **Source:** `components/screens/ForgotPasswordScreen.jsx`, `components/auth/ResetLinkSentNotice.jsx`, `hooks/usePasswordResetForm.js`

```text
Design a "Forgot your password?" screen for CurioCortex, an AI university learning companion. A student enters their ARID number and receives a reset link by email.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. Success green #13866A on #DDF3EC with a #A8DFC9 border. lucide icons.

Layout: a single centred column 342px wide (420px from md), full height, as a flex column. Header at the top, form vertically centred, confirmation pinned at the bottom.

1. Header: a 36px (40px desktop) white rounded-10 back button with an ArrowLeft icon and a faint shadow that links back to /sign-in (aria "Back to sign in"). Next to it, the title "Reset password" (20–22px semibold).
2. Icon tile: a 58px (64px desktop) rounded-16 tile in #E2E4F7 with an accent KeyRound icon. It scales in.
3. Headline "Forgot your password?": 24px (30px desktop), bold.
4. Body copy (14.5–16px, muted): "Enter your ARID number. We’ll send a secure reset link to your registered university email."
5. Field "ARID number": label 11.5–13px; a 46–50px white input with 14px radius, a #E2E5F0 border and a leading BadgeCheck icon. Placeholder "2023-ARID-1259". Input is auto-uppercased with no spellcheck.
6. Primary button "Send reset link" (full width, 48–52px, 14px radius, #2F3192) with a leading Send icon that nudges up and right on hover.

States:
- Validation errors in 12px red under the field (red border): "Enter your ARID number." and "Use the format 2023-ARID-1259."
- Request error: a red 13px alert above the button, "Couldn't send the reset link. Please try again."
- Sending: the button is disabled with a spinner and reads "Sending...".
- Success: at the bottom of the screen a green confirmation card fades up. It has 16px radius, #DDF3EC background and a #A8DFC9 border. Inside: a CircleCheck icon with "Reset link sent" in green; then "Check a•••••@biit.edu.pk. The link expires in 30 minutes." in 11.5–13px ink (masked email and expiry come from the server). Below that a resend row: while cooling down, a bold green 10.5–12px line with a Clock icon, "Resend available in 00:59", counting down mm:ss. When the countdown reaches zero it becomes a bold green "Resend link" text button with a RotateCw icon; while resending the icon spins and the text reads "Resending...".
- Submitting the same ARID number again during the cooldown does nothing.

Motion: fade-up sequence for the headline, copy and form. The card is a polite live region.
```

### Reset Password
**Route:** `/reset-password?token=…` · **Role:** Student · **Source:** `components/screens/ResetPasswordScreen.jsx`

```text
Design a "Choose a new password" screen for CurioCortex, an AI university learning companion. A student lands here from the emailed reset link (URL contains ?token=...).

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. Success green #13866A on #DDF3EC with a #A8DFC9 border.

Layout: a single centred column, max 420px, with top padding (24px mobile, 40px desktop). No card.

1. Page header: a 36–40px white rounded-10 back button (ArrowLeft) plus the title "Reset password" (20–24px bold). Back goes to the previous page, or to /sign-in as the fallback.
2. A 58px rounded-16 icon tile in #E2E4F7 with an accent KeyRound icon, 40px below the header.
3. Headline "Choose a new password" (24px, 28px desktop, bold).

Then one of three states:
A) Form (valid token): two password fields stacked 20px apart. Labels are "New password" and "Confirm password". Each input is 46–50px, white, 14px radius, with a #E2E5F0 border, a leading Lock icon and a trailing Eye/EyeOff show-hide toggle, plus an accent focus ring. Then the full-width primary button "Update password" (48–52px, #2F3192, white semibold).
   Validation shows inline 12px red messages and red borders: "Use at least 8 characters." under New password; "Passwords don’t match." under Confirm. A server error appears as a red 13px line above the button, defaulting to "Couldn’t reset your password."
   Saving: the button is disabled with a spinning LoaderCircle before the label.
B) Done: a green success card (16px radius, #DDF3EC, #A8DFC9 border) with a CircleCheck and "Password updated" in green 15px. Under it, the accent semibold link "Sign in with your new password →" to /sign-in.
C) Missing token: a muted 14px paragraph instead of the form: "This reset link is incomplete. Request a new one from Forgot password." Here "Forgot password" is an accent semibold link to /forgot-password.

Keep it minimal and calm, matching the Forgot password and Sign in screens.
```

### Home dashboard
**Route:** `/home` · **Role:** Student · **Source:** `components/screens/HomeScreen.jsx`, `components/dashboard/*`, `content/mock/dashboard.js`

```text
Design the student Home dashboard for CurioCortex, an AI-powered university learning companion. A student lands here after signing in to resume studying, see their stats and jump to tools. It sits inside the app shell (desktop: 248px left sidebar; mobile: 64px bottom tab bar with Home active).

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. Cards are white with 16px radius, a 1px #E6E8F2 border and a very soft shadow. Icon-tile tones (background/icon): cyan #DDF0F4/#1593A6, teal #DCEDED/#4E8E8C, amber #F3E7D9/#B7791F, rose #F6E2E6/#D04A5A, indigo #E4E6F8/#3A3DAE.

Container: max 1200px with 20–40px padding.

Header:
- A 38–42px white rounded-12 icon button with a Menu icon that opens the side drawer.
- A 44px (52px desktop) circular avatar showing initials "AR" in accent on #E2E4F7.
- A small muted line "Welcome, Amna" above the bold heading "Ready to make progress?" (19px, 26px desktop).
- On the right, a Bell icon button with a red notification dot (3 unread) linking to /notifications.
- The search bar sits under the header on mobile and inline on the right on desktop (380–440px). It is a 46px white rounded-14 bar with an accent Search icon and the muted placeholder "Search courses, notes, or topics", and opens /search.

Cards (mobile, single column in this order):
1. Academic week card: a small uppercase muted label "ACADEMIC WEEK", the big bold "Week 6 of 16", and on the right a pill "Fall 2026" (#E2E4F7 background, accent text). Below, the accent link "Prepare for exams" with a GraduationCap icon, going to Exam Preparation.
2. Continue learning card: a navy #24287A card with 18px radius and a deep indigo shadow that lifts on hover. It holds a teal pill "CONTINUE LEARNING" (#D7F8F5 / #0B8C83), "68%" at the top right in lavender #CAD0EE, the title "Artificial Neural Networks (ANN) — Module 08" (17.5px, 26px desktop, medium weight, white) and the topic "Convolutional layers & backpropagation" in lavender. At the bottom is a progress bar with a #E5E7F0 track and a #1593A6 fill at 68%. The whole card links to the material.
3. Quick actions: 4 columns, each a 42px (52px desktop) rounded-12 tinted icon tile with a label below: Upload (CloudUpload, cyan), Summary (AlignLeft, teal), Quiz (CircleHelp, amber), Flashcards (Layers, rose). The tiles lift on hover.
4. Two stat cards side by side: "QUIZ AVG" showing 82% with a green #13866A Trophy icon; "STUDY TIME" showing 6h 40m with a cyan Clock icon. The labels are small uppercase muted text; the values are 21–26px bold. A missing quiz average shows "—".
5. Recent materials card: the heading "Recent materials" and an accent bold "View all" link to /materials. Rows: a type tile (indigo FileText for PDF, cyan AudioLines for audio), a bold title and a muted meta line. Example rows: "Machine Learning — Module 08", "PDF · 32 pages · 2h ago"; "Convolutional Neural Networks (CNN) — Lecture recording", "Audio · 18 min · Yesterday". Each row has a "..." (Ellipsis) menu with the options Open / Summarize / Generate quiz / Make flashcards. The empty state reads "No materials yet. Upload your first lecture to get started." with "Upload" as a link.

Desktop (12-column grid): Continue learning spans 8 columns over 2 rows on the left, with Academic week and the stats row stacked in the right 4 columns. In row 3, Recent materials takes 8 columns and Quick actions 4. Cards fade up with staggered delays.

States: loading shows a pulsing #E1E4F0 skeleton that mirrors the grid (avatar circle, text bars, blocks). An error shows a centred card "Couldn’t load your dashboard" with the error message and a primary "Try again" button with a RefreshCw icon.
```

### Materials
**Route:** `/materials` · **Role:** Student · **Source:** `components/screens/MaterialsScreen.jsx`, `components/materials/CourseMaterialCard.jsx`, `content/mock/materials.js`

```text
Design the "Materials" screen for CurioCortex, an AI university learning companion. A student sees their enrolled courses for the current semester and picks one to open its learning materials. It sits in the app shell (desktop: 248px sidebar; mobile: bottom tabs with Materials active).

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E6E8F2/#E2E5F0. Cards are white with 16px radius and a soft shadow.

Container: max 960px, centred, 20–32px padding.

1. Page header: a 36–40px white rounded-10 back button (ArrowLeft) and the bold title "Materials" (20px, 24px desktop).
2. Filter input: 46–50px, white, 14px radius, #E2E5F0 border, with an accent Search icon and the placeholder "Search enrolled courses...". A round X clear button appears once there is text. Focus shows an accent border and a soft ring. It filters live on abbreviation, title and teacher.
3. Section row: the heading "Current semester" (17–19px bold) with a pill on the right, "Fall 2026" (#E2E4F7 background, accent 11px semibold). Under it a muted 11.5px line: "4 enrolled courses · 79 learning materials".
4. Course cards: one column on mobile, two columns on desktop, 12–16px gap. Each card is 16px radius with 14–20px padding and contains:
   - a 46–52px rounded-12 icon tile with an accent icon (Brain, Languages, CodeXml, Monitor)
   - the bold abbreviation (17–18px)
   - the full title (12–13px muted)
   - the teacher name (10.5px muted)
   - the material count in bold accent, e.g. "24 materials"
   - a ChevronRight at the right edge that nudges on hover.
   Cards lift 2px on hover and fade up staggered. The last-opened course is highlighted with a #E6E7F9 background and #CFD2F3 border (tile #D5D8F5); the others are white with a #E6E8F2 border (tile #E6E7F3).
   Sample data:
   - ANN & DL, Artificial Neural Networks & Deep Learning, Dr. Ayesha Khan, 24 materials (highlighted, Brain)
   - NLP, Natural Language Processing, Dr. Omar Ali, 18 materials (Languages)
   - AP, Advanced Programming, Prof. Sara Ahmed, 16 materials (CodeXml)
   - HCI & CG, Human–Computer Interaction & Computer Graphics, Dr. Bilal Hassan, 21 materials (Monitor)
   Tapping a card opens /courses/{id}/materials.
5. Footer hint: a muted 11.5px line with an Info icon, "Choose a course to view teacher materials and add your own study resources."

States: loading shows 4 pulsing #E1E4F0 blocks, 112px tall, in the same grid. An error shows a centred white card "Couldn’t load your courses" with the message and a primary "Try again" button with a RefreshCw icon. When the filter has no matches: muted text "No courses match “xyz”."
```

### Course
**Route:** `/courses/[courseId]` · **Role:** Student · **Source:** `components/screens/CourseScreen.jsx`, `components/course/CurrentModuleCard.jsx`, `components/course/ModuleRow.jsx`, `content/mock/course.js`

```text
Design a Course detail screen for CurioCortex, an AI university learning companion. A student opens one enrolled course (from the side drawer's Courses list) to continue the current module, launch AI course tools and browse the weekly module timeline. It sits in the app shell (desktop sidebar / mobile bottom tabs).

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. Cards are white with 16px radius, a #E6E8F2 border and a soft shadow. Tones (background/icon): green #DDF3EC/#13866A, cyan #DDF0F4/#1593A6, indigo #E4E6F8/#3A3DAE, teal #DCEDED/#4E8E8C, amber #F3E7D9/#B7791F.

Container: max 1100px.

1. Header: a white rounded-10 back button with a ChevronLeft icon. The title "Artificial Neural Networks and Deep Learning (ANN&DL)" (20–24px bold) and the muted subtitle "CAI-361 · Dr. Sadaf Gul".
2. Current module card: navy #24287A, 18px radius, deep shadow, white text. It contains:
   - a white pill with the ink module code "ANN&DL-Wk-5-Lec-9-10-CNN"
   - the bold title "Convolutional Neural Networks" (17px, 24px desktop)
   - a 7px progress bar with a #E5E7F0 track and a #1593A6 fill at 64%
   - a full-width 42–48px rounded-12 button in #3A3FA8 (hover #4A50BE) reading "Continue CNN Architectures", which opens the next lesson's material.
3. Course tools: 4 columns, each an outlined tinted tile (42–52px, 12px radius, with a thin inner border in the icon colour) with a label below: "Ask AI" (MessageCircle, indigo) opens the course-scoped AI tutor; "Summary" (AlignLeft, teal); "Quiz" (CircleHelp, amber); "Flashcards" (Layers, indigo). Each opens that tool pre-scoped to this course.
4. "Course modules" section card: the bold title plus an accent "View all" / "Show less" action that only appears when there are more than 5 modules. Below it, rows with a 36–40px status tile, the module code as the title, a subtitle and a chevron tinted to match:
   - Covered: green CircleCheck, "ANN&DL-Wk-1-Lec-1-2-Perceptron", "Covered"; "ANN&DL-Wk-2-Lec-3-4-Gradient Descent", "Covered"
   - Current: cyan CirclePlay on a highlighted #E1E4EF row, "ANN&DL-Wk-5-Lec-9-10-CNN", "5 lessons · Current module"
   - Locked: indigo Lock, "ANN&DL-Wk-9-Lec-17-18-GNN", "Starts next week"; "ANN&DL-Wk-10-Lec-19-20-CNN", "Starts next week"; "ANN&DL-Wk-12-Lec-23-24-RNN", "Starts 9 Jan" (other variants: "Starts tomorrow", "Starts in 3 days", "Coming soon").
   Rows link to the module's material, or to the course materials page.
   Empty state: "No modules published yet."

Desktop: a 12-column grid. The current module card and the tools sit on the left (7 columns); the modules card is on the right (5 columns), top-aligned. Mobile: stacked in the order above.

States: loading shows a skeleton (back button square, title bars, a 170–220px block, a 70px block and a 260px block). An error keeps the header titled "Course" and shows an error card, either "Course not found" (no retry button) or "Couldn’t load this course" with a primary "Try again" button.
```

### Course Materials
**Route:** `/courses/[courseId]/materials?tab=uploads|mine|bookmarks` · **Role:** Student · **Source:** `components/screens/CourseMaterialsScreen.jsx`, `components/materials/MaterialTabs.jsx`, `MaterialSection.jsx`, `MaterialItemCard.jsx`, `UploadCallout.jsx`

```text
Design the per-course Materials screen for CurioCortex, an AI university learning companion. A student browses the teacher's uploads and classmates' shared uploads for one course, manages their own uploads and saved bookmarks, and uploads new material. It sits in the app shell (Materials tab active).

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E6E8F2. Type tiles: indigo #E4E6F8/#3A3DAE (PDF, slides), cyan #DDF0F4/#1593A6 (audio, images), amber #F3E7D9/#B7791F (handwritten, image), teal #DCEDED/#4E8E8C (text).

Container: max 1100px.

1. Header: a white rounded-10 back button (ArrowLeft, falls back to /materials) and the title "Materials".
2. Course line: the abbreviation "ANN & DL" in 17–20px bold accent with "Fall 2026" right-aligned in muted 11px; under it the muted title "Artificial Neural Networks & Deep Learning".
3. Pill tabs: three equal columns on mobile, auto-width with 32px padding on desktop, 34–38px tall, fully rounded: "Uploads", "My Uploads", "Bookmarks". The active tab is a filled primary pill with white text and a glow; inactive tabs are white with a primary/70 border and primary text. The selected tab is kept in the URL (?tab=).

Uploads tab:
- A search field (46–50px white rounded-14, accent Search icon, placeholder "Search", clear X). Search is debounced.
- Two sections, stacked on mobile and side by side on desktop:
  - "Teacher uploads" with a muted counter "Latest 7 of 24 · Newest first"
  - "Student uploads"
- Material cards: white, 14px radius, border. Each has a 42×48 rounded-10 type tile, a bold truncated title, the uploader in accent ("Dr. Ayesha Khan · Teacher" / "Laiba Javaid · Student" / "Me") and a muted meta line ("PDF · 32 pages · 05 Oct", "Images · 6 files · 03 Oct", "Audio · 10:42 · 04 Oct", "Handwritten Notes · 02 Oct").
- On the right of each card, a vertical pair of small actions: "View" (Eye, muted) and "Bookmark" (Bookmark icon in accent). When bookmarked, the icon is filled and the label reads "Saved".
- Sample teacher items: "ANN&DL-Wk-5-Lec-9-10-CNN", "CNN architecture diagrams", "Gradient descent derivation", "ANN&DL-Wk-4-Lec-7-8-Backpropagation", "Activation functions cheat sheet", "Lecture 6 recording". Student items: "Handwritten notes Before Mids", "CNN explained".
- Below the list, an accent "Show more" link ("Loading…" while it fetches).
- At the bottom, an upload callout card holding a full-width 34–42px primary button "Upload material" with a CloudUpload icon. It goes to /upload with this course pre-selected.

My Uploads tab: the section "My uploads" with cards but no View/Bookmark actions. Cards show status pills next to the meta: "Pending review" (#FCEFD8 / #B7791F), "Private" (canvas / muted), "Processing…" (indigo) and "Processing failed" (#FCE4E6 / #D63A4A). Sample items: "Neural network foundations", "CNN architecture diagrams", "Gradient descent derivation". Then the callout card with the title "Upload your material" and the note "Your uploads".

Bookmarks tab: the section "Bookmarks" with the empty text "No bookmarks yet. Tap Bookmark on any material to save it here."

Per-section states: two pulsing 72px skeleton cards while loading; "Couldn’t load materials. Try again" (with Try again as a link); empty text "Nothing here yet." / "You haven’t uploaded anything for this course yet."; for a search with no hits, "No materials match “query”.". Page-level load uses skeleton bars, and an error shows "Couldn’t load this course" with a Try again button.
```

### Material Viewer
**Route:** `/materials/[materialId]?page=N` · **Role:** Student · **Source:** `components/screens/MaterialViewerScreen.jsx`

```text
Design a Material Viewer screen for CurioCortex, an AI university learning companion. A student opens one learning material (a lecture PDF, slides, images, handwritten scans, an audio recording or a text note) and reads it inline, bookmarks it or downloads it. Time on this screen counts as study time. AI tutor citations deep-link here with ?page=N to open a PDF at that page. It sits in the app shell (desktop sidebar / mobile bottom tabs).

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E6E8F2/#E2E5F0. Cards are white with 16px radius and a soft shadow.

Container: max 1100px.

1. Page header: a white rounded-10 back button (ArrowLeft, falls back to /materials). The title is the material name, e.g. "ANN&DL-Wk-5-Lec-9-10-CNN" ("Material" while loading). The muted subtitle is "CAI-361 · Artificial Neural Networks and Deep Learning".
2. Info / action card: a white card whose items wrap on small screens. It contains:
   - a 40–44px type tile (indigo FileText for PDF)
   - the uploader line in accent, "Dr. Ayesha Khan · Teacher"
   - the muted meta line "PDF · 32 pages · 05 Oct · 18.6 MB"
   - action buttons on the right, all 38px tall with 10px radius:
     - "Bookmark": white with a #E2E5F0 border and accent text plus a Bookmark icon. It toggles optimistically to "Saved" with a filled icon and reverts if the request fails.
     - "Open" (ExternalLink, outlined): only for Word/PowerPoint files that have a server-made preview; opens it in a new tab.
     - A filled primary button: "Download" with a Download icon for Office files and other files that can't be previewed, otherwise "Open" with an ExternalLink icon. It opens the original file in a new tab.
3. Processing banner (only when the material is not yet indexed): a 12px-radius #FCEFD8 strip with 12.5px ink text, "This material is still being processed for AI features (tutor, summaries, quizzes)." If processing failed it reads "Processing failed: <error>".
4. Preview card: a large white card with overflow hidden. Its content depends on the file type:
   - PDF or text/markdown: an embedded viewer 75vh tall, opening at the requested page.
   - Word/PowerPoint: the server's PDF preview in a 75vh frame. While it loads, show a centred white overlay with a spinning accent LoaderCircle and the muted text "Preparing preview…".
   - Images or handwritten scans: a gallery with 12px padding, 1 column on mobile and 2 columns from sm. Each image sits in a rounded-10 bordered tile that opens full size in a new tab.
   - Audio: a full-width native audio player with 24px padding.
   - Unsupported types: a centred muted message, "This file type can’t be previewed in the browser — use **Download** to open it."

States: loading shows one large pulsing #E1E4F0 block (70vh, 16px radius). An error shows a centred card "Couldn’t open this material" with the error message and a primary "Try again" button with a RefreshCw icon.

Desktop and mobile share the same single-column layout. On mobile the action buttons wrap below the meta. Keep the reading surface dominant and the chrome light.
```

### Upload / Add Material
**Route:** `/upload?course=…` · **Role:** Student · **Source:** `components/screens/AddMaterialScreen.jsx`, `hooks/useUploadMaterialForm.js`, `components/upload/*`, `config/uploadTypes.js`

```text
Design an "Add Material" upload screen for CurioCortex, an AI university learning companion. A student uploads their own study material (a document, images, handwritten notes, a voice recording or typed text) to a course and week, chooses who can see it, and watches upload progress. It sits in the app shell (Materials tab active).

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E2E5F0. Cards are white with 16px radius. Primary button: #2F3192, 14px radius, white bold.

Container: max 760px, single column with 16–20px vertical spacing. The same layout on desktop, slightly larger.

1. Header: a white rounded-10 back button (ArrowLeft, falls back to /materials) and the title "Add Material".
2. Type picker (radio group): 5 equal columns on mobile, a row with 20px gaps on desktop. Each option is a 46–54px rounded-12 square tile with a label below:
   - "Document" (FileText), "Image" (Image), "Handwritten" (ScanLine), "Voice" (Mic), "Text" (NotebookPen).
   - Selected: a filled primary tile with a white icon and a glow, and a primary semibold label.
   - Unselected: white with a #DCDFEC border, ink icon and muted label; on hover the border turns accent and the tile lifts.
   Switching type clears the chosen files and errors.
3. Drop zone (for file types): a dashed 1.5px accent/70 border, #E6E7F9 background and 16px radius, with 24–36px vertical padding, centred. It contains a 48–56px white rounded-12 tile with an accent CloudUpload icon, a 19–22px ink prompt and a muted hint line. Prompt and hint per type:
   - Document: "Choose a document to upload", "Up to 50 MB · scanned pages supported" (.pdf .doc .docx .ppt .pptx)
   - Image: "Choose images to upload", "Up to 20 MB each · JPG, PNG" (multiple)
   - Handwritten: "Upload handwritten notes", "Photos or scans · up to 20 MB each" (multiple)
   - Voice: "Choose a recording to upload", "Up to 200 MB · MP3, M4A, WAV"
   Click or drag and drop. While dragging, the border turns primary, the background #DCDFF7 and the zone scales to 1.01. Chosen files appear as bold accent filename lines with a FileText icon.
   For Text: an 8-row white textarea instead (16px radius, #E2E5F0 border, accent focus ring) with the placeholder "Type or paste your notes".
4. "Subject" select: a 44–50px white rounded-12 field with a leading BookOpen icon and a ChevronDown, placeholder "Choose a subject". It defaults to the last-opened course, or to ?course=. Options are course titles.
5. "Week" select: same style with a CalendarDays icon. Options look like "Week 6 (5 Oct – 11 Oct)" and it defaults to the current week. It shows "Loading weeks…" while disabled. Under it, the muted hint "Final exams: 26 Dec – 31 Dec".
6. "Material title" text field, placeholder "e.g. Lecture 08 - Neural Networks". It auto-fills from the file name until the student edits it.
7. Visibility card: the label "Visibility" and a segmented 2-option control on #E9EBF5: "Only me" (Lock) and "Public" (Globe). The active option is a filled primary segment; "Only me" is the default. Below, the muted 10.5–12px note: "Only me keeps your upload private. Public uploads must be approved by the teacher first and can be accessed by others in this course."
8. Big primary button "Upload": 50–54px, 16px bold.

Validation (red borders and 12px red messages): "Choose a file to upload." / "Add some text to upload."; "Choose a subject."; "Choose the week this material belongs to."; "Give your material a title."; and a too-large file shows "“lecture.pdf” is larger than 50.0 MB.". An upload failure shows a red alert above the button: "Upload failed. Please try again."

Uploading: all inputs are disabled. The button shows a spinner and reads "Uploading…". Below it, a progress card (#E1E4EF background, 14px radius) shows "Uploading · 18.6 MB" with "42%" in accent on the right, and a 7px bar with a primary fill on a white/70 track.
Done: the button reads "Uploaded". The card turns green, showing a CircleCheck, "Uploaded · 18.6 MB" and "100%" with a #13866A bar. After about 0.9s the app navigates to the course's "My Uploads" tab.
```

### Search
**Route:** `/search?q=…` · **Role:** Student · **Source:** `components/screens/SearchScreen.jsx`, `hooks/useSearch.js`, `components/search/*`, `content/mock/search.js`

```text
Design a full-screen Search page for CurioCortex, an AI university learning companion. A student searches across courses, lecture materials and topics, with recent searches and live grouped results. This is a focus screen: on mobile the bottom tab bar is hidden. On desktop the 248px left sidebar stays.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. Cards are white with 16px radius, a #E6E8F2 border and a soft elevated shadow. Tiles: indigo #E4E6F8/#3A3DAE, cyan #DDF0F4/#1593A6.

Container: max 760px, centred.

1. Header: a 36–40px white rounded-10 back button with ChevronLeft and the bold title "Search".
2. Search input (autofocused on load): 46–52px tall, white, 14px radius, with a 2px #C9CDE3 border that turns primary on focus with a faint ring. It has a leading ink Search icon and the placeholder "Search courses, materials, topics". A round X "Clear search" button appears with text. Enter saves the query to recents.

Below the input (a live region), one of these states:
A) No query: a "Recent searches" card with a bold title and an accent bold "Clear" text button on the right (only when there are items). Rows: a 36px #E4E6F8 rounded-10 tile with an ink History icon, the query in 14px semibold ink, and an accent ArrowUpRight icon that nudges diagonally on hover. Sample rows: "regularization and overfitting", "Bayes theorem examples", "CNN feature maps". Tapping a row runs that search. Empty state: "No recent searches."
B) Searching (no results yet): a card with 2 skeleton rows (36px square plus two text bars, pulsing #E1E4F0).
C) Results: one card per group. The heading reads "Lecture materials · 7", with an accent "See all" link on the right when more results exist (goes to /materials?q=). Result rows show a tinted type tile, a bold truncated title, a muted subtitle, a bold uppercase type tag and a ChevronRight in the tag's colour. Example query "cnn":
   - "CNN Architectures — Lecture 08", "CS-432 · Dr. Sadaf Gul", tag PDF (indigo FileText)
   - "Feature map hierarchy diagram", "Visual notes · CNN Architectures", tag NOTE (cyan Image)
   Other types: AUDIO (cyan AudioLines), e.g. "CNN lecture notes", "Audio · CS301 ANN & DL"; SLIDES (indigo Presentation), e.g. "Backpropagation in conv layers".
   Clicking a result saves the query to recents and opens /materials/{id}.
D) No results: a card with muted text "No results for “quantum”."
E) Error: a card with the muted text "Search failed: <message>".

Behaviour: typing is debounced by 300ms and the query is mirrored to ?q= so results are shareable. Cards fade up. Mobile and desktop share the same narrow centred column.
```

### Notifications
**Route:** `/notifications` · **Role:** Student · **Source:** `components/screens/NotificationsScreen.jsx`, `components/notifications/*`, `content/mock/notifications.js`

```text
Design a Notifications screen for CurioCortex, an AI university learning companion. It combines announcements from the student's teacher (new PDFs, audio), system updates, and personal AI revision suggestions. This is a focus screen: the mobile bottom tab bar is hidden. On desktop the left sidebar stays.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. Cards are white with 16px radius, a #E6E8F2 border and a soft shadow that deepens on hover. Cyan tile #DDF0F4/#1593A6.

Container: max 760px.

1. Header: a white rounded-10 back button (ArrowLeft) and the bold title "Notifications".
2. Toolbar row: on the left, segmented tabs on a #E1E4EF track (12px radius, 3px padding) with "All" and "Unread (3)". The active segment is white with semibold ink text and a tiny shadow. On the right, the accent semibold text button "Mark all read"; it turns muted and disabled when nothing is unread.

3. Section "From your teacher", with the day label "Today" right-aligned in muted text. Teacher cards contain:
   - a header row with an accent icon (FileText for a PDF, Headphones for audio) and a bold 14.5–15.5px title
   - the teacher name "Dr. Sadaf Gul" (12–13px semibold) with a tiny badge "Your allocated teacher" (#E6E7FA background, accent 10px semibold, 5px radius)
   - a muted course line "CS301 ANN & DL · Sem 5 · Section A"
   - a footer row: on the left a bold accent action link with an ArrowRight that slides on hover; on the right the meta "• 9:20 AM · New" (a 5px accent dot when unread) or "Yesterday · Read".
   Sample cards: "New material: CNN architecture", action "View PDF", 9:20 AM, New. "New audio: CNN lecture notes", action "Listen to notes", 8:45 AM, New.

4. Section "Updates" (only when present): system notifications using the same card. Icons: FileCheck when processed, ShieldCheck for a review request or result, CircleAlert for a failure. These cards show a muted message paragraph instead of the teacher row.

5. Section "A little revision, for you", with the muted subtitle "Personal suggestions, not teacher announcements." Compact suggestion cards: a 26–30px cyan rounded-7 icon tile (Sparkles = revise, RefreshCw = refresh, Layers = flashcards), a 14–15px semibold title, and a row with the accent action link plus the meta. Samples: "Bayes Theorem" with "Revise →" (9:00 AM · New); "Refresh gradient descent" with "Revise →" (Yesterday · Read); "Try a short flashcard session" with "Start flashcards →" (Yesterday · Read).

Behaviour: clicking an action marks that item read straight away (the dot disappears and the meta switches to "Read"), then navigates. "Mark all read" clears every badge; the Unread count goes to 0. The Unread tab filters to unread items.

States: loading shows 4 pulsing skeleton blocks (120, 120, 64, 64px tall). An error shows a centred card "Couldn’t load notifications" with the message and a primary "Try again" button (RefreshCw). Empty states are centred muted text: "No notifications yet." on All, and "You’re all caught up." on Unread.
```

### Bookmarks
**Route:** `/bookmarks` · **Role:** Student · **Source:** `components/screens/BookmarksScreen.jsx`, `components/materials/MaterialItemCard.jsx`

```text
Design a Bookmarks screen for CurioCortex, an AI university learning companion. It lists every learning material the student has saved for later, across all courses. The student reaches it from the side drawer ("Bookmarks"). It sits in the app shell (desktop: 248px left sidebar; mobile: 64px bottom tab bar).

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E6E8F2. Type tiles: indigo #E4E6F8/#3A3DAE (PDF), cyan #DDF0F4/#1593A6 (audio, images), amber #F3E7D9/#B7791F (handwritten), teal #DCEDED/#4E8E8C (text note).

Container: max 760px, centred, single column on all sizes.

1. Page header: a 36–40px white rounded-10 back button with ArrowLeft and a faint shadow. The title "Bookmarks" (20px, 24px desktop, bold) and the muted 11.5–13px subtitle "Materials you saved for later".
2. List of material cards stacked with 8px gaps. Each card is white with 14px radius, a 1px #E6E8F2 border and a faint shadow that grows on hover, and fades in. Inside:
   - a 42×48px (46×52 desktop) rounded-10 type tile
   - a bold 14–15px truncated title that links to the viewer
   - the uploader line in accent 11–12px ("Dr. Ayesha Khan · Teacher", "Laiba Javaid · Student" or "Me")
   - a muted meta line such as "PDF · 32 pages · 05 Oct", "Audio · 10:42 · 04 Oct" or "Images · 6 files · 03 Oct"
   - on the right, a vertical pair of small 11–12px actions: "View" (Eye icon, muted, opens /materials/{id}) and "Saved" (filled accent Bookmark icon, slightly scaled up).
   Sample items: "ANN&DL-Wk-5-Lec-9-10-CNN" (PDF, Dr. Ayesha Khan · Teacher); "CNN explained" (Audio, Laiba Javaid · Student); "CNN architecture diagrams" (Images); "NLP reading 12" (PDF, Dr. Omar Ali · Teacher).

Behaviour: tapping "Saved" removes the bookmark optimistically and the card disappears from the list at once. If the request fails, the card comes back.

States:
- Loading: 3 pulsing #E1E4F0 skeleton cards, 72px tall with 14px radius.
- Error: a centred white card (max 420px) "Couldn’t load bookmarks", the error message in muted text, and a primary "Try again" button with a RefreshCw icon.
- Empty: centred muted 14px text 40px below the header, "No bookmarks yet. Tap **Bookmark** on any material to save it here."

Keep it quiet and list-focused, with no filters or tabs.
```

---

## Part 2 – Student learning screens

Every prompt below is self-contained: it repeats the parts of the design system that screen needs.

---

### AI Tutor
**Route:** `/tutor` · **Role:** Student · **Source:** `components/screens/TutorScreen.jsx`

```text
Design the "AI Tutor" chat screen for CurioCortex, a university learning companion where students ask questions about their own lecture materials. Answers are scoped to a course and come with page-level citations. Questions can be in English, Roman Urdu or Urdu, and can include a photo or a voice note.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E2E5F0/#E6E8F2. White cards with 16–18px radius, a 1px border and a very soft navy shadow. lucide-react icons. Subtle fadeUp entrance for each message. Mobile has a fixed white 64px bottom tab bar (Home, Materials, Tutor [active, primary colour + dot], Practice, Progress). Desktop (lg) has a fixed 248px left sidebar with the logo and the same sections.

Layout: one centred column, max-width 860px, 20px side padding (32px on md), filling the viewport height.

1. Header row: "AI Tutor" (22px mobile, 26px desktop, bold, ink), with the current course title below it in small muted text ("Artificial Neural Networks and Deep Learning"). On the right, two 40px icon buttons with primary-coloured icons: Plus ("New chat", only visible once the conversation has messages) and History ("Conversation history").
2. Scope picker: a wrapping row of 34px pill dropdowns (white, #E2E5F0 border, accent icon, chevron that rotates when open). Pills: Course (BookOpen icon, shows the abbreviation, e.g. "ANN&DL"); Lecture (Presentation icon, "All lectures" or "Wk 6 · Neural Networks"); Topic (Layers icon, only shown once a lecture with topics is picked, "All topics" or e.g. "Backpropagation"); and "Student uploads: off" (Users icon, only shown if the course has student uploads). A filled pill uses semibold text; a placeholder uses muted text. Each pill opens a 300px white menu with 12px radius. Options have a muted hint line ("All lectures – Search the whole course", "Week 6", "All topics – Everything in this lecture") and a check mark on the selected one. The uploads menu starts with a muted note: "The tutor searches your teachers’ materials. Tick student uploads to search them too — your private uploads are only ever used for you." Below it is a checkbox list (title plus a hint like "Week 5 · Your upload · Private" with a lock icon, or "Week 4 · Ali Khan"), and a footer link "Clear — teachers’ materials only". When one or more uploads are ticked, the pill reads the upload title or "2 student uploads".
3. Conversation area:
   – User messages are right-aligned primary-coloured bubbles with white 14–15px text, 16px radius and a smaller bottom-right corner, max width 85% (70% on desktop). Image attachments show as 122–150px thumbnails, audio as a native player, and files as a white chip.
   – Assistant replies are a white article card (18px radius). Inside: a heading (18.5–21px), then a paragraph (15.5–16.5px, ink at 90%). An optional formula box (#E4E6F8 background, monospace bold accent text such as "w ← w − η∇L(w)", muted legend). An optional amber notice ("This information isn’t present in your uploaded notes…", background #FFF6E5, text #8A5A00, Info icon). Then cyan citation pills (background #D9F1F4, text #1593A6, BookOpenText icon, monospace label such as "ANN&DL-Wk-6-Neural Networks · pp. 11–12") that link to the material at that page. A cited diagram gets its own card below: the image takes 44% of the width, with a cyan uppercase tag, a caption and a monospace source link.
   – Typing indicator: a white bubble with three bouncing accent dots.
4. Composer, sticky above the tab bar (at the bottom on desktop) on a fade-to-canvas gradient: a white 18px-radius box. Left side: 32px round icon buttons Plus (attach an image or audio), Camera (photo) and Mic (record). Then the textarea "Ask about your material — English or Roman Urdu". On the right, a 36–40px primary send button (10px radius) with an ArrowUp icon, disabled until there is text or an attachment. An attached file shows as a removable chip above the input. One attachment at a time.

States: skeleton pills while courses load ("Couldn’t load your courses. Retry" in red on failure); skeleton bubbles while a conversation loads; an error card ("Couldn’t load the conversation" + "Try again"); a red send error ("Couldn’t reach the tutor. Please try again."). Empty state: centred 48px white Sparkles tile, "What would you like to learn?", and "Answers will focus on **ANN&DL**. Pick a lecture or topic above to narrow it down. Only your teachers’ materials are searched unless you add student uploads." Recording: the mic turns into a red pulsing square stop button and the input shows "Recording… 0:07" in red. Enter sends; Shift+Enter adds a new line.
```

### Practice hub
**Route:** `/practice` · **Role:** Student · **Source:** `components/screens/PracticeScreen.jsx`

```text
Design the "Practice Tools" hub screen for CurioCortex, a university learning companion. Students come here to generate study aids from their lecture notes and to reopen anything they generated before.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. White cards with 16px radius, a 1px #E6E8F2 border and a very soft shadow. Indigo icon tiles: background #E4E6F8, icon #3A3DAE, 10px radius. lucide-react icons. Mobile: fixed white 64px bottom tab bar (Home, Materials, Tutor, Practice [active, primary + dot], Progress). Desktop (lg+): fixed 248px left sidebar with the logo and the same sections.

Layout: centred column, max-width 1000px, 20px padding on mobile and 32px on md and up, top padding 20px (36px on desktop).

1. Page header: a 36px (40px desktop) white back button with 10px radius and an ArrowLeft icon, then the title "Practice Tools" (20/24px bold ink).
2. Section "Generate" (17–19px bold ink), with the muted subtitle "Create summaries, quizzes and exam prep from your notes." Below it, a stack of tappable tool cards: one column on mobile, two columns with a 16px gap on desktop. Each card: a 40px (46px desktop) indigo icon tile, a bold accent title (14.5–15.5px), a muted one-line description, and a primary ChevronRight on the far right. The four cards:
   • FileText – "Generate Summary" – "Turn notes into clear key takeaways."
   • ListChecks – "Generate Quiz" – "Test understanding with practice questions."
   • Layers – "Generate Flashcards" – "Remember key concepts with quick revision cards."
   • GraduationCap – "Exam Preparation" – "Mid-term or final prep from topics all your teachers covered."
   Hover: the card lifts 2px, the shadow grows and the chevron nudges right. Cards fade up in sequence with a 60ms stagger.
3. Section "History" with the muted subtitle "Summaries and quiz attempts are saved automatically." It uses the same card style and grid (two columns on desktop). Each card has an icon tile for its type, a bold ink title (15–16px, truncated) and a muted type label below. Quiz attempts add a small pill score badge (#E4E6F8 background, accent text, semibold 11px). Sample items:
   • FileText – "CNN / Neural Network" – "Saved summary"
   • ListChecks – "Neural Network Basics" – "Quiz attempt" + badge "8/10"
   Other possible kinds: "Flashcard set" (Layers) and "Exam summary" (GraduationCap). Tapping an item opens its summary, quiz result, flashcard deck or exam summary.

States: while history loads, show two 72px rounded skeleton blocks (#E1E4F0, pulsing). On error, muted text "Couldn’t load your history." with an accent "Try again" link. If empty: "Nothing yet — generate a summary or quiz to get started."

Keep it airy, calm and card-based, with plenty of white space and a strong tap target on every card.
```

### Generate Summary
**Route:** `/practice/summary` · **Role:** Student · **Source:** `components/screens/GenerateSummaryScreen.jsx`

```text
Design the "Generate summary" form screen for CurioCortex, an AI learning companion for university students. The student picks one of their lecture materials and a summary style, then generates an AI summary.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent/hover #3A3DAE, muted #8A8FA6, input border #E2E5F0. White cards with 16px radius. lucide-react icons. Primary button: full width, 48px (52px desktop), 14px radius, #2F3192 background, white 15px semibold text; on hover it turns #3A3DAE with a soft glow; it scales to 0.98 when pressed. Mobile: fixed 64px white bottom tab bar (Home, Materials, Tutor, Practice active, Progress). Desktop: fixed 248px left sidebar.

Layout: a narrow centred form column (max-width 720px) that fills the viewport height, with the action button pinned to the bottom.

1. Page header: white 36–40px back button (10px radius, ArrowLeft), the title "Generate summary" (20/24px bold), and below it the course of the selected material in small muted text, e.g. "Artificial Neural Network & Deep Learning". Back goes to Practice.
2. Field "Learning material": a small ink label above a 44px (50px desktop) white select, 12px radius, #E2E5F0 border, a FileText icon on the left and a muted ChevronDown on the right. On focus, the border turns accent with a 3px accent/15% ring. Options come from the student's materials, e.g. "ANN&DL-Wk-6-Neural Networks", "Lecture 08 — Neural Networks", "ANN&DL-Wk-5-Lec-9-10-CNN", "Lecture 08 - Neural Network", "Regularization & overfitting", "Word embeddings". Placeholder: "Choose a material" ("Loading…" while the catalog loads). It preselects the material from the ?material= URL parameter, or the first material.
3. "Summary style" (12.5–13.5px semibold label) with two radio cards: stacked on mobile, side by side on desktop. Each card is a 14px-radius button with 20–24px vertical padding. On the left is a 34–38px icon tile (canvas background, muted icon; white background, primary icon when selected). Then a bold 15–16px label with a muted 11–12px description. On the right is an 18px radio dot (when selected: a primary-filled circle with a white centre). A selected card has a #E1E3FA background and a primary border; an unselected one is white with a #E2E5F0 border and a soft shadow on hover.
   • Zap – "Short" – "A focused 2–3 minute overview"
   • ListTree – "Detailed" – "Full explanation with examples" (selected by default)
4. Sticky footer above the tab bar, on a gradient that fades into the canvas: a primary button with a Sparkles icon labelled "Generate Summary". While generating it shows a spinning LoaderCircle with "Generating summary…" and every input is disabled. The button is disabled until a material is chosen. On success, the app navigates to the summary page.

States: if the catalog fails, replace the form with a centred white error card: "Couldn’t load your materials", the error message, and a primary "Try again" button with a RefreshCw icon. A generation error appears as red 13px text under the form ("Couldn’t generate the summary. Please try again.").
```

### Summary result
**Route:** `/practice/summary/[id]` · **Role:** Student · **Source:** `components/screens/SummaryScreen.jsx`

```text
Design the AI summary result screen for CurioCortex, a university learning companion. It shows a structured revision summary generated from a lecture. Students read it and tick off important points as they revise.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. White cards with 16px radius, a 1px #E6E8F2 border and a soft shadow. Indigo chip: #E4E6F8 background, #3A3DAE text. Green surface #DDF3EC. Amber surface #FCEFD8 with #B7791F text. lucide-react icons. Cards fade up with a 60ms stagger. Mobile: 64px white bottom tab bar; desktop: 248px left sidebar.

Layout: max-width 960px. One column on mobile; on desktop, the cards pair up in a two-column grid.

1. Page header: back button (white, 10px radius, ArrowLeft) and the title "Detailed Summary" (or "Short Summary" for the short style). Back goes to Practice.
2. Material card: white, with the bold 15–17px title "Lecture 08 — Neural Networks".
3. Two cards (side by side on desktop):
   • "Overview" card: 17–19px heading, then "Neural networks learn complex patterns by passing signals forward, measuring error, and adjusting weights backward using gradients."
   • "Key concepts" card: the heading, with an accent bold toggle on the right reading "5 concepts" (it changes to "Show fewer" when expanded). A numbered list where each number sits in an 18px indigo square with 5px radius. It shows the first three items until expanded: "Forward pass — computes predictions layer by layer", "Loss function — measures prediction error", "Backpropagation — calculates gradients with the chain rule", "Gradient descent — updates weights against the gradient", "Activation functions — add non-linearity between layers".
4. A two-column row (on mobile too):
   • Formula card: an indigo uppercase pill "FORMULA", the monospace accent expression "w ← w − η∇L(w)", and the muted note "Smaller η = slower, stable learning".
   • Exam tip tile: amber #FCEFD8 background, 16px radius, an uppercase amber label "EXAM TIP", and the text "Be ready to derive one update step and explain vanishing gradients."
   If only one of the two exists, it spans both columns.
5. Two cards (side by side on desktop):
   • "Important points": a mint #DDF3EC section with checkbox rows. Each row has a 20px rounded-5 checkbox (checked = primary fill with a white check; unchecked = white with a #9FD3C1 border) and 14.5–15.5px text: "Activation functions enable non-linearity", "Normalization can stabilize training". All points start ticked, and tapping a row toggles it.
   • "Examples" card: a bold heading, then numbered accent sub-titles with small ink lines: "1. Forward pass & activation" – "z = 0.6×0.5 + 0.4×(−0.25) + 0.1 = 0.30." / "ReLU(z) = max(0, z) = 0.30."; "2. Learning from error" – "w′ = w − η∇L = 0.5 − 0.1×0.4 = 0.46." / "Backpropagation provides gradients for learning."
   A short summary may leave out sections; only render the sections that are present.

States: while loading, show four pulsing #E1E4F0 skeleton blocks with 16px radius (44, 96, 140 and 90px tall). Error: a centred white card "Couldn’t load this summary", the message, and a primary "Try again" button with a RefreshCw icon.
```

### Create Quiz
**Route:** `/practice/quiz` · **Role:** Student · **Source:** `components/screens/CreateQuizScreen.jsx`

```text
Design the "Create a quiz" configuration screen for CurioCortex, an AI learning companion for university students. The student picks a subject and a lecture material, sets the quiz length, difficulty and question type, and starts an adaptive AI quiz.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, input border #E2E5F0. Cyan surface #D9F1F4 with text #1593A6. lucide-react icons. Primary button: full width, 48–52px, 14px radius, #2F3192 background, white 15px semibold text, hover #3A3DAE with a glow, press scale 0.98. Mobile: 64px white bottom tab bar (Practice active). Desktop: 248px left sidebar.

Layout: centred form column, max-width 720px, filling the viewport height, with a sticky bottom action.

1. Page header: a white 36–40px back button (ArrowLeft, 10px radius) and the title "Create a quiz" (20/24px bold).
2. "Subject" select: label above a 44–50px white select with 12px radius and a BookOpen icon on the left. Options: "Artificial Neural Network & Deep Learning", "Machine Learning", "Natural Language Processing". Placeholder: "Choose a subject" ("Loading…" while loading). Changing the subject resets the material to that subject's first material.
3. "Material or topic" select with a FileText icon, filtered by subject, e.g. "Lecture 08 - Neural Network" and "Regularization & overfitting". Placeholder: "Choose a material". Disabled until a subject is chosen.
4. "Number of questions" (12.5–13.5px semibold label): a row of four 36px (42px desktop) circular chips: 5, 10, 15, 20. The active chip has a primary fill, white semibold text and a soft primary glow; inactive chips are white with a #E2E5F0 border and an accent border on hover. Default is 10.
5. "Difficulty": two compact radio cards with the radio dot on the LEFT (14px radius; selected = #E1E3FA background with a primary border):
   • "Easy" – "Definitions and core recall" (default)
   • "Challenging" – "Application and multi-step reasoning"
6. "Question types": a plain radio list (no cards). Each option is an 18px radio (selected = primary fill with a white dot; unselected = #D5D8EE fill with a #B9BDDB border) followed by 14.5–15px text: "Multiple choice" (default), "True or false".
7. Info strip: a cyan #D9F1F4 bar with 12px radius. On the left: "10 questions · about 8 minutes" (48 seconds per question, updates live). On the right: a Gauge icon with "ADAPTIVE" in bold uppercase #1593A6.
8. Sticky footer: a primary "Start quiz" button with a Play icon. While starting it shows a spinning LoaderCircle with "Preparing quiz…" and the controls are disabled. The button is disabled with no material. On success it opens the quiz player.

States: if loading fails, show a centred error card ("Couldn’t load your courses", the message, and a "Try again" button with a RefreshCw icon). A start error appears as red text ("Couldn’t create the quiz. Please try again."). When opened from a "Revise" link, the quiz is focused on that topic (same UI).
```

### Quiz play
**Route:** `/practice/quiz/[id]` · **Role:** Student · **Source:** `components/screens/QuizScreen.jsx`

```text
Design the in-progress quiz screen for CurioCortex, a university learning companion. The adaptive AI quiz shows one multiple-choice question at a time with a countdown timer, and difficulty adjusts as the student answers.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E2E5F0. Selected tint #E1E3FA. lucide-react icons. Primary button: full width, 48–52px, 14px radius, #2F3192 background, white 15px semibold text, hover #3A3DAE with a glow, press scale 0.98. Progress track: 7px tall, #DCDFEC, with a primary fill. Mobile: 64px white bottom tab bar; desktop: 248px left sidebar.

Layout: centred column, max-width 760px, filling the viewport height, with a sticky bottom button.

1. Page header: back button (white, 10px radius, ArrowLeft) and the quiz title, e.g. "Neural Network Quiz" (20/24px bold). Subtitle in small muted text: "Adaptive difficulty · Medium". The label switches between Easy, Medium and Hard after each answer.
2. Meta row (11.5–12.5px uppercase, tracking-wide): on the left, "QUESTION 3 OF 10" in primary; on the right, a monospace countdown "06:12" in ink. In the last 60 seconds it turns red and semibold.
3. A thin progress bar (7px, rounded) that fills to (question number / total) and animates its width over 500ms.
4. Question block (fades up on each new question):
   • Topic chip: 6px radius, #E1E3FA background, primary bold 10.5–11.5px uppercase, e.g. "BACKPROPAGATION".
   • Question text: 23px/30px on mobile, 28px/36px on desktop, regular weight, ink: "What is the main purpose of backpropagation in a neural network?"
   • Four answer options as full-width rows (14px radius, 12–14px padding). Each row has a 26px letter tile (A–D; canvas background with muted text, or primary with white text when chosen), the option text (14.5–15.5px), and a primary Check icon on the right when selected. A selected row gets a #E1E3FA background and a 2px primary border; unselected rows are white with a #E2E5F0 border and a soft shadow on hover. Options: "It removes the need for activation functions" / "It computes how each weight contributes to the loss" / "It randomly initializes the model weights" / "It always guarantees the global minimum".
   • Helper text below in muted 11.5–12.5px: "You can change your answer before continuing."
   No right/wrong feedback is shown during the quiz; answers are reviewed afterwards.
5. Sticky footer (above the tab bar on mobile, on a canvas gradient): a primary button with an ArrowRight icon reading "Next question", or "Finish quiz" on the last question. It is disabled until an option is chosen and shows a spinning LoaderCircle while submitting.

Behaviour: keyboard A–D or 1–4 selects an option and Enter continues. When the timer reaches 00:00, the quiz finishes automatically. Finishing replaces the page with the Results screen.

States: loading shows skeletons (a thin bar, an 80px block and four 52px option blocks in pulsing #E1E4F0). Error shows the header "Quiz" and a centred white card "Couldn’t load this quiz" with the message (no retry button).
```

### Quiz Results
**Route:** `/practice/quiz/[id]/results` · **Role:** Student · **Source:** `components/screens/QuizResultsScreen.jsx`

```text
Design the "Quiz complete" results screen for CurioCortex, an AI learning companion for university students. It celebrates the score, breaks performance down by topic and suggests what to revise next.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. Hero navy #24287A. White cards with 16px radius, a #E6E8F2 border and a soft shadow. Green tile #DDF3EC with #13866A text; amber tile #FCEFD8 with #B7791F text; indigo tile #E4E6F8 with #3A3DAE. lucide-react icons. Cards fade up with a 60ms stagger. Mobile: 64px bottom tab bar; desktop: 248px sidebar.

Layout: max-width 960px. One column on mobile; two columns on desktop (left = score and stats, right = chart and actions).

1. Page header: back button (white, 10px radius, ArrowLeft), the title "Quiz complete", and the muted subtitle "Neural Networks · 10 questions".
LEFT COLUMN
2. Score hero: a navy #24287A card with 18px radius and a deep navy shadow. On the left is a 104px progress ring (9px stroke; cyan #1593A6 arc over a translucent white track) with "8/10" in bold white 22px and "SCORE" in tiny uppercase #CAD0EE. On the right is a pill badge (#D2F5F2 background, #0B8C83 text, Trophy icon, bold uppercase 10.5px) reading "GREAT PROGRESS", and below it "You scored 80%" in bold white 20–24px. The badge text depends on the score: ≥90 "Excellent work", ≥70 "Great progress", ≥50 "Keep going", otherwise "Let’s revise".
3. Two stat cards: "80%" with the label "Accuracy", and "07:36" with the label "Time" (bold 19–22px value, muted 11px label).
4. Two coloured tiles: a green tile labelled "STRONG" with "Forward pass · Activation functions" (empty: "Keep practising to build strengths"), and an amber tile labelled "NEEDS REVISION" with "Chain rule · Vanishing gradients" (empty: "Nothing flagged — nice!").
RIGHT COLUMN
5. "Topic performance" card (17–19px heading) with a mini vertical bar chart, 80px tall, with thin rounded bars. Bars are #CDD0EE; the best topic is highlighted in primary. Labels under the bars: Chain 70%, Loss 85%, Vanish 55%, Grad 80%, Act. 90% (Act. highlighted). Hovering a bar shows a small dark tooltip, e.g. "Activation functions: 90%".
6. Recommendation link row: an indigo #E4E6F8 strip with 12px radius, a Target icon, the text "Revise chain rule, then try 5 focused questions." and an ArrowRight that nudges right on hover. It links to a new quiz focused on that topic.
7. Two side-by-side 48–52px buttons with 12px radius: a primary "Review answers" (ListChecks icon) that goes to the review page, and a white bordered "Try again" (RotateCcw icon) that goes to Create Quiz.

States: loading shows four pulsing skeleton blocks (130, 52, 70 and 140px). Error: a centred white card "Couldn’t load your result", the message, and a primary "Try again" button with a RefreshCw icon. If no topic is weak, the recommendation row is hidden.
```

### Quiz Review
**Route:** `/practice/quiz/[id]/review` · **Role:** Student · **Source:** `components/screens/QuizReviewScreen.jsx`

```text
Design the "Review answers" screen for CurioCortex, a university learning companion. After an adaptive quiz, the student scrolls through every question and sees what they chose and what the correct answer was.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. White cards with 16px radius, a 1px #E6E8F2 border and a soft shadow. Success: green #13866A on #DDF3EC, option tint #EEF9F5 with border #9FD3C1. Error: red #D63A4A on #FCE4E6, option tint #FDF1F2 with border #F2B8BE. lucide-react icons. Mobile: 64px white bottom tab bar; desktop: 248px left sidebar.

Layout: a single centred column, max-width 760px, with an ordered list of question cards and 12px gaps. On desktop the column stays narrow for readability.

1. Page header: a white 36–40px back button (ArrowLeft, 10px radius), the title "Review answers" (20/24px bold) and the quiz title as a muted subtitle ("Neural Network Quiz"). Back returns to the Results screen.
2. One card per question (16px padding):
   • Top row: on the left, a bold 11px uppercase primary label "QUESTION 1 · BACKPROPAGATION"; on the right, a status pill (11px bold, fully rounded): "Correct" (green on #DDF3EC), "Incorrect" (red on #FCE4E6) or "Not answered" (muted on canvas).
   • Question text: 15.5–16.5px ink, e.g. "What is the main purpose of backpropagation in a neural network?"
   • Options as a vertical list of 10px-radius rows (8–12px padding, 13.5px text). Each row has a 22px letter tile (A, B, C, D; canvas background, muted bold 10px), the option text, and a trailing icon. The correct option always has a green tint (#EEF9F5, #9FD3C1 border) and a green Check. If the student chose a wrong option, that row has a red tint (#FDF1F2, #F2B8BE border) and a red X. Other rows are plain with a #E6E8F2 border.
   Sample cards:
   – Q1 Backpropagation – Correct – B "It computes how each weight contributes to the loss" in green.
   – Q2 Chain rule – Incorrect – they picked B "The product rule" (red X); the correct answer is A "The chain rule" (green check).
   – Q3 Vanishing gradients – "Which activation is most associated with vanishing gradients in deep networks?" – ReLU / Leaky ReLU / Sigmoid ✓ / Linear.
   – Q4 Gradient descent – Not answered – "In w ← w − η∇L(w), what does η control?" with the correct answer "The step size of each update" in green.

States: loading shows three 180px pulsing #E1E4F0 skeleton cards. Error: a centred white card "Couldn’t load the review", the message, and a primary "Try again" button with a RefreshCw icon.

Keep it clean and scannable. Colour should never be the only signal: always pair it with the Check/X icon and the text pill.
```

### Generate Flashcards
**Route:** `/practice/flashcards` · **Role:** Student · **Source:** `components/screens/GenerateFlashcardsScreen.jsx`

```text
Design the "Generate flashcards" form screen for CurioCortex, an AI learning companion for university students. The student picks a lecture material, chooses which kinds of cards to include and sets how many cards to make.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E2E5F0/#E6E8F2. White cards with 16px radius. Range slider: an 8px track filled #2F3192 over #DCDFEC, with a white 14px thumb and a primary border. Primary button: full width, 48–52px, 14px radius, #2F3192 background, white 15px semibold text, hover #3A3DAE with a glow, press scale 0.98. lucide-react icons. Mobile: 64px white bottom tab bar (Practice active); desktop: 248px left sidebar.

Layout: centred form column (max-width 720px), filling the viewport height, with a sticky bottom action.

1. Page header: white 36–40px back button (ArrowLeft, 10px radius) and the title "Generate flashcards". Back goes to Practice.
2. "Learning material" select: a 44–50px white select with 12px radius, a FileText icon on the left and a chevron on the right. Default is "Lecture 08 — Neural Networks"; other options include "ANN&DL-Wk-6-Neural Networks", "ANN&DL-Wk-5-Lec-9-10-CNN", "Regularization & overfitting" and "Word embeddings". Placeholder: "Choose a material" ("Loading…" while loading).
3. "Include categories" (semibold 12.5–13.5px label): a white card with a soft shadow holding five checkbox rows with 12px gaps. The first four are ticked by default:
   ☑ "Core concepts and definitions"
   ☑ "Formulas and notation"
   ☑ "Important examples"
   ☑ "Exam-focused facts"
   ☐ "Diagrams and processes"
   Checked boxes are filled primary with a white check. If every box is unticked, show red 12px helper text under the card: "Choose at least one category."
4. "Number of cards": the label on the left and a pill on the right (#E1E3FA background, accent bold uppercase 10.5px) reading "15 CARDS". Below is the range slider from 5 to 30, step 1, default 15, with the filled portion matching the value. Under the slider, tiny muted monospace end labels: "5" on the left and "30" on the right.
5. Sticky footer on a canvas gradient: a primary button with a Layers icon whose label follows the slider: "Generate 15 flashcards". While generating it shows a spinning LoaderCircle with "Generating flashcards…" and all inputs are disabled. The button is disabled with no material or no category. On success, the app opens the Study Flashcards deck.

States: if the material catalog fails to load, show a centred white error card ("Couldn’t load your materials", the message, and a primary "Try again" button with a RefreshCw icon) in place of the form. A generation error shows as red text: "Couldn’t generate flashcards. Please try again."
```

### Study Flashcards
**Route:** `/practice/flashcards/[deckId]` · **Role:** Student · **Source:** `components/screens/StudyFlashcardsScreen.jsx`

```text
Design the "Study flashcards" screen for CurioCortex, a university learning companion. The student works through an AI-generated deck one card at a time: they read the front, tap to reveal the answer, move between cards, and can send a card to the back of the deck to review it again.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E2E5F0. Indigo chip #E1E3FA; green chip #DDF3EC with #13866A; rose/danger surface #FCE7E8 with #D63A4A. lucide-react icons. Motion: the card scales in. Mobile: 64px white bottom tab bar; desktop: 248px left sidebar.

Layout: centred column, max-width 720px.

1. Page header: back button (white, 10px radius, ArrowLeft), the title "Study flashcards" and the muted subtitle "Lecture 08 — Neural Networks". Back goes to Practice.
2. Progress: "CARD 4 OF 15" in uppercase primary 11.5–12.5px, then a 7px rounded progress bar (#DCDFEC track, primary fill) at 4/15 width.
3. The flashcard: one large full-width button card, at least 380px tall (420px on desktop), white, 22px radius, 2px primary border, with a deep soft navy shadow that deepens on hover. Content is centred and laid out as a column:
   • Top: a pill (#E1E3FA, primary bold 10.5px uppercase) with a RefreshCw icon: "FRONT · TAP TO FLIP".
   • The question in 22–26px regular ink: "What is backpropagation?"
   • A thin #E2E5F0 divider pinned to the middle of the card.
   • The answer area, hidden until revealed (fades and slides up 8px over 300ms): a green pill with an Eye icon "BACK · REVEALED", the answer in monospace bold primary 22–26px ("Gradient computation via the chain rule"), a muted explanation (12–13.5px, max 420px): "It finds how much each weight contributed to the loss.", and a canvas-coloured source chip with a Quote icon: "Lecture 08 · p. 11".
   Tap or Space toggles the answer.
4. Navigation: a two-button grid (max 360px wide, left-aligned) of 46px white bordered buttons with 12px radius and primary semibold text: "Previous" (ArrowLeft) and "Next" (ArrowRight). Previous is disabled on the first card; Next is disabled on the last card (greyed #F3F4F9 background with muted text). The keyboard ← and → keys also navigate.
5. Spaced below: a full-width 46px "Review again" button with a RotateCcw icon, a rose #FCE7E8 background and red #D63A4A semibold text (hover #F9DADC). Its tooltip reads "Show this card again at the end of the deck". It appends the card to the queue and advances, so the total grows (e.g. "CARD 5 OF 16").

Other sample cards: "Define ReLU." → "ReLU(z) = max(0, z)" (p. 8); "What happens if η is too large?" → "Training diverges or oscillates" (p. 16).

States: loading shows one 380px pulsing #E1E4F0 block with 22px radius. Errors use a centred white card: "Couldn’t load this deck" with the message and a "Try again" button, or "This deck is empty" with "Generate a new deck with more categories selected." (no button).
```

### Exam Prep
**Route:** `/exam-prep` · **Role:** Student · **Source:** `components/screens/ExamPrepScreen.jsx`

```text
Design the "Exam Preparation" screen for CurioCortex, a university learning companion. For a chosen course and exam (Mid-term or Final), the student sees which weeks and topics are in the exam, ticks the week materials to revise from, and generates an exam summary, an exam quiz or flashcards from everything ticked. The exam weeks are set by the course's teachers.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E6E8F2. White cards with 14–16px radius. Segmented tabs: a #E1E4EF track with 12px radius and 3px padding; 30–34px segments; the active segment is white, semibold ink, with a tiny shadow; inactive segments are muted. Material icon tiles: PDF/slides indigo #E4E6F8/#3A3DAE, audio cyan #DDF0F4/#1593A6, images/handwritten amber #F3E7D9/#B7791F, text teal #DCEDED/#4E8E8C. lucide-react icons. Mobile: 64px white bottom tab bar; desktop: 248px left sidebar.

Layout: max-width 900px. Single column; the material lists switch to two columns on desktop.

1. Page header: back button (white, 10px radius, ArrowLeft) and the title "Exam Preparation". Back goes to Home.
2. Control row (wraps): segmented course tabs using abbreviations ("NLP | ANN&DL | OS | AP | HCI&CG"; if there is only one course, show its bold title instead), then a second segmented control "Mid-term | Final".
3. Coverage line: bold "Weeks 1–8", followed by muted " · 14 topics in this exam".
4. Section "Choose week materials" (15px bold), with the muted note "The summary, quiz and flashcards are made from every material you tick." Above the list, in 12.5px: "5 of 6 selected", then accent links "All lectures" and "Clear". Then one bordered white box per week (14px radius):
   • Week header bar (#F4F5FB): an 18px checkbox (empty, checked or a minus for partial), bold "Week 3", and a muted count on the right "2/2". Tapping it toggles the whole week.
   • Material rows: a checkbox, a 40px type icon tile, and the title (semibold when ticked) with a muted line underneath, e.g. "Lecture 5 — Backpropagation" / "Dr. Sana Malik"; "ANN&DL-Wk-3 slides" / "You"; a student upload "My handwritten notes wk3" / "Student upload · Yours, private" with a lock icon. Rows still processing are dimmed with " · Still processing" and cannot be ticked. Lectures are ticked by default; student uploads are off until picked.
5. Action buttons (wrap, 42px tall, 12px radius, 14px semibold): a primary "Exam summary" (FileText), and two indigo-tint buttons (#E4E6F8 background, accent text) "Exam quiz" (ListChecks) and "Flashcards" (Layers). While one is busy, its icon becomes a spinner, every button is disabled and a muted hint reads "This can take a minute or two." With nothing ticked: "Tick at least one material to generate from (0 selected)." With no materials: "Available once your teachers upload lecture material for these weeks." Errors show in red #D63A4A.
6. Bottom section: segmented tabs "My lectures | All teachers | Topics | Saved (3)" (Saved only appears when something has been saved).
   • My lectures / All teachers: link rows (white, 12px radius) with a type icon, a bold title, a muted "Week 4" line (All teachers adds " · Dr. Sana Malik") and a primary ChevronRight. Empty text: "No lectures for these weeks yet." / "No lectures taught by all teachers yet."
   • Topics: a coverage board, a white card with divided rows: "WK 3" (muted bold), the lecture title, a "2/3" count, a status icon (green CircleCheck = all topics in the exam, amber CircleAlert = some, grey CircleDashed = none) and an expand chevron. Expanded rows list the topics, each with a green check or grey dashed circle. A green "ADDED" or red "REMOVED" badge marks topics the teachers changed.
   • Saved: rows "Exam summary · 12 Dec", "Flashcards · 15 cards · 12 Dec", and quiz rows "ANN&DL Mid-term Quiz" with "8/10" or "Continue" in accent.

States: loading shows four skeleton bars. Error: a centred card "Couldn’t load exam preparation" with "Try again".
```

### Exam Summary
**Route:** `/exam-prep/summary/[id]` · **Role:** Student · **Source:** `components/screens/ExamSummaryScreen.jsx`

```text
Design the exam summary screen for CurioCortex, an AI learning companion for university students. It shows revision notes generated for a mid-term or final exam, covering the topics every teacher of the course has taught in the exam weeks, built from the materials the student ticked.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. White cards with 16px radius, a 1px #E6E8F2 border and a soft shadow. Indigo chip #E4E6F8/#3A3DAE. Green chip #DDF5EC/#11845B; green section #DDF3EC. Amber section #FCEFD8 with #B7791F headings. lucide-react icons. Cards fade up with a staggered 40ms delay. Mobile: 64px white bottom tab bar; desktop: 248px left sidebar.

Layout: max-width 960px. One column on mobile; two-column grids on desktop where noted.

1. Page header: a white 36–40px back button (ArrowLeft, 10px radius) and the title "Mid-term summary" (the exam label + " summary"; while loading, "Exam summary"). Subtitle: "Artificial Neural Networks and Deep Learning · weeks 1–8". Back returns to Exam Preparation for that course and exam.
2. Overview card: a regular-weight 17–19px "Overview" heading, then a 13.5–14.5px paragraph, e.g. "The mid-term covers how neural networks learn: from single neurons and activation functions to backpropagation and gradient descent." Below it, muted 12px "From: " followed by the material titles in ink, joined with " · " ("Lecture 5 — Backpropagation · ANN&DL-Wk-6-Neural Networks"). Then a wrapping row of green topic chips (fully rounded, #DDF5EC background, #11845B semibold 11.5px): "Perceptron", "Activation functions", "Backpropagation", "Gradient descent".
3. Topic cards grid (two columns on desktop). Each white card has an accent bold 15–16px topic name and a list of points, each with a small green CircleCheck. Example: "Backpropagation" – "Uses the chain rule to pass error backwards", "Gives the gradient of the loss for every weight"; "Gradient descent" – "Moves weights opposite to the gradient", "Learning rate η controls the step size".
4. "Key definitions" card: a numbered list where each number sits in an 18px indigo rounded-5 square, e.g. "Epoch — one full pass over the training data".
5. Formula cards (two columns on desktop): an indigo uppercase pill "FORMULA", a monospace accent expression "w ← w − η∇L(w)" and a muted note "Smaller η = slower, stable learning".
6. Bottom pair (side by side on desktop):
   • "EXAM TIPS" section: amber #FCEFD8 with a Lightbulb icon and a bold uppercase #B7791F heading, then bullet lines ("• Show one full weight-update step with numbers").
   • "LIKELY EXAM QUESTIONS" section: green #DDF3EC with a HelpCircle icon and a bold uppercase #11845B heading, then a decimal-numbered list ("Explain the vanishing gradient problem and one fix.").
   Each section only renders when it has content.

States: loading shows four pulsing skeleton blocks (90, 160, 120 and 120px). Error: a centred white card "Couldn’t load this summary", the message, and a primary "Try again" button with a RefreshCw icon.
```

### Progress
**Route:** `/progress` · **Role:** Student · **Source:** `components/screens/ProgressScreen.jsx`

```text
Design the "Your progress" analytics screen for CurioCortex, a university learning companion. It shows a student's weekly learning analytics: overall progress, quiz average, study time, streak, daily charts, per-subject performance and topics that need revision. A calendar lets the student switch weeks.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. Navy hero #24287A. White cards with 16px radius, a 1px #E6E8F2 border and a soft shadow. Tones: green #DDF3EC/#13866A, cyan #DDF0F4/#1593A6, amber #F3E7D9/#B7791F, rose #D04A5A, indigo #E4E6F8/#3A3DAE. lucide-react icons. Cards fade up with a staggered delay. Mobile: 64px white bottom tab bar (Progress active + dot); desktop: 248px left sidebar.

Layout: max-width 1100px.

1. Header (no back button): "Your progress" (24–28px, regular weight, ink) with the muted subtitle "6–12 September · Semester 5". On the right, a 38–42px white bordered square button with a primary CalendarDays icon that opens the week picker: a 296px white popover with 16px radius. It has a month header ("September 2026") with Prev/Next chevrons (Next is disabled for future months), weekday letters Mo–Su, and a 6-week grid. Hovering a row tints the whole week #E1E3FA, and the selected week is filled primary with white numbers. Today is bold and underlined, and future weeks are disabled. Footer: "Click a day to view its week" and a pill "This week".
2. Stats row. On mobile it is a three-column grid: the navy ring card spans two rows on the left, beside three stat tiles. On desktop it is four equal columns. The ring card is navy with an 88px cyan progress ring showing "67%" in bold white and "OVERALL" in tiny #8F99CF. The stat tiles have an uppercase muted label with a small icon top-right and a bold 22–26px value: "QUIZ AVG" 82% (green Trophy), "STUDY" 6h40 (cyan Clock), "STREAK" 5d (amber Flame).
3. Two chart cards side by side (on mobile too):
   • "Weekly study time" with a green "+18%" pill (red #FCE4E6/#D63A4A if negative). A 76px mini bar chart over M T W T F S S (40, 62, 48, 85, 66, 88, 55 minutes); bars are light cyan #BFE5EC and today's bar is solid #1593A6. Tooltip: "Thursday: 1h 25m".
   • "Quiz score trend" with an indigo "82%" pill. Bars in #CDD0EE (60, 75, 68, 90, 80, 95, 72%).
4. Two cards (side by side on desktop):
   • "Subject performance" with a "See all"/"Show less" accent link. Rows show the name, a 6px bar and a bold percentage, coloured by position: green, primary, amber, cyan, rose. Natural Language Processing 86%, Artificial Neural Network and Deep Learning 74%, Operating System 68% (plus Applied Physics 61% and HCI & Computer Graphics 57% when expanded).
   • "Topic & revision history" with a pill "12 SESSIONS" and the muted line "This week: 4 quizzes, 5 summaries, 3 flashcard decks". Rows: an amber Target tile, "Bayes theorem · Needs revision", "Quiz 62% · Reviewed yesterday" and a primary pill button "Revise"; a green CircleCheck tile, "Linear regression · Mastered", "Quiz 94% · 3 revisions" and a chevron. Empty: "No topics practised in quizzes this week."

States: the initial load shows four skeleton blocks in a two-column grid. While switching weeks, the content dims to 60% opacity. Error: a centred card "Couldn’t load your progress" with "Try again".
```

### Profile
**Route:** `/profile` · **Role:** Student · **Source:** `components/screens/ProfileScreen.jsx`

```text
Design the student "Profile" screen for CurioCortex, a university learning companion. It shows the student's identity (with a changeable profile photo), headline stats, enrolled courses, and links to their library and history.

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. Navy banner #24287A with light text #CAD0EE. White cards with 16px radius, a 1px #E6E8F2 border and a soft shadow. Icon tiles: indigo #E4E6F8/#3A3DAE, cyan #DDF0F4/#1593A6, green #DDF3EC/#13866A. lucide-react icons. Cards fade up with a staggered delay. Mobile: 64px white bottom tab bar; desktop: 248px left sidebar.

Layout: max-width 960px. Single column on mobile; the two lower cards sit side by side on desktop.

1. Header with no back button: the title "Profile" (20/24px bold) and, on the right, an accent Pencil icon button "Edit profile" (opens Settings).
2. Identity banner: navy #24287A, 18px radius, deep navy shadow, 16px padding (28px on desktop). On the left, a 66px (84px desktop) round avatar on a white background showing the photo or the initials "AR". A 26px primary circle with a Camera icon and a white 2px border overlaps its bottom-right corner ("Add profile photo" / "Change profile photo"). When a photo exists, a small #CAD0EE link "Remove photo" sits under the avatar. While uploading, a dark overlay with a white spinner covers the avatar. Upload errors appear in tiny pink #FFC9CF text. On the right: the name "Amna Rashid" (bold white 19–24px), then "2023-ARID-1259" and "BS Artificial Intelligence · Semester 5" in #CAD0EE 11–13px.
3. Stats row: three equal white tiles, each with a tiny uppercase muted label and a bold 18–24px value: "COURSES" 5, "STUDY TIME" 86h, "STREAK" 12d.
4. "Enrolled courses" section card (bold 15.5–17px title) with an accent "View all"/"Show less" action when there are more than three courses. List rows each have a 40px icon tile with a BookOpen icon, cycling indigo → cyan → green, with a matching coloured chevron. Each row shows a bold title and a muted course code:
   • "Natural Language Processing" – CAI-362
   • "Artificial Neural Networks" – CAI-361
   • "Operating Systems" – CS-421
   (expanded: "Applied Physics" – PHY-101, "HCI & Computer Graphics" – CS-433)
   Each row opens its course page. Empty: "You’re not enrolled in any courses yet."
5. "Your library & history" section card with two rows: Bookmark icon "Bookmarks" and History icon "Activity history", each with a chevron.

States: the skeleton is a 98px (132px desktop) banner block, three stat blocks and two card blocks, all pulsing #E1E4F0 with 16px radius. Error: a centred white card "Couldn’t load your profile", the message, and a primary "Try again" button with a RefreshCw icon.
```

### Settings
**Route:** `/settings` · **Role:** Student · **Source:** `components/screens/SettingsScreen.jsx`

```text
Design the "Settings" screen for CurioCortex, a university learning companion. Students manage account and appearance, notifications and a weekly learning goal, and can log out. Every change saves instantly (optimistically).

Design system: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. White cards with 16px radius, a 1px #E6E8F2 border and a soft shadow (0 8px 24px -14px navy at 18%). Icon tiles (40px, 10px radius): indigo #E4E6F8/#3A3DAE, green #DDF3EC/#13866A, danger #FCE4E6/#D63A4A. Switch: 46×26px, primary when on, #C9CDE3 when off, with a white 20px knob. lucide-react icons. Mobile: 64px white bottom tab bar; desktop: 248px left sidebar.

Layout: a narrow centred column, max-width 760px, with stacked cards and 14px gaps.

1. Page header: a white 36–40px back button with a ChevronLeft icon (instead of an arrow), the title "Settings" (20/24px bold) and the muted subtitle "Account, learning, and app preferences".
2. Section card "Account & appearance" (bold 15.5–17px title), with list rows that tint lightly on hover:
   • User icon (indigo tile): "Account details", with the muted subtitle "2023-arid-1259@biit.edu.pk" and a chevron. Opens the profile.
   • Moon icon (indigo tile): "Theme", with a trailing accent bold value "System" and a chevron. Tapping opens a small dropdown listbox with "System", "Light" and "Dark" (the selected one marked).
3. Section card "Notifications & Goals":
   • Bell icon: "Study notifications", with the subtitle "Lessons, deadlines, and streaks" and a trailing Switch (on by default). No chevron.
   • Target icon (green tile): "Weekly learning goal", with a trailing accent value "5 hours". Opens a dropdown with "2 hours", "3 hours", "5 hours", "7 hours", "10 hours", "15 hours".
4. A standalone white card holding one row: a LogOut icon in a danger tile, "Log out" in semibold red #D63A4A, and a pale red #FCEBEC hover background. It signs the student out.

States: while loading, show three pulsing #E1E4F0 skeleton blocks (106, 106 and 60px tall). If loading fails, show a centred white error card "Couldn’t load settings" with the message and a primary "Try again" button with a RefreshCw icon. If saving fails, the previous value is restored and red 13px text appears at the top of the list (e.g. "Couldn’t save your changes.").

Keep it minimal and iOS-settings-like: rows with a 40px icon tile, a bold 14.5–15px title, an optional muted subtitle, and trailing value text, a switch or a chevron. On desktop, keep the same narrow column centred in the content area to the right of the sidebar.
```

---

## Part 3 – Teacher portal

> All teacher screens load live data from the backend (the teacher service has no mock mode), so the sample data below is realistic placeholder content. Its formats copy the backend (for example the allocation label "CS-632 · AI · Section A", the processing subtitle "Wk 03 (Supervised Learning)" and the term "Fall 2026").

---

### Teacher portal shell
**Route:** `/teacher/*` · **Role:** Teacher · **Source:** `components/teacher/TeacherShell.jsx`, `components/teacher/TeacherTopBar.jsx`, `config/navigation.js`

```text
Design the shared app shell for the CurioCortex teacher portal ("University Learning Companion", an AI learning assistant where teachers upload lecture material per course/week, the AI processes it, and teachers track topic coverage and set exam topics). It is a responsive Next.js + Tailwind layout that wraps every teacher screen.

Design system: Inter font (system sans fallback). Page canvas #EEF0F8, ink text #1B1D4A, primary #2F3192, accent/hover #3A3DAE, muted text #8A8FA6, borders #E2E5F0 / #E6E8F2. Cards are white with a 16px radius, a 1px #E6E8F2 border and a very soft shadow. Icons come from lucide-react. Motion is subtle (fadeIn/fadeUp) and respects reduced motion.

Desktop (lg and up): a fixed 248px left sidebar, full height, on the same #EEF0F8 canvas with a 1px #E2E5F0 right border and 16px/28px padding.
- Top: a brand mark, i.e. a 44px rounded-12 app logo tile with a soft indigo shadow (tilts −8° and scales up slightly on hover), then the wordmark "CurioCortex" (22px bold, ink).
- Under it: the label "TEACHER" (11px bold uppercase, wide tracking, muted).
- 28px below: a vertical nav of 44px rows, radius 12, 14.5px text, 20px icon plus label: Dashboard (LayoutGrid), Tracker (ListChecks), Uploads (CloudUpload), Exam (GraduationCap), Profile (User). The active row is white with primary #2F3192 semibold text, a slightly heavier icon stroke and a soft shadow. Inactive rows are muted and turn white/70 with ink text on hover, and the icon scales 110% on hover. "Uploads" also stays active on the upload and review pages, and "Profile" stays active on settings.
- Bottom of the sidebar: a "Log Out" row (LogOut icon, #D63A4A semibold) that turns #FCEBEC on hover and signs the user out.
- Content sits to the right (padding-left 248px). Each page centers its own max-width column (760–1000px).

Mobile (below lg): there is no sidebar. A fixed bottom tab bar, white at 95% opacity with backdrop blur, 64px tall, 1px #E6E8F2 top border and safe-area padding, holds the same 5 items in equal columns: a 20px icon above an 11px label. The active item is primary semibold with a tiny 4px primary dot above the icon. Inactive items are muted. Page content gets 88px bottom padding.

Reusable top bar (used on Dashboard, Uploads, Exams and Profile): a 24px GraduationCap icon in primary, a page title (20px mobile / 22px desktop, bold; primary on Dashboard, ink elsewhere), and on the right a borderless bell icon button that links to Notifications and shows a small dot when there are unread items.
Reusable page header (used on detail pages): a 36–40px white square back button with radius 10 and an ArrowLeft icon (goes back in history or to a fallback route), then the bold title (20/24px) with an optional muted subtitle, and an optional right-side action.
Shared states: skeleton blocks in #E1E4F0 with pulse animation. Error card: a centered white card (max 420px) with a bold title, a muted message and a primary "Try again" button with a RefreshCw icon.
```

---

### Teacher Dashboard
**Route:** `/teacher` · **Role:** Teacher · **Source:** `components/screens/teacher/TeacherDashboardScreen.jsx`

```text
Design the Dashboard screen of the CurioCortex teacher portal. It is the teacher's home page: a greeting, the current semester summary, a nudge about student uploads waiting for review, and the teacher's assigned courses with per-section syllabus progress.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E6E8F2. White cards with a 16px radius, a 1px #E6E8F2 border and a very soft shadow. lucide-react icons. Subtle fadeUp entrance with a 60ms stagger per card.

Shell: the teacher portal shell. On desktop, a 248px left sidebar (CurioCortex logo, "TEACHER" label, nav Dashboard/Tracker/Uploads/Exam/Profile with Dashboard active as a white row with primary text, and a red "Log Out" at the bottom). On mobile, a white 64px bottom tab bar with the same 5 items. Content column max 1000px, 20px side padding (32px on md).

Top to bottom:
1. Top bar: GraduationCap icon plus the title "CurioCortex" in primary (bold 20/22px). On the right, a bell icon button with an unread dot that opens Notifications.
2. Greeting: "Welcome, Dr. Ayesha" (24px mobile / 28px desktop, bold, fades up). An academic prefix is kept, e.g. "Dr." plus the first name.
3. Row: "Current semester" (17/19px bold) on the left, and on the right a small pill "Fall 2026" (bg #E2E4F7, accent text, 11px semibold).
4. Muted caption: "3 assigned courses · 24 learning materials".
5. Review nudge (only when pending reviews > 0): a full-width amber banner (bg #FCEFD8, hover #F9E6C4, radius 12) with a ShieldCheck icon in #B7791F, the text "2 student uploads are waiting for your review", and a ChevronRight on the far right. It links to Uploads → Student requests.
6. Search field: a white rounded input with a search icon and the placeholder "Search course title or code". It filters cards by code, name or abbreviation.
7. "Assigned courses" (19/21px bold), then "3 courses • 5 allocations" (15px ink).
8. Course cards: a single column on mobile, two columns on desktop. Each white card (padding 16–20px) lifts 2px with a bigger shadow on hover. The whole card links to the Topic Tracker for its first section. Contents:
   - "CS-632 • AI" (14/15px bold)
   - "Artificial Intelligence" (15/16px bold)
   - muted line "Semester 7: Section A | Section B". Each section is a separate accent-coloured link (underlines on hover) that opens that section's tracker, with pipes in #C8CBD8.
   - a small badge (bg #E1E3FA, primary text, radius 6, 11.5px semibold): "A: 75% • B: 70% taught". With a single section it reads "60% syllabus taught".
   - a ChevronRight at the right edge that nudges right on hover.
   Other sample cards: "CS-501 • ML / Machine Learning / Semester 5: Section A / 40% syllabus taught" and "CS-421 • DS / Data Structures / Semester 3: Section B | Section C / B: 55% • C: 50% taught".

States:
- Loading: a 32px-high skeleton bar at two-thirds width, plus three 130px skeleton cards (#E1E4F0, pulse).
- Error: a centered error card "Couldn’t load your dashboard" with the message and a "Try again" button.
- Empty: muted text "No courses are allocated to you yet.". When a search has no matches: "No courses match “xyz”."
```

---

### Topic Tracker
**Route:** `/teacher/tracker?allocation=<id>` · **Role:** Teacher · **Source:** `components/screens/teacher/TopicTrackerScreen.jsx`

```text
Design the Topic Tracker screen of the CurioCortex teacher portal. Here a teacher marks, per course section, which weeks and sub-topics have been taught. The topics are auto-detected by AI from the uploaded weekly lecture material.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E6E8F2. White cards, 16px radius, 1px border, soft shadow. lucide-react icons. Week sections fade up.

Shell: the teacher portal shell. Desktop has the 248px sidebar with "Tracker" active. Mobile has the 64px bottom tab bar. Content column max 860px.

Top to bottom:
1. Page header: a white square back button (ArrowLeft, falls back to /teacher), the title "Topic Tracker", and on the right a borderless Bell icon button linking to Notifications.
2. Section picker card: a white card with a 44px rounded-12 indigo icon tile (bg #E4E6F5, BookOpen icon in accent) on the left and a full-width native select on the right (white, 44/50px tall, radius 12, ChevronDown). Options use the format "CS-632 · AI · Section A", "CS-632 · AI · Section B", "CS-501 · ML · Section A". Changing it reloads the tracker for that allocation and updates the ?allocation= URL.
3. Save error (only after a failed toggle): red 13px text, e.g. "Couldn’t save. Please try again.". The toggle reverts.
4. Week groups, 24px apart. Each group has:
   - Header row: "Week 01: Introduction to AI" (16.5/18px bold). Under it, a muted 11.5px truncated material title when it differs (e.g. "AI-WK-1-Lec-1-2"). On the right, a toggle switch (46×26 pill, primary when on, #C9CDE3 when off, white knob). Turning a week on or off marks all of its sub-topics.
   - Sub-topic cards stacked under the header: a white card with the topic name (14.5/15px ink) and its own switch on the right. Under the name, either a small green "Taught" chip (bg #D2F5E5, text #13866A, radius 5, 11px semibold) or muted 12px text "Not taught yet". When every sub-topic is on, the week switch turns on automatically. Updates are optimistic.
   Sample data:
   - Week 01: Introduction to AI (week on): "What is AI?" (Taught), "History of AI" (Taught), "Intelligent agents" (Taught)
   - Week 02: Search Strategies (week off): "Uninformed search: BFS & DFS" (Taught), "Heuristic search: A*" (Not taught yet)
   - Week 03: Supervised Learning (week off): "Linear regression" (Not taught yet), "Decision trees" (Not taught yet)
5. Bottom call to action: a full-width 50/52px primary button (radius 14, bold 15.5px white) with a Sparkles icon in mint #7FE3DA and the text "Add New Material +". It opens Upload Material pre-filled with this course.

States:
- Loading: four pulse skeleton blocks (80, 60, 72 and 72px tall).
- Error: error card "Couldn’t load the tracker" with "Try again".
- No allocation: centered muted text "No courses are allocated to you yet.".
- No topics: centered muted text "No topics yet for CS-632. Upload a week’s lecture material and its topics are detected automatically." The "Add New Material +" button still shows below it.
```

---

### Teacher Materials (Uploads)
**Route:** `/teacher/materials` (`?tab=requests`) · **Role:** Teacher · **Source:** `components/screens/teacher/TeacherMaterialsScreen.jsx`

```text
Design the Uploads screen of the CurioCortex teacher portal. It lists the teacher's own lecture materials with their AI processing status (open or delete each one) and a second tab of student uploads waiting for the teacher's review.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E6E8F2. White cards, 16px radius, soft shadow. Material type icon tiles: 40/44px, radius 10. PDF/Slides are indigo (#E4E6F8 bg, #3A3DAE icon, FileText/Presentation), Audio is cyan (#DDF0F4/#1593A6, AudioLines), Images are cyan (Images icon), Handwritten is amber (#F3E7D9/#B7791F, NotebookPen), Text is teal (#DCEDED/#4E8E8C, AlignLeft). lucide-react icons.

Shell: the teacher portal shell with "Uploads" active (desktop 248px sidebar, mobile 64px bottom tab bar). Content max 1000px.

Top to bottom:
1. Top bar: GraduationCap icon, the title "Uploads" in ink, and a bell button on the right.
2. A row that wraps on small screens:
   - Left: segmented tabs (a pill track #E1E4EF with 3px padding; the active tab is white with ink semibold text and a tiny shadow, inactive tabs are muted). Tabs: "My materials" and "Student requests (2)". The count only appears when there are requests. The tab is reflected in the URL ?tab=requests.
   - Right: a 40px primary button, radius 12, with a CloudUpload icon and "Upload material". It goes to /teacher/upload.

"My materials" tab:
3. Search input with the placeholder "Search by title, course or week".
4. List: one column on mobile, two on desktop, 10px gaps. Each white card shows:
   - the type icon tile
   - the title (14.5px semibold, truncated, underline on hover), which links to the material's processing page
   - a muted 11.5px meta row: bold course code "CS-632" · "Week 3" · "Section A" (or "All sections"), followed by a status pill: "Ready" (bg #DDF5EC, text #11845B), "Processing 45%" (bg #E4E6F8, accent text), "Queued" (same indigo) or "Failed" (bg #FCEBEC, text #D63A4A)
   - a 36px trash icon button on the right. It is muted and turns red on a #FCEBEC hover; it is disabled at 40% opacity while processing.
   - a red 12px error line under failed items, e.g. "Could not extract text from this file."
   - Inline delete confirmation, which expands inside the card when the trash icon is clicked: a #FCEBEC rounded-12 strip with the text "Delete this material for all students? Their saved summaries of it are removed too.", a ghost "Cancel" button and a red #D63A4A "Delete" button (with a spinner while deleting).
   Samples: "Wk03 Supervised Learning" (PDF, CS-632 · Week 3 · Section A, Ready); "Lecture 5 recording" (Audio, CS-501 · Week 5 · All sections, Processing 62%); "Search algorithms slides" (Slides, CS-632 · Week 2, Queued); "Board notes week 4" (Images, Failed).
5. A red action-error line appears above the list if a delete fails.

"Student requests" tab:
6. A list of white rows (radius 16, 1px border, lift on hover). Each row has the type icon, the title in semibold, a muted line "Hamza Ali · 12 Dec 2026", an amber pill "Review" (bg #FCEFD8, text #A0650B) and a primary ChevronRight. The row opens /teacher/reviews/[id].

States:
- Loading: four 72px pulse skeleton rows.
- Error: "Couldn’t load your uploads" card with "Try again".
- Empty, mine: "You haven’t uploaded any material yet.". No search matches: "No uploads match “xyz”.".
- Empty, requests: "No student uploads are waiting for review." (centered muted).
```

---

### Upload Material
**Route:** `/teacher/upload` (`?course=<offeredId>`) · **Role:** Teacher · **Source:** `components/screens/teacher/TeacherUploadScreen.jsx` (+ `components/upload/WeekSelect.jsx`, `components/upload/UploadProgress.jsx`)

```text
Design the Upload Material screen of the CurioCortex teacher portal. A teacher picks the course, the target section(s) and the teaching week, gives the lecture file a title, drops the file in, and uploads it. The AI then extracts and indexes it, and the app moves on to the processing screen.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E2E5F0/#E6E8F2. White cards, 16px radius, soft shadow. Fields: white, 44px (50px desktop), radius 12, 1px #E2E5F0 border. On focus the border turns accent with a 3px accent/15 ring. Error state: red border plus red 12px message. lucide-react icons.

Shell: the teacher portal shell with "Uploads" active (desktop 248px sidebar, mobile 64px bottom tab bar). Narrow content column max 760px that fills the viewport height, so the action button sits at the bottom.

Top to bottom:
1. Page header: back button and the title "Upload Material".
2. Settings card (white, padding 14–16px):
   a. Course select (no label), full width. Options look like "CS-632 - Artificial Intelligence" and "CS-501 - Machine Learning". It defaults to the ?course= value or the first course.
   b. A divider line, then section chips (a radiogroup of pills, 30px tall, 12px semibold). Active chips are primary with white text; inactive chips are #E1E4EF with ink text. Chips: "Section A", "Section B", and when the course has more than one section, "All Sections (Broadcast)" (selected by default). A course with one section shows only that chip, pre-selected.
   c. A two-column row on sm+ (250px + flexible), stacked on mobile:
      - Week select labelled "Week" with a CalendarDays icon. Placeholder "Choose a week" ("Loading weeks…" while loading). Options: "Week 1 (31 Aug – 6 Sep)", "Week 2 (7 Sep – 13 Sep)" … "Week 17 (21 Dec – 25 Dec)". Under it, a muted hint "Final exams: 26 Dec – 31 Dec". When the week is missing it shows a red border and "Required" instead.
      - Text field labelled "Title" with the placeholder "e.g. Wk03 Supervised Learning".
3. Drop zone: a large tappable area (radius 16, 1.5px dashed accent/70 border, bg #EEF0FB, hover #E6E8F8; while dragging, a primary border and #DCDFF7 bg). It shows a centered 34px FileUp icon in accent and the text "Tap to browse or drop lecture slides (PDF, Audio, PPTX)". Accepts PDF, PPT/PPTX, DOC/DOCX, audio and images, one file. After a file is picked, a white chip appears inside (radius 12, border): a green CircleCheck, "AI-WK-3-Lec-5-6.pdf (2.4 MB)" and an X button to remove it. Picking a file auto-fills the title from the file name and auto-guesses the week from names like "WK-3", "Wk03" or "Week 12".
4. Validation line (red 13px): "Choose a lecture file to upload." or "Choose the week this material belongs to, so it appears in the Topic Tracker." Server errors also appear here, e.g. "Upload failed. Please try again."
5. Upload progress card (only while uploading): bg #E1E4EF, radius 14, soft shadow, fades up. It reads "Uploading · 2.4 MB" on the left and "64%" in accent on the right, above a 7px rounded track (white/70) with a primary fill. When finished it reads "Uploaded · 2.4 MB" with a green check, and the bar turns #13866A.
6. Sticky footer (pinned above the mobile tab bar, or at the window bottom on desktop, over a canvas-to-transparent gradient): a full-width primary button, 50/54px, radius 14, bold 15.5px, with a mint #7FE3DA Sparkles icon and "Upload & Process Material". While uploading it shows a spinning LoaderCircle and "Uploading…", and the button and all inputs are disabled. On success it navigates to /teacher/materials/[id].

States:
- Loading: two pulse skeletons (110px card plus 200px drop zone).
- Error: "Couldn’t load your courses" card with "Try again".
```

---

### Material Processing
**Route:** `/teacher/materials/[materialId]` · **Role:** Teacher · **Source:** `components/screens/teacher/MaterialProcessingScreen.jsx`

```text
Design the Material Processing screen of the CurioCortex teacher portal. It shows the live AI pipeline status of an uploaded lecture file and refreshes automatically every 2 seconds until the file is ready or has failed.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E6E8F2. White cards, 16px radius, soft shadow. Success green #13866A on #DDF3EC. Danger #D63A4A. lucide-react icons.

Shell: the teacher portal shell with "Uploads" active (desktop 248px sidebar, mobile 64px bottom tab bar). Content max 760px.

Top to bottom:
1. Page header: back button, the title "Preparing your material", and a muted subtitle with the week/topic, e.g. "Wk 03 (Supervised Learning)" (or the file name).
2. Centered progress hero (aria-live):
   - a 116px circular progress ring (10px stroke, primary arc on a #E1E3FA track) with a 36px Sparkles icon in primary in the centre
   - under it, the percentage in large 30px ink text, e.g. "62%"
   - a muted 15px stage sentence that changes with the stage: "Securing your upload…" → "Reading text and running OCR…" → "Understanding concepts and examples…" → "Building the searchable knowledge index…" → "Ready for students — tutor, summaries and quizzes can use it now." ("Starting…" before the first status arrives)
   - an optional muted 12px note line (e.g. a partial-extraction warning on a ready file)
3. Pipeline steps: four stacked white cards, each with a 38px round icon, a bold 15px title and a muted 11.5px detail:
   - "File uploaded" (CircleCheck): "2.4 MB secured"
   - "Text extraction & OCR" (ScanText): "18 pages - 4,210 words" (before counts are known: "Reading pages, slides and scans")
   - "Content analysis" (BrainCircuit): "Identifying concepts and relationships"
   - "Searchable knowledge" (Database): "Creating semantic index"
   Step states: a done step has a green icon circle (#DDF3EC / #13866A) and a green Check on the right. The current step's card is tinted #E6E7F9 with a #CFD2F3 border, has a solid primary icon circle with a white icon and the label "In progress" in primary 12px semibold on the right. An upcoming step has a canvas-grey circle with a muted icon and nothing on the right.
4. Completion actions (fade up only when the file is ready or has failed): a two-column grid of 46px buttons, radius 12:
   - "Open file", an outlined button (white, primary/70 border, primary text, ExternalLink icon) that opens the file preview in a new tab
   - "Go to topic tracker", a filled primary button. When processing has failed this button reads "Try another upload" and goes back to the Upload screen.

Failed state: the ring turns red #D63A4A, the centre icon becomes a CircleAlert in red, the sentence shows the error message (e.g. "Could not extract text from this file."), no step is marked current, and the two buttons appear.
Load error (no status yet): show the header plus an error card "Couldn’t load the status" with the message (no retry).
```

---

### Review Student Upload
**Route:** `/teacher/reviews/[materialId]` · **Role:** Teacher · **Source:** `components/screens/teacher/ReviewUploadScreen.jsx`

```text
Design the Review Public Upload screen of the CurioCortex teacher portal. A student has asked to share their own uploaded material publicly with their class. The allocated subject teacher looks at the file, picks an approval scope, and approves or declines it with feedback.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E2E5F0/#E6E8F2. White cards, 16px radius, soft shadow. Status chips: pending is amber (#FCEFD8 / #B7791F), approved is green (#DDF3EC / #13866A), declined is danger (#FCE4E6 / #D63A4A). lucide-react icons.

Shell: the teacher portal shell with "Uploads" active (desktop 248px sidebar, mobile 64px bottom tab bar). Content max 760px, cards 12px apart.

Top to bottom:
1. Page header: back button (falls back to Notifications) and the title "Review Public Upload".
2. Student card: a 34px initials avatar ("HA"), the bold name "Hamza Ali" followed by a muted 11.5px ARID number "2021-ARID-0123", and under it, muted 11px "Reviewer: Dr. Ayesha Khan · Allocated subject teacher".
3. Request card:
   - top row: the 11px uppercase muted label "PUBLIC SHARING REQUEST" and, on the right, a status chip "Pending Review" (with a Clock3 icon), "Approved" or "Declined"
   - title: "Week 4 handwritten notes – Heuristic Search" (19/21px bold)
   - "Artificial Intelligence" (13.5px ink) and muted "Semester 7 · Section A"
   - a file strip (canvas-coloured box, radius 12) with a FileText icon in accent, the file name "heuristic_search_notes.pdf" in semibold, and the muted line "PDF · 1.8 MB · Student upload". Type labels can be PDF, Images, Handwritten, Audio, Slides or Notes.
   - "View Material": a full-width 40px outlined button with an ExternalLink icon and primary text that opens the file in a new tab.
4. Decision area (only while pending):
   - label row: "Feedback (optional)" in semibold on the left, small red text "Required if declining" on the right
   - a 3-row white textarea (radius 14) with the placeholder "Add a note for Hamza Ali...", max 1000 characters
   - muted helper: "Approve to make this material public within this course. Decline to keep it private and return your feedback to Hamza."
   - "Approval scope · choose one", with a card holding two checkbox-style radio options: "Allow only this time" (default) and "Allow all future uploads from this account"
   - a red error line when needed, e.g. "Add a note for Hamza before declining."
   - a two-column button row, 50px, radius 14: "Decline" (white, 1.5px #D63A4A border, red text, X icon, #FCEBEC hover) and "Approve" (primary filled, Check icon). The clicked button shows a spinner and both are disabled while saving.
5. Decided state, which replaces the decision area and fades in: a white card that says either "Approved — “Week 4 handwritten notes – Heuristic Search” is now available to the class. Hamza has been notified." or "Declined — the upload stays private and Hamza has received your note." When the request was decided earlier, it adds a muted line "Your note: …".

States:
- Loading: three pulse skeletons (64, 240 and 110px).
- Error: "Couldn’t load this request" card with "Try again".
```

---

### Teacher Exam
**Route:** `/teacher/exam` (`?course=<id>`) · **Role:** Teacher · **Source:** `components/screens/teacher/TeacherExamScreen.jsx` (+ `components/exam/CoverageBoard.jsx`, `components/exam/ExamToggle.jsx`)

```text
Design the Exams screen of the CurioCortex teacher portal. For each course, a teacher sees which weeks and topics the Mid-term or Final exam covers, and can edit them. Changes are shared by every teacher and section of the course, and students' AI exam summaries and quizzes use only these exam topics.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, dot grey #C8CBD8, borders #E6E8F2. White cards, 16px radius, soft shadow. Segmented tabs: a #E1E4EF pill track; the active tab is white with ink semibold text. lucide-react icons.

Shell: the teacher portal shell with "Exam" active (desktop 248px sidebar, mobile 64px bottom tab bar). Content max 900px.

Top to bottom:
1. Top bar: GraduationCap icon, the title "Exams" in ink, and a bell button.
2. Controls row (wraps): course segmented tabs with course codes ("CS-632", "CS-501", "CS-421"). When there is only one course, its title is shown in bold text instead. Next to them, an exam segmented toggle "Mid-term" | "Final".
3. Exam weeks line: bold "Weeks 1–8" followed by muted "· 14 topics in the exam · 2 added · 1 removed", then an accent "Edit weeks" link with a Pencil icon. If another teacher changed the weeks: muted "Changed by Dr. Imran Shah". In edit mode the line becomes a "Weeks" label, two small 34px selects (from 1–17, to; a "to" week earlier than "from" is disabled), a primary "Save" button (spinner while saving), a muted "Cancel", and when the weeks are customised, an accent "Reset to 1–8" link. A muted note under it reads "Applies to every section and teacher of this course.", and a red error line appears if saving fails.
4. An accent "Edit topics" link with a ListChecks icon, aligned right.
5. Coverage board (read-only view):
   - muted line "Teachers: Dr. Ayesha Khan (you) · Dr. Imran Shah". Your own name is semibold ink.
   - one white card with divided rows, one per lecture. Each row has a "WK 3" label (11px bold uppercase muted, 42px column), the lecture title (14px medium, truncated), a muted count "3/4" (topics in the exam), a status icon (green #11845B CircleCheck "All topics are in the exam", amber #A0650B CircleAlert "Some topics…", grey CircleDashed "Not in the exam") and a ChevronDown that rotates when the row expands. Rows have a #F7F8FC hover. Lectures from outside the week window get a small green uppercase "ADDED" chip.
   - an expanded row lists its topics indented, each with a small green check or grey dashed circle, the topic text (muted when excluded), optional "ADDED" (green #E4F5EC / #11845B) or "REMOVED" (#FBE7E9 / #B42C3B) chips, and a muted suffix such as "— taught by Dr. Imran Shah only" or "— not marked taught yet".
   Sample rows: "Wk 1 Introduction to AI 3/3", "Wk 2 Search Strategies 2/3", "Wk 4 Adversarial Search 0/2", "Wk 10 Neural Networks 1/1 ADDED".
6. Topic edit mode (after clicking "Edit topics"):
   - a muted explanation: "Tick the topics this exam covers. By default it covers the topics of weeks 1–8 taught by every teacher. Changes apply to every section and teacher of this course.", plus a saving spinner, an accent "Reset topics" link (RotateCcw icon, only when something was changed) and a small primary "Done" button
   - the same board with primary checkboxes before each lecture (partly ticked when only some topics are in) and before each topic. Each tick saves straight away.
   - "Add from other weeks" (14px bold), the muted note "Tick a lecture to add the whole week, or open it to add single topics.", and a second board of the lectures outside the window. Its empty text is "Every other lecture of this course is already in the exam."

States:
- Loading: three pulse skeletons (36, 24 and 200px).
- Error: "Couldn’t load exams" card with "Try again".
- No course: "No courses are allocated to you yet.".
- No lectures: "No lectures for weeks 1–8 yet.".
```

---

### Teacher Notifications
**Route:** `/teacher/notifications` · **Role:** Teacher · **Source:** `components/screens/teacher/TeacherNotificationsScreen.jsx` (+ `components/notifications/NotificationAction.jsx`)

```text
Design the Notifications screen of the CurioCortex teacher portal: a quiet feed that only carries upload-processing status and student review requests, grouped into Today and Earlier, with an All/Unread filter.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E6E8F2. White cards, 16px radius, soft shadow. Icon tiles (38px, radius 10): green #DDF3EC/#13866A, amber #F3E7D9/#B7791F, danger #FCE4E6/#D63A4A, indigo #E4E6F8/#3A3DAE. lucide-react icons. Groups fade up.

Shell: the teacher portal shell (desktop 248px sidebar with no item highlighted, mobile 64px bottom tab bar). Content max 760px.

Top to bottom:
1. Page header: back button and the title "Notifications".
2. Filter row: segmented tabs "All" | "Unread (3)" on the left, and an accent "Mark all read" text button on the right (it underlines on hover, and turns muted and disabled when nothing is unread).
3. Group headings "Today" and "Earlier" (16/17px bold). A group only shows when it has items.
4. Notification cards (white, padding 16–20px, 12px apart):
   - top row: a kind icon tile and, beside it, the bold 16px title and a muted 11.5px meta line. Unread cards start the meta line with a small accent dot, e.g. "• Today, 9:20 AM · New"; read cards end with "· Read".
   - the message paragraph (13.5px, muted, 20px line height)
   - an optional muted course line "CS-632 · Section A"
   - an optional action link (bold accent with an ArrowRight that slides right on hover). Clicking it marks the card read and navigates.
   Kinds and samples:
   - processed (green, FileCheck): "Uploaded & processed" / "Your material “Wk03 Supervised Learning” is ready for CS-632 · Section A." / action "View Material →" (goes to the processing page)
   - review_request (amber, ShieldCheck): "Public sharing request" / "Hamza Ali asked to share “Week 4 handwritten notes” with CS-632 · Section A." / "Review Upload →" (goes to the review page)
   - failed (danger, CircleAlert): "Processing failed" / "“Board notes week 4” could not be processed: …" / "View details →"
   - reminder (indigo, CalendarCheck), with a Bell icon as the fallback for other kinds
5. Footer info box (always shown): a #E1E4EF rounded-14 box with a muted Bell icon, the semibold line "Keeping notifications quiet" and the muted line "Only upload status & student review requests are enabled."

States:
- Loading: two 150px pulse skeleton cards.
- Error: "Couldn’t load notifications" card with "Try again".
- Empty: centered muted text "No notifications yet." On the Unread tab: "You’re all caught up."
```

---

### Teacher Profile
**Route:** `/teacher/profile` · **Role:** Teacher · **Source:** `components/screens/teacher/TeacherProfileScreen.jsx` (+ `components/profile/AvatarEditor.jsx`)

```text
Design the Teacher Profile screen of the CurioCortex teacher portal. It shows the teacher's identity, a summary of teaching activity, the assigned courses and sections, and account actions.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E6E8F2. White cards, 16px radius, soft shadow. Danger #D63A4A. lucide-react icons.

Shell: the teacher portal shell with "Profile" active (desktop 248px sidebar, mobile 64px bottom tab bar). Content max 860px.

Top to bottom:
1. Top bar: GraduationCap icon, the title "Teacher profile" in ink, and a bell button.
2. Identity card (white, fades up):
   - a 56/64px round avatar (photo or initials "AK") with a 26px primary camera button at the bottom-right (white ring). The camera button uploads a new photo straight away, and a dark overlay with a spinner shows while it uploads. Under the avatar, an accent "Remove photo" link appears when a photo is set. A red error appears if the photo update fails.
   - beside the avatar: "Dr. Ayesha Khan" (19/21px bold) and muted "Assistant Professor • Computer Science"
   - below: "Department of Computer Science", "Institutional ID: EMP-1042", muted "ayesha.khan@uaar.edu.pk", muted "+92 300 123 4567", and a short bio in ink/80 ("Teaches AI and Machine Learning; research in NLP.")
3. Two equal 48px buttons, radius 14: "Settings" (outlined, white, primary/70 border, primary text; it scrolls to the Account section) and "Edit profile" (primary filled; it opens /teacher/profile/edit).
4. "Teaching activity • Fall 2026" (16px bold), with two stat tiles (bg #E1E4EF, radius 14): a large primary "3" over muted "Courses", and "5" over "Sections".
5. "Assigned courses & sections": a stack of white list cards. Each row has the bold title "CS-632 • AI", the muted subtitle "Section A • Section B · Semester 7" and a chevron, and links to that course's Topic Tracker.
6. "Account" (id #account): a card with a danger list row. The icon tile is danger-tinted with a LogOut icon, the title "Log out" is red semibold, and the subtitle is the login email. The row turns #FCEBEC on hover and signs the user out.

States:
- Loading: pulse skeletons of 150, 48, 90 and 200px.
- Error: "Couldn’t load your profile" card with "Try again".
```

---

### Edit Teacher Profile
**Route:** `/teacher/profile/edit` · **Role:** Teacher · **Source:** `components/screens/teacher/EditTeacherProfileScreen.jsx` (+ `components/profile/AvatarEditor.jsx`)

```text
Design the Edit Teacher Profile screen of the CurioCortex teacher portal: a simple form for editable personal details, plus read-only institutional details.

Design system: Inter. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E2E5F0. White inputs, radius 12–14, 1px #E2E5F0 border. On focus the border turns accent with a 3px accent/15 ring. Error: red border and red 12px text. lucide-react icons.

Shell: the teacher portal shell with "Profile" active (desktop 248px sidebar, mobile 64px bottom tab bar). Content max 760px, 16px gaps between fields.

Top to bottom:
1. Page header: back button (falls back to /teacher/profile) and the title "Edit teacher profile".
2. Avatar row: a 64px round avatar (photo or initials) with a 26px primary camera badge at the bottom-right, an uploading spinner overlay, and a "Remove photo" link under it when a photo is set. Beside it, muted 12px text: "JPG, PNG or WebP, up to 5 MB. Your photo is saved right away."
3. "Full name *": a text field (max 100), e.g. "Dr. Ayesha Khan". Error: "Enter your full name."
4. "Contact email *": an email field (max 150). The helper "Valid institutional email format." shows under it, and is replaced by the error "Enter a valid email address." when invalid.
5. "Phone number": placeholder "+92 300 123 4567" (max 30).
6. "Teaching bio": a 3-row textarea (radius 14) with a live counter "86 / 240 characters".
7. "Institutional details • Read-only" (16px bold), with a white card containing "EMP-1042 • Assistant Professor", "Department of Computer Science" and a muted line "Assigned: CS-632 A & B • CS-501 A".
8. A red save-error line when needed: "Couldn’t save your profile."
9. Two equal 50px buttons, radius 14: "Cancel" (outlined primary; back to the profile) and "Save changes" (primary; shows a spinner while saving and goes back to the profile on success).

States:
- Loading: pulse skeletons of 70, 70, 70 and 120px.
- Error: "Couldn’t load your profile" card with "Try again".
```

---

## Part 4 – Admin panel

### Admin panel shell
**Route:** `/admin/*` · **Role:** Admin · **Source:** `components/teacher/TeacherShell.jsx` + `ADMIN_NAV` in `config/navigation.js`

```text
Design the app shell for the CurioCortex admin panel ("University Learning Companion", an AI-powered learning assistant). It wraps every admin screen. Font Inter, light canvas #EEF0F8, ink text #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E2E5F0. Icons from lucide-react.

Desktop (lg and up): a fixed 248px left sidebar on the canvas colour (not white), full height, with a 1px #E2E5F0 right border and 28px top padding. At the top, the brand mark: a 44px rounded-12 app-logo tile with a soft indigo shadow next to the wordmark "CurioCortex" (22px bold, ink). Under it, a small uppercase label "ADMIN" (11px bold, muted, wide tracking). Then a vertical nav, 4px gap, with six 44px rows, radius 12, 20px icon + 14.5px label:
- Overview (LayoutDashboard)
- Users (Users)
- Courses (BookOpen). Also highlighted on section detail pages
- Sessions (CalendarDays)
- Materials (FileStack)
- Exam (GraduationCap)
The active row is a white pill with primary-coloured semibold text, a slightly heavier icon stroke and a very soft shadow. Inactive rows are muted and turn white/70 with ink text on hover; the icon scales up slightly on hover. At the bottom of the sidebar, a separate "Log Out" row (LogOut icon) in red #D63A4A, semibold, with a pale red #FCEBEC hover. The main content sits to the right with a 248px left offset, on the canvas background.

Mobile and tablet (below lg): there is no sidebar. Put a fixed bottom tab bar, 64px tall, white at 95% opacity with backdrop blur and a top border #E6E8F2, respecting the safe-area inset. It has five equal columns: Overview, Users, Courses, Materials, Exam (Sessions is desktop-only). Each tab is a 20px icon over an 11px label. The active tab is primary and semibold with a tiny 4px primary dot above the icon; inactive tabs are muted. Content gets 88px bottom padding so the bar never covers it.

Page container used by every screen: centred, max-width 1000px (1120px for wide pages), 20px side padding (32px from md up), 20px top padding (36px on desktop). Every page header is a ShieldCheck icon (24px, primary) followed by an H1 (20px on mobile, 24px on desktop, bold, tight tracking) and a muted 12–13px subtitle, with an optional primary action button aligned right that wraps under on narrow screens. Motion: subtle fadeIn/fadeUp on entry, disabled when the user prefers reduced motion.
```

### Admin Overview
**Route:** `/admin` · **Role:** Admin · **Source:** `components/screens/admin/AdminOverviewScreen.jsx`

```text
Design the "Admin overview" dashboard screen for the CurioCortex admin panel (AI learning companion for a university). Use the admin shell: 248px canvas sidebar on desktop, 64px white bottom tab bar on mobile, with "Overview" active. Design system: Inter; canvas #EEF0F8; ink #1B1D4A; primary #2F3192; accent #3A3DAE; muted #8A8FA6. Cards are white with 16px radius, a 1px #E6E8F2 border and a very soft shadow. Icon tiles use these tones (bg/icon): indigo #E4E6F8/#3A3DAE, cyan #DDF0F4/#1593A6, teal #DCEDED/#4E8E8C, green #DDF3EC/#13866A, amber #F3E7D9/#B7791F, rose #F6E2E6/#D04A5A, danger #FCE4E6/#D63A4A. Icons from lucide-react.

Header: ShieldCheck icon in primary, H1 "Admin overview", subtitle "Manage the people, courses and materials of CurioCortex". There is no action button.

1. Active session card (full width, fadeUp). Left side: tiny uppercase muted label "ACTIVE SESSION", then a 19px bold term name such as "Fall 2026", then a muted line "Week 9 of 16 · 2026-FALL". Right side, wrapping below on mobile: a lavender pill box (#E2E4F7, radius 12) with an accent uppercase label "CURRENT EXAM PERIOD" and the semibold text "Mid-term · weeks 1–8". If no session is active, the card instead shows an amber ShieldAlert icon, the text "No session is active. Create and activate one to start the term." and a bold accent link "Go to sessions".

2. Stat grid: 2 columns on mobile, 3 on sm, 4 on desktop, 12px gap. Each stat card has a 34px rounded-10 tone tile with an icon, a big number (22px, 26px on desktop, bold), a 12.5px semibold label and an optional 11.5px muted hint. Cards that link somewhere lift 2px with a stronger shadow on hover.
- Students, 412 (Users, indigo). Links to Users › Students.
- Teachers, 28 (UserCog, cyan). Links to Users › Teachers.
- Courses, 34, hint "61 sections" (BookOpen, teal).
- Materials, 286, hint "270 indexed · 9 processing" (FileStack, amber).
- Failed uploads, 3, hint "4 awaiting teacher review" (ShieldAlert, danger).
- Suspended accounts, 2 (Ban, rose). Not clickable.
- Tutor questions, 1,240, hint "Last 7 days" (MessageSquareText, indigo).
- Quizzes taken, 318, hint "Last 7 days" (GraduationCap, green).

3. Two-column row on desktop (1.4fr / 1fr), stacked on mobile.
- Left section card, titled "Recent uploads", with a "See all" link at top right. It is a divided list. Each row shows a truncated semibold title (e.g. "Week 6 – Attention Mechanisms.pdf"), a muted meta line "CS-632 · Ayesha Khan (teacher) · 05 Oct 2026, 9:20 AM", and a status pill on the right. Pill colours: indexed green (#DDF5EC/#11845B), processing lavender (#E2E4F7/accent), pending amber (#FCEFD8/#A0650B), failed red (#FCE4E6/#D63A4A). When the list is empty, show the muted text "Nothing has been uploaded yet."
- Right section card, titled "Quick links": five list rows, each with a 40px tone tile, a title, a muted subtitle and a chevron. Users: "Students, teachers and admins" (indigo). Courses: "Offerings, sections and teachers" (cyan). Sessions: "Semesters and the active term" (teal). Materials: "Every upload and its status" (amber). Exam coverage: "Common topics per course" (green).

States: while loading, show four grey pulsing rounded blocks (96, 110, 110 and 220px tall). On error, show a centred card with the title "Couldn't load the overview", the error message in muted text, and a primary "Try again" button with a RefreshCw icon.
```

### Admin Users
**Route:** `/admin/users?role=student|teacher|admin` · **Role:** Admin · **Source:** `components/screens/admin/AdminUsersScreen.jsx`

```text
Design the "Users" management screen for the CurioCortex admin panel. Use the admin shell with "Users" active: a 248px canvas sidebar on desktop and a white bottom tab bar on mobile. Design system: Inter; canvas #EEF0F8; ink #1B1D4A; primary #2F3192; accent #3A3DAE; muted #8A8FA6; borders #E2E5F0. Cards are white, radius 16, with a 1px #E6E8F2 border and a soft shadow. Icons from lucide-react.

Header: ShieldCheck icon, H1 "Users", subtitle "Create accounts, update details, suspend access and reset passwords". On the right is a primary button (40px tall, radius 12, #2F3192, hover #3A3DAE) with a Plus icon. Its label follows the selected tab: "Add student", "Add teacher" or "Add admin".

Role tabs: a segmented pill control (track #E1E4EF, 3px padding, radius 12) with "Students | Teachers | Admins". The active segment is white with semibold ink text and a tiny shadow. The selected role is kept in the URL (?role=).

Filter bar (stacked on mobile, one row from sm up): a white search field (46–50px tall, radius 14, accent Search icon, clear X button when filled) that searches as you type, with a role-specific placeholder: "Search name, email or ARID number" / "Search name, email or employee ID" / "Search name or email". Beside it, a 190px select box with the muted inline label "Status" and the options All / Active / Suspended.

Under the filters, a muted count line such as "412 students", or "Showing 50 of 412". Below that, a vertical list of user cards with 10px gaps. Each card:
- Top line: name (14.5px bold), an ID tag (radius 6, #E1E3FA bg, primary text: "2023-ARID-1259" for students, "BIIT419" for teachers, "full access" for admins), and a status pill (Active green #DDF5EC/#11845B, Suspended red #FCE4E6/#D63A4A).
- The email in muted text.
- A meta line: "Computer Science · Semester 5 · Section A · Last login: 05 Oct 2026, 9:20 AM". For teachers, the designation ("Lecturer") replaces the semester; when the user has never signed in, it reads "Last login: Never".
- Small 32px action buttons, right-aligned on desktop and wrapping under the details on mobile: "Edit" (Pencil, white outline), "Reset password" (KeyRound, white outline), and "Suspend" (Ban, red text with a pale red hover). For a suspended user, the last button becomes "Activate" (BadgeCheck, accent text).

Add/Edit modal: a centred dialog, max 480px, radius 18 (a bottom sheet on mobile), dim navy backdrop, header with title and a close X, footer with "Cancel" (secondary) and a primary submit. Titles are "Add student" / "Edit student" (and the same for teacher and admin). Fields (label above, 46–50px inputs, radius 14):
- Full name; Email.
- Student: "ARID number" (placeholder 2023-ARID-1259; when editing, shown as read-only text), Department select ("No department" + list), a two-column Semester select (Semester 1–12) + Section (placeholder "A").
- Teacher: "Employee ID" (placeholder BIIT419; read-only on edit), Department, "Designation (optional)" (placeholder Lecturer).
- Admin: name and email only.
- On create only: "Password (optional)", placeholder "Leave empty to use the default", with the hint "If empty, the account gets the default password Curio@123."
Submit reads "Create student" or "Save changes", and "Saving…" while busy. Validation errors appear as an inline red banner, e.g. "Enter the ARID number in the format 2023-ARID-1259."

After a successful create, the modal shows "Account created": a green success banner "Sara Ahmed can now sign in with sara@biit.edu.pk", plus a canvas box "Temporary password (share it with the user)" with the password in large mono bold text, and a "Done" button.

Reset password modal: the text "Set a new password for Sara Ahmed (sara@biit.edu.pk).", an input "New password (optional)" with the placeholder "Leave empty to use Curio@123", and the buttons Cancel / "Reset password". On success it shows a green banner and the new password in a mono box.

States: four 84px pulse skeletons while loading. The error card reads "Couldn't load users" with "Try again". Empty states use a Users icon tile: "No students yet / Add the first student to get started." or, when filtering, "No matching users / Try a different search or status filter." While refetching, the list fades to 60% opacity. Action errors appear as a dismissible red banner above the list.
```

### Admin Courses
**Route:** `/admin/courses` · **Role:** Admin · **Source:** `components/screens/admin/AdminCoursesScreen.jsx`

```text
Design the "Courses" screen for the CurioCortex admin panel. It manages the course catalogue, its offerings (department + semester) in the active session, and the sections under each offering with an assigned teacher. Use the admin shell with "Courses" active: a 248px canvas sidebar on desktop and a white bottom tab bar on mobile. Design system: Inter; canvas #EEF0F8; ink #1B1D4A; primary #2F3192; accent #3A3DAE; muted #8A8FA6. Cards are white, radius 16, with a #E6E8F2 border and a soft shadow. Icons from lucide-react.

Header: ShieldCheck icon, H1 "Courses", subtitle showing the active session, e.g. "Fall 2026 · Week 9 of 16" (fallback: "Offerings and sections of the active session"). Primary "Add course" button with a Plus icon on the right.

Banners (radius 12, 13px text):
- If no session is active, a red banner reads "No session is active, so offerings and sections can't be added." followed by an underlined "Activate a session" link.
- After a delete, a dismissible green banner: "Section B of CS-632 was deleted."

A search field (white, radius 14, accent Search icon, clear X) with the placeholder "Search course, teacher or department". It filters the list on the client.

Course list: one card per course, 12px gaps.
- Card header: an accent 12.5px bold line "CS-632 • MMAI", the course name "Multimodal AI" (16.5px bold), and a muted "Taught by Ayesha Khan, Usman Tariq". On the right, two small outline buttons: "Edit" (Pencil) and "Offering" (Plus). "Offering" is disabled when no session is active.
- If there are no offerings: the muted text "Not offered in this session yet."
- Each offering is a block separated by a thin top divider. Its heading reads "Computer Science · Semester 7" (13.5px semibold), with an accent ghost button "Add section" (Plus) on the right. If the offering has no sections: "No sections yet. Add one and assign a teacher."
- Sections sit in a two-column grid on md+ (one column on mobile). Each section is a canvas-tinted (#EEF0F8) rounded-12 row: a 34px white tile with the section letter "A" in bold primary, the teacher name (turns accent on hover), and a muted "32 students" line with a small Users icon. A chevron nudges right on hover, and the whole row links to that section's detail page. To the right sit two small ghost buttons: "Reassign" (UserCog, accent) and "Delete" (Trash2, red).

One modal (max 480px, radius 18, bottom sheet on mobile, footer Cancel + primary submit, "Saving…" while busy) with four modes:
- Add course / "Edit CS-632": "Course code" (placeholder CS-632), "Course name" (placeholder Multimodal AI). Submit "Add course" / "Save changes".
- "Offer CS-632": the note "Offer Multimodal AI to a department and semester in the active session.", a Department select ("Choose a department"), and a Semester select (Semester 1–12). Submit "Add offering".
- "Add section": the context line "CS-632 · Computer Science · Semester 7", a "Section" text field (placeholder A), and a "Teacher" select listing "Ayesha Khan (BIIT419)", with " – suspended" appended for suspended teachers. Submit "Add section".
- "Reassign section A": the context line plus "Topic coverage and materials stay with the section.", and a "New teacher" select. Submit "Reassign".
Validation errors show as an inline red banner (e.g. "Choose a teacher.").

Delete confirm dialog titled "Delete section?" with the message "Section B of CS-632 (Computer Science, semester 7) will be removed. Sections with enrolled students or uploaded materials can't be deleted." and the buttons Cancel / red "Delete" ("Working…" while busy). Server errors appear inside the dialog.

States: pulse skeletons (50/160/160/120px) while loading. The error card reads "Couldn't load courses" with a "Try again" button. Empty state (BookOpen tile): "No courses yet / Add a course, then offer it to a department and semester." When searching: "No matching courses / Nothing matches "xyz"."
```

### Admin Section detail
**Route:** `/admin/sections/[allocationId]` · **Role:** Admin · **Source:** `components/screens/admin/AdminSectionScreen.jsx`

```text
Design the section detail screen for the CurioCortex admin panel. It shows one course section (a teacher allocation) and lets the admin bulk-enrol students by ARID number and remove enrolled students. Use the admin shell with "Courses" still active in the nav: a 248px canvas sidebar on desktop and a white bottom tab bar on mobile. Design system: Inter; canvas #EEF0F8; ink #1B1D4A; primary #2F3192; accent #3A3DAE; muted #8A8FA6. Cards are white, radius 16, with a #E6E8F2 border and a soft shadow. Icons from lucide-react.

Top: a back link "← Courses" (ArrowLeft, 13px semibold accent, underline on hover). This page has no ShieldCheck header.

1. Section header card (fadeUp): a 52px indigo tile (#E4E6F8) with the big section letter "A" in bold primary. Beside it, an accent line "CS-632", an H1 "Multimodal AI" (22px bold on desktop), and the muted line "Computer Science · Semester 7 · Section A · Ayesha Khan".

2. "Enrol students" card: a label row with a UserPlus icon in accent and the bold text "Enrol students", the helper "Paste ARID numbers separated by commas or new lines, e.g. 2023-ARID-1259.", and a 4-row monospace textarea (radius 12, #E2E5F0 border, accent focus ring) with the placeholder "2023-ARID-1259 / 2023-ARID-1260, 2023-ARID-1261" on two lines. Below it, a right-aligned primary "Enrol" button with a UserPlus icon ("Enrolling…" while busy). An empty submit shows the red banner "Paste at least one ARID number."
After submitting, a result panel appears inside the card (#F7F8FC bg, bordered, radius 12, fadeIn). Its header reads "3 of 5 ARID numbers enrolled" with a "Dismiss" link. Below that are grouped lists of monospace chips (radius 6):
- "Enrolled (3)": green chips (#DDF5EC/#11845B)
- "Already in this section (1)": lavender chips (#E2E4F7/accent)
- "Already in another section of this course (0)": amber chips (#FCEFD8/#A0650B)
- "No student with this ARID number (1)": red chips (#FCE4E6/#D63A4A)
Only non-empty groups are shown. ARID numbers that weren't found stay in the textarea so they can be corrected. If nothing parsed: "No ARID numbers were found in the text."

3. Heading "Enrolled students (32)" (19px bold, with the count muted). Below it, a search field with the placeholder "Search name, ARID number or email", then a list of compact student cards. Each card has the name (14px semibold), an ARID tag (#E1E3FA bg, primary text, e.g. "2023-ARID-1259"), a status pill only when the student is not active (e.g. red "Suspended"), and the muted line "sara@biit.edu.pk · Enrolled 05 Oct 2026". On the right is a small red ghost button "Remove" with a UserMinus icon. When the filter has no matches: "No enrolled student matches "ali"."

Remove confirmation dialog (centred modal, radius 18, bottom sheet on mobile) titled "Remove student?" with the message "Sara Ahmed (2023-ARID-1259) will be removed from this section." and the buttons Cancel / red "Remove" ("Working…" while busy). Errors appear inline in the dialog.

States: pulse skeletons (110/180/72/72/72px) while loading. The error card reads "Couldn't load this section" with "Try again". When no students are enrolled, show an empty card with a Users tile: "No students enrolled yet / Use the form above to enrol students by ARID number." (the search field is hidden). Mobile: everything stacks full width, and the Remove button wraps below the details.
```

### Admin Sessions
**Route:** `/admin/sessions` · **Role:** Admin · **Source:** `components/screens/admin/AdminSessionsScreen.jsx`

```text
Design the "Sessions" screen for the CurioCortex admin panel. It lists academic sessions (semesters), lets the admin create one and choose which session is active. Use the admin shell with "Sessions" active in the 248px desktop sidebar. Sessions has no mobile bottom-tab entry, but the page itself must still be responsive. Design system: Inter; canvas #EEF0F8; ink #1B1D4A; primary #2F3192; accent #3A3DAE; muted #8A8FA6. Cards are white, radius 16, with a #E6E8F2 border and a soft shadow. Icons from lucide-react.

Header: ShieldCheck icon, H1 "Sessions", subtitle "Only the active session's courses, weeks and exams are shown to students and teachers". On the right, a primary "New session" button (Plus, 40px, radius 12, #2F3192, hover #3A3DAE). The button is hidden while the create form is open.

Inline create card (appears under the header with fadeUp, not a modal): heading "New session" (15.5px bold). Fields (label above, white 46–50px inputs, radius 14, #E2E5F0 border):
- "Name", placeholder "Fall 2026"
- Two columns from sm up: "Start date" and "End date" (date pickers)
- A checkbox, checked by default: "Make this the active session (the current one will be deactivated)"
Validation banner (red, radius 12) with messages such as "Enter the session name, e.g. Fall 2026.", "Choose the start and end dates." and "The end date must be after the start date." Right-aligned buttons: "Cancel" (white outline) and primary "Create session" ("Creating…" while busy).

Feedback banner, dismissible: green "Session Fall 2026 was created." or "Spring 2026 is now the active session.", or red on failure.

Session list, 10px gaps. Each card is a row:
- A 40px rounded-12 tile with a CalendarDays icon: green (#DDF5EC/#11845B) for the active session, indigo (#E4E6F8/accent) for others.
- Name "Fall 2026" (15px bold), an optional muted term label, and for the active session a green pill with a CircleCheck icon reading "Active".
- A muted date line: "01 Sep 2026 – 15 Jan 2027 · Week 9 of 16" (or "· 16 weeks" for inactive ones).
- Inactive rows get a small outline button "Make active" on the right ("Activating…" while busy; all buttons are disabled while one activation runs).
- The active card has a soft 2px accent ring (accent at 30% opacity).
Sample data: Fall 2026 (active), Spring 2026, Fall 2025.

States: three 84px pulse skeletons while loading. The error card reads "Couldn't load sessions" with a primary "Try again" button. Empty state (CalendarDays indigo tile): "No sessions yet / Create the first session (semester) to start offering courses." with a primary "New session" button. Mobile: cards wrap, and the action button drops under the text.
```

### Admin Materials
**Route:** `/admin/materials` · **Role:** Admin · **Source:** `components/screens/admin/AdminMaterialsScreen.jsx`

```text
Design the "Materials" moderation screen for the CurioCortex admin panel. It lists every file uploaded by teachers and students, with AI processing status, sharing visibility, open and delete actions. Use the admin shell with "Materials" active: a 248px canvas sidebar on desktop and a white 64px bottom tab bar on mobile. Design system: Inter; canvas #EEF0F8; ink #1B1D4A; primary #2F3192; accent #3A3DAE; muted #8A8FA6. Cards are white, radius 16, with a #E6E8F2 border and a soft shadow. Icons from lucide-react. Icon-tile tones: indigo #E4E6F8/#3A3DAE, cyan #DDF0F4/#1593A6, teal #DCEDED/#4E8E8C, amber #F3E7D9/#B7791F.

Header: ShieldCheck icon, H1 "Materials", subtitle "Every file uploaded by teachers and students, with its processing status". There is no create button.

Filter bar (stacked on mobile, one row from sm up): a search field (white, radius 14, accent Search icon, clear X, searches as you type) with the placeholder "Search title, course or uploader", and a 200px select with the inline muted label "Status" and the options All / Pending / Processing / Indexed / Failed.

A dismissible green banner after deleting: ""Week 6 – Attention.pdf" was deleted."

Count line (muted, 12.5px): "286 materials", with "(showing the 200 most recent)" appended at the cap.

Material cards, 10px gaps. Each card:
- Left: a 40px rounded-10 type tile. pdf and slides use FileText/Presentation on indigo; audio uses AudioLines on cyan; image uses Image on amber; images uses Images on cyan; handwritten uses NotebookPen on amber; text uses AlignLeft on teal.
- Title (14.5px semibold, wraps).
- Meta line: "CS-632 · Multimodal AI · Section A · Week 6" ("No course" or "All sections" are possible).
- Uploader line: "Ayesha Khan (teacher) · 05 Oct 2026, 9:20 AM · 2.4 MB".
- Two pills. Processing status: Indexed green #DDF5EC/#11845B, Processing lavender #E2E4F7/accent, Pending amber #FCEFD8/#A0650B, Failed red #FCE4E6/#D63A4A. Visibility: "Shared with class" green, "Awaiting teacher review" amber, "Declined" red, "Private to uploader" neutral grey #ECEDF3.
- For failed items, the error text in red under the pills (e.g. "Could not extract text from the file").
- Actions: on desktop, stacked vertically on the right; on mobile, in a row under the content indented to line up with the text. "Open" (ExternalLink, white outline, 32px, opens the file in a new tab) and "Delete" (Trash2, red text, pale red hover).

Delete confirm dialog (centred, radius 18, bottom sheet on mobile, dim navy backdrop) titled "Delete material?" with the message ""Week 6 – Attention.pdf" will be permanently deleted with its file, search index and summaries. Saved quizzes and flashcard decks stay but lose the link. This can't be undone." and the buttons Cancel / red "Delete" ("Working…"). Errors appear inside the dialog.

States: four 96px pulse skeletons while loading. The error card reads "Couldn't load materials" with "Try again". Empty state (FileStack tile): "No materials yet / Uploads from teachers and students will appear here." When filtering: "No matching materials / Try a different search or status filter." The list fades to 60% while refetching.
```

### Admin Exam coverage
**Route:** `/admin/exam?course=<id>` · **Role:** Admin · **Source:** `components/screens/admin/AdminExamScreen.jsx` (reuses `components/exam/CoverageBoard.jsx`, `components/exam/ExamToggle.jsx`)

```text
Design the "Exam coverage" screen for the CurioCortex admin panel. It is a read-only view, per course in the active session, of which lecture topics are in the mid-term or final exam: the topics every teacher of that course has taught, plus or minus teacher edits. Use the admin shell with "Exam" active: a 248px canvas sidebar on desktop and a white bottom tab bar on mobile. Design system: Inter; canvas #EEF0F8; ink #1B1D4A; primary #2F3192; accent #3A3DAE; muted #8A8FA6. Cards are white, radius 16, with a #E6E8F2 border and a soft shadow. Icons from lucide-react.

Header: ShieldCheck icon, H1 "Exam coverage", subtitle "Which topics every teacher of a course has taught, per exam".

1. Controls card:
- A "Course" select field (label above, 50px white input, radius 14) with a GraduationCap icon inside. Options look like "CS-632 · Multimodal AI" and "CS-501 · Machine Learning". The selection is kept in the URL (?course=).
- An exam switch: a segmented pill (track #E1E4EF, white active segment) with "Mid-term | Final". It defaults to the current exam period.
- A summary line: bold "Weeks 1–8", then muted " · 14 exam topics · 2 added · 1 removed · weeks set by Ayesha Khan". The added, removed and set-by parts only appear when they apply.

2. A muted line above the board: "Teachers: Ayesha Khan · Usman Tariq".

3. Coverage board: one white card divided into rows, one per lecture. Each row has a hover tint #F7F8FC and is a full-width button:
- "WK 3" (11px bold uppercase muted, fixed 42px column)
- Lecture title (14px medium, truncated), e.g. "Transformers and Self-Attention". Lectures from outside the exam weeks that were pulled in get a small green "ADDED" badge (#E4F5EC/#11845B).
- A muted count "3/4" (topics in the exam)
- An inclusion icon: CircleCheck green #11845B (all topics in), CircleAlert amber #A0650B (some in), CircleDashed grey (none)
- A ChevronDown that rotates when expanded
Expanded rows show an indented topic list. Each topic has a small green CircleCheck (in the exam, ink text) or a grey CircleDashed (not in the exam, muted text), optional "ADDED"/"REMOVED" badges (removed: #FBE7E9/#B42C3B), and for topics not common to all teachers a muted suffix like "— taught by Ayesha Khan only" or "— not marked taught yet". The admin cannot edit; there are no checkboxes.
If there are no lectures: "No lectures for weeks 1–8 yet."

Behaviour: switching course or exam keeps the old board visible at 60% opacity, non-interactive, while it reloads. If a refresh fails, a small red line shows "Couldn't refresh: <message>".

States: pulse skeletons (120/110/72/72/72px) on first load. The error card reads "Couldn't load exam coverage" with "Try again". If the active session has no courses, show an empty card with a BookOpen tile: "No courses in the active session / Offer courses in the active session to see their exam coverage." with a bold accent link "Go to courses". Mobile: the controls stack full width and lecture titles truncate.
```

