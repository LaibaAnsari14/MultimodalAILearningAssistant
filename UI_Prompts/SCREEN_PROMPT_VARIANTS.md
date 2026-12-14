# CurioCortex – Alternative Prompts for Key Screens

Two to three alternative prompts for each of the most complex screens. Each variant takes a different angle (mobile vs desktop layout, or a specific state such as empty, loading, error, validation or in-progress), and each stays faithful to the real screen. The base prompt for every screen is in [SCREEN_PROMPTS.md](SCREEN_PROMPTS.md).

## Contents

- **Part 1 – Entry flow & core student screens**
  - Home dashboard
  - Upload / Add Material
  - Material Viewer
  - Sign In
- **Part 2 – Student learning screens**
  - AI Tutor
  - Exam Prep
  - Quiz play
  - Study Flashcards
- **Part 3 – Teacher portal**
  - Upload Material
  - Material Processing
  - Teacher Exam
- **Part 4 – Admin panel**
  - Admin Users
  - Admin Courses
  - Admin Section detail

---

## Part 1 – Entry flow & core student screens

Shared tokens used in every variant: Inter font. Canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent/hover #3A3DAE, muted #8A8FA6, borders #E6E8F2/#E2E5F0. Cards are white with 16px radius, a 1px #E6E8F2 border and a very soft shadow. Primary button: 48px, 14px radius, #2F3192, white 15px semibold, hover #3A3DAE with glow, pressed scale 0.98. lucide-react icons. Subtle fade-up/scale-in entrance motion that respects reduced motion.

### Home dashboard
**Route:** `/home` · **Role:** Student · **Source:** `components/screens/HomeScreen.jsx`

#### Variant A – Mobile-first (390px phone)
```text
Design the CurioCortex student Home dashboard as a 390px-wide mobile screen. CurioCortex is an AI university learning companion. Use the canvas background #EEF0F8 with 20px side padding. Pin a white bottom tab bar (64px, top border #E6E8F2, backdrop blur) with Home, Materials, Tutor, Practice and Progress. Home is active: primary #2F3192 and semibold. The others are muted #8A8FA6, with 20px icons over 11px labels.

Top header row: a 38px white rounded-12 bordered button with a Menu icon (opens the side drawer). A 44px circular avatar with the initials "AR" (accent #3A3DAE on #E2E4F7). A muted 12.5px "Welcome, Amna" over the bold 19px ink heading "Ready to make progress?". A Bell icon button with a small red dot (unread notifications).
Under the header, a full-width 46px white rounded-14 search bar with an accent Search icon and the muted text "Search courses, notes, or topics". Tapping it opens the Search screen.

Then one column with 16px gaps:
1. Academic week card (white, 16px radius): the small uppercase muted label "ACADEMIC WEEK", the bold 21px "Week 6 of 16", a right-side pill "Fall 2026" (#E2E4F7 / accent), and the accent link "Prepare for exams" with a GraduationCap icon.
2. Navy Continue learning card (#24287A, 18px radius, deep indigo shadow): a teal pill "CONTINUE LEARNING" (#D7F8F5 / #0B8C83), "68%" in lavender #CAD0EE at the top right, the white 17.5px title "Artificial Neural Networks (ANN) — Module 08", the lavender topic "Convolutional layers & backpropagation", and a 6px bar with a #1593A6 fill at 68%.
3. Quick actions (4 columns): 42px tinted rounded-12 tiles labelled Upload (CloudUpload, #DDF0F4/#1593A6), Summary (AlignLeft, #DCEDED/#4E8E8C), Quiz (CircleHelp, #F3E7D9/#B7791F), Flashcards (Layers, #F6E2E6/#D04A5A).
4. Two stat cards side by side: "QUIZ AVG" 82% (green #13866A Trophy) and "STUDY TIME" 6h 40m (cyan Clock).
5. Recent materials card: the title "Recent materials" with the accent "View all". Rows: "Machine Learning — Module 08", "PDF · 32 pages · 2h ago" (indigo FileText tile); "Convolutional Neural Networks (CNN) — Lecture recording", "Audio · 18 min · Yesterday" (cyan AudioLines tile). Each row has a "..." button.

Show the "..." menu open on the first row: a white 12px-radius popover with the items Open, Summarize, Generate quiz, Make flashcards. Leave 88px of bottom padding above the tab bar.
```

#### Variant B – Desktop wide layout (1440px)
```text
Design the CurioCortex student Home dashboard for a 1440px desktop. CurioCortex is an AI university learning companion. On the left, a fixed 248px sidebar on canvas #EEF0F8 with a #E2E5F0 right border. It shows the brand mark (a 44px white rounded logo tile plus the bold 22px "CurioCortex") and a nav of 44px rows: Home (active: white pill, primary #2F3192 semibold text, faint shadow), Materials, Tutor, Practice, Progress (muted #8A8FA6, 20px lucide icons). No bottom tab bar.

Content area: max 1200px with 40px padding and a 36px top gap.
Header: a 42px Menu icon button, a 52px avatar "AR", a muted "Welcome, Amna" over the bold 26px "Ready to make progress?". On the right, an inline 440px search bar ("Search courses, notes, or topics", accent Search icon), then a Bell button with a red dot.

Below, a 12-column grid with 20px gaps:
- Columns 1–8, rows 1–2: a tall navy Continue learning card (#24287A, 18px radius, 28px padding). It shows the teal pill "CONTINUE LEARNING", "68%" in lavender, the large 26px white title "Artificial Neural Networks (ANN) — Module 08", the lavender 14.5px topic "Convolutional layers & backpropagation", and an 8px progress bar (#E5E7F0 track, #1593A6 fill) pinned to the bottom. It lifts slightly on hover.
- Columns 9–12, row 1: Academic week card with "ACADEMIC WEEK", "Week 6 of 16" (24px bold), the pill "Fall 2026" and the link "Prepare for exams".
- Columns 9–12, row 2: two stat cards: "QUIZ AVG" 82% (Trophy, #13866A) and "STUDY TIME" 6h 40m (Clock, #1593A6), with 26px bold values.
- Columns 1–8, row 3: Recent materials card (heading "Recent materials", accent "View all") with hoverable rows (canvas background on hover) and a "..." menu on each. Rows: "Machine Learning — Module 08" / "PDF · 32 pages · 2h ago"; "Convolutional Neural Networks (CNN) — Lecture recording" / "Audio · 18 min · Yesterday".
- Columns 9–12, row 3: Quick actions with 52px tinted rounded-14 tiles: Upload (cyan), Summary (teal), Quiz (amber), Flashcards (rose), with 12px semibold labels.
Cards fade up with staggered 60ms delays.
```

#### Variant C – Loading skeleton and load-error states
```text
Design two states of the CurioCortex student Home dashboard (AI university learning companion), shown side by side on mobile (390px) and desktop (1440px with the 248px left sidebar).

State 1 – Loading skeleton (aria-busy "Loading dashboard"). The blocks pulse in #E1E4F0 with 16px radius and mirror the real layout:
- a 44px (52px desktop) avatar circle, with two text bars beside it (96px and 224px wide)
- a 46px search-bar block, mobile only
- then the grid: a 64px block (96px desktop) for Academic week; a 150px block for Continue learning (spanning 8 columns and 2 rows on desktop); a 110px block for stats; a 150px (200px desktop) block for Recent materials; a 90px block for Quick actions.
On desktop, use the 12-column arrangement: the big block on the left (8 columns) with the small blocks stacked on the right (4 columns), and the recent block below on the left beside the quick-actions block.

State 2 – Load error: on the canvas #EEF0F8, a single centred white card (max 420px, 16px radius, #E6E8F2 border, 24px padding, 40px from the top). It holds the 15px semibold ink title "Couldn’t load your dashboard", the muted 13px error message (e.g. "Network error. Check your connection."), and a 40px primary button (#2F3192, 12px radius, white 14px semibold, hover #3A3DAE) with a RefreshCw icon reading "Try again". Retry re-fetches the dashboard. Nothing else renders (no header, no cards).

Also include a small inset of the Recent materials empty state: a white card with the heading "Recent materials", the "View all" link, and the muted text "No materials yet. Upload your first lecture to get started.", where "Upload" is a semibold accent link.
```

### Upload / Add Material
**Route:** `/upload` · **Role:** Student · **Source:** `components/screens/AddMaterialScreen.jsx`

#### Variant A – Mobile, Document type with a file chosen
```text
Design the CurioCortex "Add Material" screen at 390px mobile width. CurioCortex is an AI university learning companion. Canvas #EEF0F8, with the white bottom tab bar visible (Materials tab active in primary #2F3192).

Header: a 36px white rounded-10 back button (ArrowLeft) and the bold 20px title "Add Material".
Type picker: 5 equal columns of 46px rounded-12 tiles with 10.5px labels: Document (FileText) is selected (filled #2F3192 tile, white icon, glow, primary semibold label); Image, Handwritten (ScanLine), Voice (Mic) and Text (NotebookPen) are white with a #DCDFEC border and muted labels.
Drop zone: a 1.5px dashed accent border, #E6E7F9 fill, 16px radius, 24px padding. It holds a 48px white tile with an accent CloudUpload icon, the 19px ink prompt "Choose a document to upload", the muted 11px hint "Up to 50 MB · scanned pages supported", and one chosen file below in bold accent with a FileText icon: "Lecture_08_Neural_Networks.pdf".
Fields, 16px apart:
- "Subject": a 44px white rounded-12 select with a BookOpen icon and ChevronDown, value "Artificial Neural Networks & Deep Learning".
- "Week": the same style with a CalendarDays icon, value "Week 6 (5 Oct – 11 Oct)", and the muted hint "Final exams: 26 Dec – 31 Dec".
- "Material title": a 46px text field, auto-filled to "Lecture 08 Neural Networks".
Visibility card: the label "Visibility" and a segmented control on #E9EBF5 with "Only me" (Lock, active primary fill, white) and "Public" (Globe, muted). The note below: "Only me keeps your upload private. Public uploads must be approved by the teacher first and can be accessed by others in this course."
Primary button "Upload": full width, 50px, 14px radius, 16px bold white.
```

#### Variant B – Validation errors and Text type
```text
Design the validation-error state of the CurioCortex "Add Material" form (AI university learning companion), shown at desktop width (760px centred column, with the 248px left sidebar on canvas #EEF0F8).

The type picker row (54px tiles with 20px gaps) has "Text" (NotebookPen) selected in filled primary #2F3192. Instead of a drop zone there is an 8-row textarea (16px radius) in an error state: red-400 border, a soft red focus ring, the placeholder "Type or paste your notes", and under it the 12px red message "Add some text to upload."
The Subject select (BookOpen icon) is valid, with "Natural Language Processing" chosen.
The Week select (CalendarDays) shows the placeholder "Choose a week" with a red border and the message "Choose the week this material belongs to."
The Material title field (placeholder "e.g. Lecture 08 - Neural Networks") is empty with a red border and the message "Give your material a title."
The Visibility card shows "Public" (Globe) selected in primary; "Only me" is muted.
The 54px primary "Upload" button is at the bottom.

Also show a small inset of the Document drop zone in its error state: dashed red-400 border, red-50 tinted background, the prompt "Choose a document to upload", and below it the red text "“semester_recordings.pdf” is larger than 50.0 MB." Plus a second inset of the drag-over state: a primary border, #DCDFF7 fill and the zone scaled up slightly.
Errors clear individually as each field is fixed. Switching type clears the files and errors.
```

#### Variant C – Uploading and uploaded (success) sub-flow
```text
Design the upload-in-progress and upload-complete states of the CurioCortex "Add Material" screen (AI university learning companion) on mobile (390px). Show two frames.

Frame 1 – Uploading: the form is filled (Voice type selected with a Mic tile in filled primary #2F3192; the drop zone lists "CNN_lecture_recording.m4a" in bold accent; Subject "Artificial Neural Networks & Deep Learning"; Week "Week 6 (5 Oct – 11 Oct)"; title "CNN lecture recording"; Visibility "Only me"). Every control is disabled and dimmed (type tiles, drop zone at 70% opacity, selects, field). The 50px primary button is at 60% opacity with a spinning LoaderCircle and the text "Uploading…". Beneath it, a progress card (#E1E4EF background, 14px radius, soft shadow, fading up) shows "Uploading · 18.6 MB" in ink on the left and "42%" in accent on the right, then a 7px rounded bar with a white/70 track and a #2F3192 fill at 42%.

Frame 2 – Uploaded: the button reads "Uploaded" (still disabled). The progress card shows a green #13866A CircleCheck with the semibold green text "Uploaded · 18.6 MB", "100%" on the right, and a full green #13866A bar. Add a subtle hint that the app will move on in about 0.9 seconds to the course's Materials page, "My Uploads" tab, where the new item shows the status pill "Private" (or "Pending review" in #FCEFD8/#B7791F if Public was chosen).

Also show the failure variant as a small inset: the button is re-enabled as "Upload" with a red 13px alert above it, "Upload failed. Please try again."
```

### Material Viewer
**Route:** `/materials/[materialId]` · **Role:** Student · **Source:** `components/screens/MaterialViewerScreen.jsx`

#### Variant A – Desktop PDF opened from an AI tutor citation
```text
Design the CurioCortex Material Viewer at 1440px desktop. CurioCortex is an AI university learning companion. Show the 248px left sidebar (brand mark plus Home / Materials / Tutor / Practice / Progress, none active) on canvas #EEF0F8. The content column is max 1100px.

Header: a 40px white rounded-10 back button (ArrowLeft), the bold 24px title "ANN&DL-Wk-5-Lec-9-10-CNN", and the muted subtitle "CAI-361 · Artificial Neural Networks and Deep Learning".
Info card (white, 16px radius, #E6E8F2 border, one row): a 44px indigo type tile (#E4E6F8, FileText in #3A3DAE), the accent 14px line "Dr. Ayesha Khan · Teacher" over the muted meta "PDF · 32 pages · 05 Oct · 18.6 MB". On the right, two 38px rounded-10 buttons: an outlined "Saved" (accent text, filled Bookmark icon, #E2E5F0 border, white) and a filled primary "Open" (#2F3192, ExternalLink icon) that opens the file in a new tab.
Preview card: a white 16px-radius card holding an embedded PDF viewer 75vh tall, scrolled to page 14 (the student arrived through a tutor citation link with ?page=14). Show a realistic lecture slide about convolutional layers inside the viewer chrome.
Keep the chrome light so the document dominates. Time on this page counts toward study time (no visible UI for that).
```

#### Variant B – Mobile: images gallery and audio recording
```text
Design two mobile (390px) frames of the CurioCortex Material Viewer (AI university learning companion), with canvas #EEF0F8 and the white bottom tab bar.

Frame 1 – Image material: a back button and the title "CNN architecture diagrams", with the subtitle "CAI-361 · Artificial Neural Networks and Deep Learning". Info card: a cyan tile (#DDF0F4, Images icon in #1593A6), "Dr. Ayesha Khan · Teacher", and the meta "Images · 6 files · 03 Oct". The buttons wrap onto a second line: outlined "Bookmark" (empty Bookmark icon, accent) and filled primary "Open". Preview card: a 1-column gallery with 12px padding of tall diagram images, each in a rounded-10 bordered frame that opens the full image in a new tab.

Frame 2 – Audio material: the title "Lecture 6 recording". Info card: a cyan AudioLines tile, "Dr. Ayesha Khan · Teacher", the meta "Audio · 48:12 · 21 Sep". Buttons: "Bookmark" and "Open". Preview card: 24px padding with a full-width native audio player.

Also show a small inset for a Word/PowerPoint file: the info card has an extra outlined "Open" (ExternalLink) plus a filled primary "Download" (Download icon). The preview area shows a white overlay with a spinning accent LoaderCircle and the muted text "Preparing preview…" while the server's PDF preview loads.
```

#### Variant C – Processing banner, loading, error and unsupported states
```text
Design four states of the CurioCortex Material Viewer (AI university learning companion) at tablet width (768px), on canvas #EEF0F8, using white 16px-radius cards with #E6E8F2 borders.

1. Loading: the header shows the back button and the placeholder title "Material". Below it, one large pulsing #E1E4F0 block, 70vh tall with 16px radius (aria-busy).
2. Still processing: the normal header and info card ("My uploads" item: uploader "Me", meta "PDF · 12 pages · 02 Oct · 2.4 MB", "Bookmark" and "Open" buttons). Below them, a 12px-radius amber strip (#FCEFD8) with 12.5px ink text: "This material is still being processed for AI features (tutor, summaries, quizzes)." The PDF preview still renders below.
   Inset: the failed variant of the strip reads "Processing failed: Could not extract text from the scanned pages."
3. Error: the header plus a centred white card (max 420px) with "Couldn’t open this material", a muted message, and a 40px primary "Try again" button with a RefreshCw icon.
4. Unsupported file: the info card with a filled primary "Download" button (Download icon). The preview card shows centred muted 14px text with 32px padding: "This file type can’t be previewed in the browser — use **Download** to open it."
```

### Sign In
**Route:** `/sign-in` · **Role:** Student · **Source:** `components/screens/SignInScreen.jsx`

#### Variant A – Desktop centred layout
```text
Design the CurioCortex sign-in screen at 1440×900 desktop. CurioCortex is an AI university learning companion. The whole viewport is canvas #EEF0F8. There is no sidebar and no illustration: a single 420px column centred both vertically and horizontally.
Content: a centred 96px white logo tile (22px radius, indigo-tinted shadow, tilts slightly on hover), then the left-aligned bold 34px ink headline "Welcome back", then the muted 16px subtitle "Continue with your university learning companion."
Form, 32px below:
- Label "ARID Email" (13px medium). A 50px white input with 14px radius, a #E2E5F0 border and a muted User icon, placeholder "2023-arid-1259@biit.edu.pk".
- Label "Password". The same input style with a Lock icon, placeholder "••••••••••" and a trailing Eye toggle.
- A right-aligned bold 13px accent link "Forgot password?".
- A full-width 52px primary button (#2F3192, 14px radius, white semibold) with an ArrowRight icon and the text "Sign in". It shows a hover state: #3A3DAE with a glow, and the arrow shifted right.
Show the email field in focus: accent #3A3DAE border, a soft 3px accent ring and an accent icon. The elements fade up in sequence. Generous whitespace, calm and academic.
```

#### Variant B – Validation, server error and submitting states (mobile)
```text
Design three mobile (390px) frames of the CurioCortex sign-in screen (AI university learning companion) on canvas #EEF0F8. The column is 342px wide, with an 84px logo tile, the 28px bold "Welcome back" and the muted subtitle "Continue with your university learning companion.".

Frame 1 – Field validation: the ARID Email input contains "amna@biit" with a red-400 border and a red User icon, and below it the 12px red text "Enter a valid email or ARID number." The Password input is empty with a red border, a red Lock icon and the message "Enter your password." The "Forgot password?" link and the primary "Sign in" button (ArrowRight) are unchanged.

Frame 2 – Server error: both fields are valid ("2023-arid-1259@biit.edu.pk" and a masked password). Above the button, a 13px red alert line: "Incorrect email or password." (the generic fallback is "Sign in failed. Please try again."). Typing in any field clears the alert.

Frame 3 – Submitting: the primary button is at 60% opacity and disabled, with a spinning LoaderCircle and the text "Signing in...". It stays in this state while redirecting by role (student to /home).

Field inputs are 46px tall with 14px radius and white backgrounds. The Password field has an Eye/EyeOff show-hide toggle; show it toggled to visible in one frame.
```

---

## Part 2 – Student learning screens

Shared tokens used in every variant: Inter font; canvas #EEF0F8; ink #1B1D4A; primary #2F3192; accent/hover #3A3DAE; muted #8A8FA6; borders #E6E8F2/#E2E5F0; white cards with 16–18px radius, a 1px border and a very soft navy shadow; lucide-react icons; subtle fadeUp/fadeIn/scaleIn motion that respects reduced motion. Mobile has a fixed white 64px bottom tab bar (Home, Materials, Tutor, Practice, Progress; the active tab is primary with a dot). Desktop (lg+) has a fixed 248px left sidebar with the CurioCortex logo and the same sections.

---

### AI Tutor
**Route:** `/tutor` · **Role:** Student · **Source:** `components/screens/TutorScreen.jsx`

#### Variant A – Mobile chat answering with page citations
```text
Design a 390px-wide mobile screen of the CurioCortex "AI Tutor" in the middle of an English conversation. CurioCortex is a university learning companion that answers questions from the student's own lecture materials.

Use canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, Inter font and lucide icons. A fixed white 64px bottom tab bar sits at the bottom (Home, Materials, Tutor [active, primary + dot], Practice, Progress).

Top: "AI Tutor" (22px bold) with the muted subtitle "Artificial Neural Networks and Deep Learning". On the right are two 40px icon buttons in primary: Plus ("New chat") and History.
Below: a wrapping row of 34px white pill dropdowns with #E2E5F0 borders and accent icons: BookOpen "ANN&DL" (semibold), Presentation "Wk 6 · Neural Networks" (semibold), Layers "Backpropagation" (semibold), and Users "Student uploads: off" (muted text). Each pill has a small ChevronDown.

Conversation:
1. A right-aligned user bubble in primary #2F3192 with white 14px text, 16px radius and a 6px bottom-right corner: "Why do we need the chain rule in backpropagation?"
2. The assistant answer as a white card (18px radius, soft shadow, 16px padding): the heading "Here’s what your material says" (18.5px), then a paragraph (15.5px/24px, ink at 90%) explaining that the loss depends on each weight through the layers, so gradients are multiplied backwards layer by layer. Next, a formula box (#E4E6F8 background, 12px radius) with monospace bold accent "∂L/∂w = ∂L/∂a · ∂a/∂z · ∂z/∂w" and a muted 11px legend. Then two cyan citation pills (#D9F1F4 background, #1593A6 semibold 11px, BookOpenText icon, monospace label) that wrap: "ANN&DL-Wk-6-Neural Networks · pp. 11–12" and "Lecture 08 — Neural Networks · p. 15". Tapping a pill opens that material at that page.
3. A separate figure card below: on the left, a diagram thumbnail at 44% width with 8px radius; on the right, a cyan uppercase tag pill ("DIAGRAM"), a 13px caption "Error flowing backward from output to input layer" and a monospace accent source link "Lecture 08 — Neural Networks · p. 15".

Composer, sticky just above the tab bar on a gradient that fades to the canvas: a white box with 18px radius and a soft shadow. Inside, left to right: three 32px round primary icon buttons (Plus, Camera, Mic), a textarea with the placeholder "Ask about your material — English or Roman Urdu", and a 36px primary send button with 10px radius and an ArrowUp icon (dimmed at 50% while empty).
```

#### Variant B – Desktop with the conversation history panel open
```text
Design a 1440px desktop view of the CurioCortex "AI Tutor" with the History slide-over open. CurioCortex is a university learning companion; the tutor chats about course materials and saves conversations.

Tokens: canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, Inter font, lucide icons. On the left is the fixed 248px white sidebar with the CurioCortex logo and nav items (Home, Materials, Tutor active, Practice, Progress).

Background page, centred at max 860px: the header "AI Tutor" (26px bold) with "Natural Language Processing" muted below, and the Plus/History icon buttons in primary. Below that, the scope pills ("NLP", "All lectures"), then a short visible conversation and the sticky composer at the bottom ("Ask about your material — English or Roman Urdu", with Plus/Camera/Mic and a 40px primary send button).

Overlay: the whole page is dimmed with #1B1D4A at 35%. A 360px white panel slides in from the right edge (full height, shadow-2xl, 300ms ease-out). Panel contents:
• Header: "History" (18px bold) and a 36px X close button (muted; canvas background on hover).
• A full-width 42px primary button with 12px radius: Plus + "New chat".
• A 40px search field with 12px radius and a canvas background, a Search icon and the placeholder "Search conversations". It filters by title, course or scope.
• Conversations grouped by day, each group with an 11px uppercase muted label: "TODAY", "YESTERDAY", "8 DEC". Each item is a 12px-radius row with a 13.5px title (truncated) and an 11.5px muted line joining course, scope and relative time, e.g. "Chain rule in backpropagation" / "Artificial Neural Networks and Deep Learning · Backpropagation · 2h ago"; "Word embeddings vs one-hot" / "Natural Language Processing · Wk 4 · Word embeddings · Yesterday". The active conversation has a canvas #EEF0F8 background and a semibold primary title. On desktop a 32px Trash2 delete button appears on hover at the right of each row and turns red on hover. Deleting asks for confirmation: "Delete “…”? This can’t be undone."
Also show, as small inset frames, the panel's other states: four pulsing 58px skeleton rows (loading); a centred MessageSquare icon with "No conversations yet. Ask the tutor something to get started." (empty) or "No conversations match your search."; and red "Couldn’t load your history." with a primary "Try again" link (error).
Escape or a click on the backdrop closes the panel.
```

#### Variant C – Roman Urdu question answered in Urdu, plus voice recording
```text
Design a mobile (390px) CurioCortex "AI Tutor" screen showing a bilingual answer to a Roman Urdu question, with the composer in its voice-recording state. CurioCortex is a university learning companion for Pakistani students that supports English, Roman Urdu and Urdu.

Tokens: canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, Inter font (plus an Urdu Nastaliq/Naskh fallback for RTL text), lucide icons, and the 64px white bottom tab bar with Tutor active.

Header: "AI Tutor" with "Artificial Neural Networks and Deep Learning" below; scope pills "ANN&DL" and "All lectures".

1. User bubble (primary, white text, right-aligned): "gradient descent kya hota hai?"
2. Assistant answer card (white, 18px radius), with blocks in this order:
   • Translation line (11.5px muted, accent Languages icon): "Asked in **Roman Urdu** · searched your notes as: “What is gradient descent?”"
   • Heading in Urdu script, right-aligned, dir=rtl, 18.5px with tall line-height (34px).
   • Urdu paragraph, right-aligned, 17px/32px.
   • A formula box (#E4E6F8) with monospace accent "w ← w − η∇L(w)".
   • An English definition box (#F1F2FC background, #DCDFF5 border, 12px radius) with a Quote icon and a bold 11px uppercase accent label "ENGLISH DEFINITION — FROM YOUR NOTES", followed by 14px English text.
   • An exam answer box (#EEF7EE background, #CFE8CF border) with a GraduationCap icon and a bold uppercase green #2D7A3A label "HOW TO ANSWER THIS IN A QUIZ OR EXAM", followed by 2–4 short English sentences.
   • A cyan citation pill: "Lecture 08 — Neural Networks · p. 16".
   Optional alternative to show as a second, smaller card: a related-but-not-in-notes answer that ends with an amber notice (#FFF6E5, #F5DFB3 border, #8A5A00 text, Info icon) reading in Roman Urdu "Yeh maloomat aap ke upload kiye gaye notes mein maujood nahi. Upar di gayi wazahat aam maloomat hai — isay apne lectures se mila lein ya apne teacher se poochein."
3. Composer in recording mode: Plus and Camera stay primary, but the mic button becomes a red pulsing 32px circle (red-50 background, red-500) holding a filled Square stop icon (aria "Stop recording"). The textarea is replaced by red 14px text "Recording… 0:07" that counts up. The send button is disabled while recording. After stopping, the voice note appears as a chip above the input (FileText icon, "voice-question.webm", X to remove), and the student taps send. Under the composer, show a red 12px error variant: "Microphone access was blocked. Allow it in your browser to record a question."
```

---

### Exam Prep
**Route:** `/exam-prep` · **Role:** Student · **Source:** `components/screens/ExamPrepScreen.jsx`

#### Variant A – Mobile: choosing week materials and generating
```text
Design a 390px mobile screen of CurioCortex "Exam Preparation" focused on the material picker and the generate actions. CurioCortex is a university learning companion; teachers define which weeks each exam covers, and students generate exam study aids from the ticked materials.

Tokens: canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, white cards with a #E6E8F2 border, Inter, lucide icons, and the fixed 64px white bottom tab bar.

Top: a 36px white back button (10px radius, ArrowLeft) and the title "Exam Preparation" (20px bold).
Controls (wrapping): a segmented control on a #E1E4EF track with 12px radius: "NLP | ANN&DL | OS" (ANN&DL active: white, semibold, tiny shadow). Next to or below it, a second segmented control "Mid-term | Final" (Mid-term active).
Line: bold "Weeks 1–8" + muted " · 14 topics in this exam".

Section "Choose week materials" (15px bold) with the muted note "The summary, quiz and flashcards are made from every material you tick." Then the 12.5px row: muted "4 of 5 selected", accent link "All lectures", accent link "Clear".
Week boxes (white, 14px radius, bordered, 10px gap):
• "Week 1" header bar (#F4F5FB, bold 13px) with an 18px primary-filled checkbox and a muted "1/1" on the right. Row: a ticked checkbox, an indigo FileText tile, semibold "Lecture 1 — Introduction to Neural Networks", muted "Dr. Sana Malik".
• "Week 2" header with a partial (minus) checkbox and "1/2". Rows: ticked, indigo Presentation tile, "ANN&DL-Wk-2 Perceptron slides" / "You"; unticked, amber NotebookPen tile, "My handwritten notes wk2" / a lock icon + "Student upload · Yours, private".
• "Week 3": ticked, cyan AudioLines tile, "Lecture 3 recording" / "Dr. Sana Malik"; plus a dimmed row (60% opacity) "Lecture 3 slides" / "Dr. Sana Malik · Still processing" that cannot be ticked.
Tapping a week header ticks or unticks the whole week; tapping a row toggles that item.

Actions (wrapping row of 42px buttons, 12px radius, 14px semibold): a primary "Exam summary" (FileText), an indigo-tint #E4E6F8 "Exam quiz" (ListChecks) with accent text, and an indigo-tint "Flashcards" (Layers). Show "Exam quiz" in its busy state: a spinning Loader2 replaces its icon, all three buttons are at 50% opacity, and below them the muted hint reads "This can take a minute or two." Include a small inset showing the empty-selection hint "Tick at least one material to generate from (0 selected)." with all buttons disabled.
```

#### Variant B – Desktop: Topics tab with the coverage board
```text
Design a 1440px desktop screen of CurioCortex "Exam Preparation" showing the "Topics" tab, a week-by-week board of which lecture topics are in the exam. CurioCortex is a university learning companion; by default the exam covers the topics every teacher has taught in the exam weeks, adjusted by topics teachers added or removed.

Tokens: canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, Inter, lucide icons. On the left is the fixed 248px white sidebar with the logo. Content is centred at max 900px.

Top: the back button and "Exam Preparation" (24px bold). Controls: the segmented course tabs "NLP | ANN&DL | OS | AP | HCI&CG" (ANN&DL active) and "Mid-term | Final" (Final active). Line: bold "Weeks 9–17" + muted " · 18 topics in this exam".
Condensed above the tabs: the "Choose week materials" picker, collapsed to two week boxes (bordered white, header bar #F4F5FB), and the action row (primary "Exam summary"; indigo-tint "Exam quiz" and "Flashcards").

Main focus: segmented tabs "My lectures | All teachers | Topics | Saved (3)" with Topics active. Below, one white card with 16px radius and rows divided by #EEF0F6 lines; each row tints #F7F8FC on hover. Each row: a 42px-wide muted bold uppercase "WK 9", the 14px medium lecture title, a muted 12px "included/total" count, a status icon, and a ChevronDown that rotates when expanded.
• "WK 9 Convolutional Neural Networks" 3/3, green CircleCheck (#11845B) – "All topics are in the exam".
• "WK 10 Pooling and Padding" 1/2, amber CircleAlert (#A0650B) – expanded. The nested list is indented about 70px: "Max pooling" with a small green check; "Strided convolutions" with a grey CircleDashed and muted text, plus a red #FBE7E9/#B42C3B "REMOVED" badge (10.5px bold uppercase, rounded).
• "WK 11 Recurrent Neural Networks" 0/2, grey CircleDashed – "Not in the exam".
• "WK 6 Regularization" with a green #E4F5EC/#11845B "ADDED" badge next to the title (a topic from outside the exam weeks that teachers added), 1/3, amber icon.
Empty-state text to support: "No lectures for weeks 9–17 yet."
The student cannot edit anything here; it is view-only, with expand and collapse.
```

#### Variant C – Saved tab and loading/error states
```text
Design the CurioCortex "Exam Preparation" screen in two frames, a 390px mobile and a 1280px desktop, showing the "Saved" tab plus the screen's loading and error states. CurioCortex is a university learning companion that saves the exam summaries, quizzes and flashcard decks a student generates for each exam.

Tokens: canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, white 12px-radius rows with a #E6E8F2 border, Inter, lucide icons. Mobile has the 64px bottom tab bar; desktop has the 248px sidebar.

Main frame: header "Exam Preparation"; course tabs "NLP | ANN&DL | OS"; "Mid-term | Final"; "Weeks 1–8 · 14 topics in this exam". Show a collapsed material picker and the action buttons (primary "Exam summary"; indigo-tint "Exam quiz" and "Flashcards"). Then the segmented tabs "My lectures | All teachers | Topics | Saved (4)" with Saved active (the Saved tab only exists when something has been saved). The list is one column on mobile and two on desktop. Rows have a 14px gap between the icon and the text, with hover shadows:
• FileText accent icon – "Exam summary" (14px semibold) – muted date "12 Dec" on the right. Opens the exam summary.
• Layers icon – "Flashcards · 15 cards" – "11 Dec". Opens the study deck.
• ListChecks icon – "ANN&DL Mid-term Quiz" (truncated) – accent semibold "8/10" on the right (finished; opens the results).
• ListChecks icon – "ANN&DL Mid-term Quiz" – accent semibold "Continue" (unfinished; resumes the quiz).
Also include small frames of the "My lectures" tab rows: an indigo type icon tile, bold "Lecture 4 — Activation Functions", muted "Week 4" (All teachers adds " · Dr. Sana Malik"), and a primary ChevronRight.

Secondary frames:
1. Loading: under the header, four pulsing #E1E4F0 skeleton bars with 14px radius (36, 24, 42 and 200px tall).
2. Error: a centred white card (max 420px, 16px radius) with "Couldn’t load exam preparation" in 15px semibold, the muted error message, and a 40px primary "Try again" button with a RefreshCw icon.
3. Action error: red #D63A4A 12.5px text under the generate buttons, showing the server message.
```

---

### Quiz play
**Route:** `/practice/quiz/[id]` · **Role:** Student · **Source:** `components/screens/QuizScreen.jsx`

#### Variant A – Mobile, answer selected mid-quiz
```text
Design a 390px mobile screen of a CurioCortex adaptive quiz in progress, with an answer selected. CurioCortex is a university learning companion that generates quizzes from lecture notes; difficulty adapts after each answer.

Tokens: canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E2E5F0, selected tint #E1E3FA, Inter, lucide icons, and the 64px white bottom tab bar.

Header: a 36px white back button (10px radius, ArrowLeft), the title "Neural Network Quiz" (20px bold) and the muted subtitle "Adaptive difficulty · Hard".
Meta row (11.5px uppercase, tracking-wide): "QUESTION 4 OF 10" in primary on the left; monospace "05:28" in ink on the right.
Progress bar: 7px, #DCDFEC track, primary fill at 40%, rounded.
Topic chip: "VANISHING GRADIENTS" (6px radius, #E1E3FA background, primary bold 10.5px).
Question (23px/30px regular ink): "Which activation is most associated with vanishing gradients in deep networks?"
Options (full-width, 14px radius, 10px gap), each with a 26px letter tile:
A "ReLU" – white, #E2E5F0 border, canvas letter tile with muted letter.
B "Leaky ReLU" – same.
C "Sigmoid" – SELECTED: #E1E3FA background, 2px primary border, primary letter tile with a white "C", and a primary Check on the right.
D "Linear" – unselected.
Helper (11.5px muted): "You can change your answer before continuing."
Sticky footer above the tab bar on a canvas gradient: a full-width 48px primary button with 14px radius and white 15px semibold text, ArrowRight icon, "Next question". Hover #3A3DAE with a glow; press scale 0.98.
No correct/incorrect feedback is shown here; answers are reviewed after the quiz. Keyboard hints for desktop: A–D or 1–4 selects, Enter continues.
```

#### Variant B – Desktop, last question with the timer running low
```text
Design a 1440px desktop screen of a CurioCortex quiz on its final question with less than a minute left. CurioCortex is a university learning companion; the quiz finishes automatically when the timer hits zero.

Tokens: canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, Inter, lucide icons. Fixed 248px white left sidebar with the logo and Practice active. Content column centred at max 760px.

Header: a 40px white back button, the title "Regularization & overfitting Quiz" (24px bold) and the muted subtitle "Adaptive difficulty · Medium".
Meta row (12.5px uppercase): "QUESTION 10 OF 10" in primary on the left; on the right a monospace "00:42" in red-500 semibold (the warning colour in the last 60 seconds).
Progress bar 100% filled in primary.
Topic chip "GRADIENT DESCENT". Question (28px/36px): "Gradient descent moves the weights in which direction?"
Options with 14px vertical padding and 15.5px text: A "Along the gradient", B "Opposite to the gradient" (selected: #E1E3FA background, 2px primary border, primary letter tile, Check), C "In a random direction", D "Perpendicular to the gradient".
Helper: "You can change your answer before continuing."
Sticky bottom button (52px, full column width, primary): ArrowRight + "Finish quiz". Show a second small frame of the same button in the submitting state: a spinning LoaderCircle, disabled.
Also include two small state frames:
1. Loading skeleton: a thin 12px bar, an 80px block and four 52px option blocks, all pulsing #E1E4F0 with 14px radius.
2. Error: the header "Quiz" and a centred white card (16px radius) "Couldn’t load this quiz" with the muted error message and no retry button.
Finishing replaces the page with the "Quiz complete" results screen.
```

---

### Study Flashcards
**Route:** `/practice/flashcards/[deckId]` · **Role:** Student · **Source:** `components/screens/StudyFlashcardsScreen.jsx`

#### Variant A – Mobile, front of the card (answer hidden)
```text
Design a 390px mobile CurioCortex "Study flashcards" screen showing a card before it is flipped. CurioCortex is a university learning companion that turns lecture notes into revision flashcards.

Tokens: canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E2E5F0, Inter, lucide icons, and the 64px white bottom tab bar.

Header: a 36px white back button (ArrowLeft, 10px radius), "Study flashcards" (20px bold) and the muted subtitle "Lecture 08 — Neural Networks".
Progress: uppercase primary 11.5px "CARD 1 OF 15", then a 7px #DCDFEC bar with a primary fill at 1/15.
Flashcard: a full-width button card at least 380px tall, white, 22px radius, 2px #2F3192 border and a deep soft navy shadow (0 18px 40px -24px). It scales in on appear. Centred content in a column:
• A pill at the top (#E1E3FA background, primary bold 10.5px uppercase, RefreshCw icon): "FRONT · TAP TO FLIP".
• Question (22px/29px regular ink): "What is a neural network?"
• A thin #E2E5F0 horizontal divider sitting in the vertical middle of the card.
• The lower half is empty, because the answer area is invisible until the card is tapped.
Below the card: a left-aligned two-button grid (max 360px) of 46px white bordered buttons with 12px radius and primary 14.5px semibold text: "Previous" with ArrowLeft (disabled at 50% opacity on the first card) and "Next" with ArrowRight.
Further down (32px gap): a full-width 46px "Review again" button with a RotateCcw icon, rose #FCE7E8 background and red #D63A4A semibold text (hover #F9DADC).
Tap or Space flips the card; the ← and → keys navigate.
```

#### Variant B – Desktop, revealed card with source citation
```text
Design a 1440px desktop CurioCortex "Study flashcards" screen with the current card revealed. CurioCortex is a university learning companion; each flashcard cites the lecture page it came from.

Tokens: canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, Inter, lucide icons. Fixed 248px white left sidebar (logo, Practice active). Content column centred at max 720px.

Header: a 40px white back button, "Study flashcards" (24px bold) and the muted subtitle "Lecture 08 — Neural Networks".
Progress: "CARD 9 OF 16" (12.5px uppercase primary); the total is 16 because one card was re-queued with "Review again". A 7px progress bar at 9/16.
Flashcard (min 420px tall, 22px radius, 2px primary border, deep navy shadow that grows on hover, 32px horizontal padding), centred column:
• Top pill "FRONT · TAP TO FLIP" (#E1E3FA, primary, RefreshCw).
• Front text (26px/34px ink): "What is the gradient descent weight update rule?"
• A #E2E5F0 divider in the middle.
• Revealed area (it has faded in and slid up 8px over 300ms):
  – A green pill (#DDF3EC background, #13866A bold 10.5px uppercase, Eye icon): "BACK · REVEALED"
  – The answer in monospace bold primary 26px: "wₜ₊₁ = wₜ − η∇L(wₜ)"
  – An explanation in 13.5px muted, max 420px centred: "Move each weight opposite the loss gradient, scaled by learning rate η."
  – A source chip (canvas #EEF0F8 background, muted 11px, Quote icon, fully rounded): "Lecture 08 · p. 16"
Below: the "Previous" (ArrowLeft) and "Next" (ArrowRight) buttons in a 360px-wide two-column grid (46px tall, white, bordered, primary text, hover shadow). Then the full-width rose "Review again" button (#FCE7E8 / #D63A4A, RotateCcw icon, tooltip "Show this card again at the end of the deck").
Add three small state frames: loading (one 420px pulsing #E1E4F0 block with 22px radius); "Couldn’t load this deck" error card with the message and a primary "Try again" button with a RefreshCw icon; and "This deck is empty" with "Generate a new deck with more categories selected." (no button). Also include a frame of the last card, where "Next" is disabled with a #F3F4F9 background and muted text.
```

---

## Part 3 – Teacher portal

---

### Upload Material
**Route:** `/teacher/upload` · **Role:** Teacher · **Source:** `components/screens/teacher/TeacherUploadScreen.jsx`

#### Variant A – Mobile, empty form (390px)
```text
Design a 390px-wide mobile screen for "Upload Material" in the CurioCortex teacher portal (an AI learning assistant where teachers upload weekly lecture files that the AI processes). Inter font, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, borders #E2E5F0. White cards with a 16px radius and a soft shadow. lucide-react icons.

Show the screen in its untouched state:
- Header: a white 36px back button (ArrowLeft) and the bold 20px title "Upload Material".
- One white card containing:
  - a full-width course select showing "CS-632 - Artificial Intelligence" (44px, radius 12, ChevronDown)
  - a thin divider, then wrapped pill chips: "Section A", "Section B", and "All Sections (Broadcast)". The broadcast chip is selected (primary bg, white text); the others are #E1E4EF with ink text.
  - fields stacked on mobile: "Week" (CalendarDays icon, placeholder "Choose a week") with the muted hint "Final exams: 26 Dec – 31 Dec" under it, then "Title" with the placeholder "e.g. Wk03 Supervised Learning".
- A dashed drop zone (1.5px dashed accent/70 border, bg #EEF0FB, radius 16) with a centered 34px FileUp icon and "Tap to browse or drop lecture slides (PDF, Audio, PPTX)".
- Pinned above a white 64px bottom tab bar (Dashboard, Tracker, Uploads, Exam, Profile, with Uploads active in primary and a dot above it), over a canvas-to-transparent gradient: a full-width 50px primary button, radius 14, with a mint #7FE3DA Sparkles icon and "Upload & Process Material".
Leave generous space between the card and the drop zone. There is no sidebar on mobile.
```

#### Variant B – Desktop, file chosen with validation error
```text
Design the desktop (1440px) "Upload Material" screen of the CurioCortex teacher portal. Inter, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, white 16px-radius cards.

On the left, a fixed 248px sidebar on the canvas colour: the CurioCortex logo tile and wordmark, the uppercase muted label "TEACHER", and nav rows (44px, radius 12) Dashboard, Tracker, Uploads (active: white row, primary semibold text, soft shadow), Exam and Profile, with a red #D63A4A "Log Out" row at the bottom.

Main content is a centered 760px column:
- Back button and the 24px bold title "Upload Material".
- Settings card: course select "CS-501 - Machine Learning", and a single selected section chip "Section A" (a one-section course shows no broadcast chip). Below, a two-column row (250px + flexible): the "Week" select with a red border and red "Required" text, and the "Title" field auto-filled with "Lecture 5 recording".
- Drop zone (dashed accent border, #EEF0FB) with the FileUp icon and its copy. Inside it, a white chip (radius 12, 1px border) with a green CircleCheck, "Lecture 5 recording.m4a (18.6 MB)" and a small X remove button.
- A red 13px alert line: "Choose the week this material belongs to, so it appears in the Topic Tracker."
- A sticky bottom area with the full-width 54px primary button "Upload & Process Material" (mint Sparkles icon).
Make clear that the week is the only missing field. The page should feel calm and spacious.
```

#### Variant C – Uploading in progress
```text
Design the "Upload Material" screen of the CurioCortex teacher portal in its uploading state (show mobile 390px and desktop side by side). Inter, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, white 16px-radius cards. Desktop has the 248px teacher sidebar with "Uploads" active; mobile has the 64px bottom tab bar.

Content:
- Header "Upload Material" with a back button.
- A settings card in its disabled look: course "CS-632 - Artificial Intelligence", selected chip "Section A", week "Week 3 (14 Sep – 20 Sep)", title "AI WK 3 Lec 5 6". Everything is visibly non-interactive.
- The drop zone holding the file chip "AI-WK-3-Lec-5-6.pdf (2.4 MB)" with a green check. There is no remove button while uploading.
- An upload progress card (bg #E1E4EF, radius 14, soft shadow, fading up): "Uploading · 2.4 MB" on the left, "64%" in accent on the right, and a 7px rounded white/70 track filled 64% in primary.
- The sticky primary button at 60% opacity, with a spinning LoaderCircle and the text "Uploading…".
Also show a small inset of the completed card: "Uploaded · 2.4 MB" with a green CircleCheck and the bar 100% in #13866A. After this the app moves to the processing screen.
```

---

### Material Processing
**Route:** `/teacher/materials/[materialId]` · **Role:** Teacher · **Source:** `components/screens/teacher/MaterialProcessingScreen.jsx`

#### Variant A – Mobile, processing in progress
```text
Design a 390px mobile screen "Preparing your material" for the CurioCortex teacher portal, showing an uploaded lecture moving through the AI pipeline (it auto-refreshes every 2 seconds). Inter, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, success #13866A on #DDF3EC. White 16px-radius cards. lucide-react icons. White 64px bottom tab bar with "Uploads" active.

- Header: back button, the bold title "Preparing your material" and the muted subtitle "Wk 03 (Supervised Learning)".
- Centered hero: a 116px progress ring (10px stroke, primary arc at 55% on a #E1E3FA track) with a primary Sparkles icon inside, then "55%" in large 30px text, then the muted line "Understanding concepts and examples…".
- Four stacked step cards, each with a 38px round icon, a bold title and a muted detail:
  1. "File uploaded": "2.4 MB secured". Green icon circle, green check on the right.
  2. "Text extraction & OCR": "18 pages - 4,210 words". Done, green.
  3. "Content analysis": "Identifying concepts and relationships". CURRENT: the card is tinted #E6E7F9 with a #CFD2F3 border, the icon circle is solid primary with a white BrainCircuit, and "In progress" shows in primary semibold on the right.
  4. "Searchable knowledge": "Creating semantic index". Upcoming: grey canvas circle, muted Database icon, nothing on the right.
- No action buttons yet.
```

#### Variant B – Desktop, ready for students
```text
Design the desktop (1440px) "Preparing your material" screen of the CurioCortex teacher portal in its finished state. Inter, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, success #13866A / #DDF3EC. Fixed 248px left sidebar: CurioCortex logo, "TEACHER" label, nav Dashboard, Tracker, Uploads (active white row), Exam, Profile, and a red "Log Out" at the bottom.

Centered 760px column:
- Header with back button, the title "Preparing your material" and the subtitle "Wk 03 (Supervised Learning)".
- Hero: a full 100% primary progress ring (116px) with a Sparkles icon, "100%", and the muted sentence "Ready for students — tutor, summaries and quizzes can use it now." Under it, an optional small muted note, e.g. "2 scanned pages had low OCR confidence."
- All four step cards completed (green icon circles, green check marks): "File uploaded – 2.4 MB secured", "Text extraction & OCR – 18 pages - 4,210 words", "Content analysis – Identifying concepts and relationships", "Searchable knowledge – Creating semantic index".
- A two-column action row (46px, radius 12) that fades up: "Open file" (outlined primary with ExternalLink; opens the preview in a new tab) and "Go to topic tracker" (filled primary).
```

#### Variant C – Processing failed
```text
Design the failed state of the CurioCortex teacher portal screen "Preparing your material" (mobile 390px plus desktop with the 248px teacher sidebar, "Uploads" active). Inter, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, muted #8A8FA6, danger #D63A4A.

- Header: back button, "Preparing your material", subtitle "Board notes week 4.jpg".
- Hero: a 116px progress ring drawn in red #D63A4A (on a #E1E3FA track) with a red CircleAlert icon in the centre, the percentage below in large ink text, and the muted error sentence "Could not extract any text from this image."
- Step cards: "File uploaded" completed (green circle and check). "Text extraction & OCR", "Content analysis" and "Searchable knowledge" are all neutral (grey canvas circles, muted icons), with no "In progress" marker on any of them.
- A two-column action row: "Open file" (outlined primary, ExternalLink) and "Try another upload" (filled primary #2F3192, links back to Upload Material).
Keep the tone calm, not alarming. Red appears only on the ring, its icon and nothing else.
```

---

### Teacher Exam
**Route:** `/teacher/exam` · **Role:** Teacher · **Source:** `components/screens/teacher/TeacherExamScreen.jsx`

#### Variant A – Desktop, read-only coverage with an expanded lecture
```text
Design the desktop (1440px) "Exams" screen of the CurioCortex teacher portal in view mode. Inter, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, dot grey #C8CBD8, white 16px-radius cards. Fixed 248px sidebar with "Exam" active (white row, primary text), plus Dashboard, Tracker, Uploads, Profile and a red "Log Out".

Centered 900px column:
- Top bar: GraduationCap icon, "Exams" (ink, bold 22px), and a bell button with an unread dot.
- Controls: course segmented tabs "CS-632 | CS-501 | CS-421" (#E1E4EF track, CS-632 active as a white pill) and exam tabs "Mid-term | Final" (Mid-term active).
- Line: bold "Weeks 1–8" and muted "· 14 topics in the exam · 2 added · 1 removed", then an accent "Edit weeks" link with a Pencil icon.
- Right-aligned accent link "Edit topics" with a ListChecks icon.
- Muted line "Teachers: Dr. Ayesha Khan (you) · Dr. Imran Shah". "(you)" is semibold ink.
- One white card of divided rows, with a hover tint #F7F8FC: "WK 1 · Introduction to AI · 3/3" with a green CircleCheck; "WK 2 · Search Strategies · 2/3" with an amber CircleAlert, EXPANDED with its ChevronDown rotated; "WK 4 · Adversarial Search · 0/2" with a grey CircleDashed; "WK 10 · Neural Networks · 1/1" with a green "ADDED" chip.
- The expanded Week 2 topics, indented: a green check "Uninformed search: BFS & DFS"; a green check "Heuristic search: A*" with the suffix "— taught by Dr. Imran Shah only"; a grey dashed circle "Local search" in muted text with a red "REMOVED" chip (#FBE7E9 / #B42C3B).
```

#### Variant B – Mobile, editing topics and weeks
```text
Design a 390px mobile "Exams" screen of the CurioCortex teacher portal in edit mode. Inter, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, white 16px-radius cards, with a white 64px bottom tab bar ("Exam" active).

- Top bar "Exams" with GraduationCap and bell. Below it, the course title "Artificial Intelligence" in bold (single course), then the segmented toggle "Mid-term | Final" with Final active.
- Weeks editor: the label "Weeks", two compact 34px selects "9" – "17", a small primary "Save" button, a muted "Cancel", and an accent "Reset to 9–17" link. Under it, muted "Applies to every section and teacher of this course."
- Topic editor header: a muted paragraph "Tick the topics this exam covers. By default it covers the topics of weeks 9–17 taught by every teacher. Changes apply to every section and teacher of this course.", a small spinner, an accent "Reset topics" link (RotateCcw) and a small primary "Done" button.
- Board with primary checkboxes: "Wk 9 Unsupervised Learning 2/2" (ticked), "Wk 11 Reinforcement Learning 1/3" (indeterminate, expanded to show topic checkboxes, one ticked), "Wk 12 Ethics in AI 0/1" (unticked).
- "Add from other weeks" (bold 14px), muted "Tick a lecture to add the whole week, or open it to add single topics.", and a second board: "Wk 3 Supervised Learning 0/4", "Wk 5 Knowledge Representation 0/2", each with an unticked checkbox.
Rows must stay readable at mobile width (titles truncate, counts stay right-aligned).
```

#### Variant C – Empty and loading states
```text
Design three small state frames for the CurioCortex teacher portal "Exams" screen (desktop column 900px with the 248px teacher sidebar, "Exam" active). Inter, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6.

1. Loading: the top bar "Exams" with a bell, then three rounded-14 pulse skeleton blocks in #E1E4F0, 36px, 24px and 200px tall, stacked 12px apart.
2. No lectures yet: course tabs "CS-421" active and "Mid-term" active, the line "Weeks 1–8 · 0 topics in the exam" with "Edit weeks", the right-aligned "Edit topics" link, the muted teacher line "Teachers: Dr. Ayesha Khan (you)", and the muted text "No lectures for weeks 1–8 yet." where the board would be.
3. Error: a centered white card (max 420px, radius 16) with the semibold title "Couldn’t load exams", a muted message "Network error. Check your connection.", and a primary 40px "Try again" button with a RefreshCw icon.
Also include a tiny fourth frame: centered muted text "No courses are allocated to you yet."
```

---

## Part 4 – Admin panel

Shared design tokens are repeated in every prompt so each one stands on its own: Inter; canvas #EEF0F8; ink #1B1D4A; primary #2F3192; accent #3A3DAE; muted #8A8FA6; borders #E6E8F2/#E2E5F0; white cards with radius 16 and a soft shadow; lucide-react icons. In the real app, lists are stacked cards rather than HTML tables. The "table" variants below are alternative presentations of exactly the same fields and actions.

### Admin Users
**Route:** `/admin/users?role=student|teacher|admin` · **Role:** Admin · **Source:** `components/screens/admin/AdminUsersScreen.jsx`

#### Variant A – Desktop dense list
```text
Design a desktop (1440px) version of the CurioCortex admin "Users" screen. Place it inside the admin shell: a fixed 248px left sidebar on the #EEF0F8 canvas with the "CurioCortex" logo, an uppercase "ADMIN" label, nav rows Overview / Users (active: white pill, primary #2F3192 text, soft shadow) / Courses / Sessions / Materials / Exam, and a red #D63A4A "Log Out" row at the bottom. Content is centred, max 1000px. Use Inter, ink #1B1D4A, muted #8A8FA6, accent #3A3DAE.

Header row: ShieldCheck icon in primary, H1 "Users" (24px bold), subtitle "Create accounts, update details, suspend access and reset passwords", and on the right a primary button "+ Add student" (40px, radius 12).
Below it, a segmented control "Students | Teachers | Admins" (track #E1E4EF, white active pill), then one row holding a 50px search field ("Search name, email or ARID number", accent Search icon) and a 190px "Status: All" select (All / Active / Suspended).
A muted count line reads "412 students".

Show the list as full-width white cards (radius 16, 1px #E6E8F2 border), each a single horizontal row. On the left: the bold name, an ARID tag "2023-ARID-1259" (#E1E3FA bg, primary text, radius 6) and a status pill (Active #DDF5EC/#11845B or Suspended #FCE4E6/#D63A4A). Under the name, the email, then a muted meta line "Computer Science · Semester 5 · Section A · Last login: 05 Oct 2026, 9:20 AM". On the right, three 32px buttons: "Edit" (Pencil, white outline), "Reset password" (KeyRound, white outline), and "Suspend" (Ban, red text). For suspended users the last button is "Activate" (BadgeCheck, accent). Show 7 realistic Pakistani-university students, two of them suspended and one with "Last login: Never". Include hover states and the 60%-opacity refetch look as a note.
```

#### Variant B – Mobile card list
```text
Design a mobile (390px) version of the CurioCortex admin "Users" screen. Use Inter, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. There is no sidebar. Pin a fixed white 64px bottom tab bar (blurred, top border #E6E8F2) with Overview, Users (active: primary colour with a small dot above the icon), Courses, Materials, Exam.

Top: a ShieldCheck icon with H1 "Users" (20px bold) and a 12px muted subtitle "Create accounts, update details, suspend access and reset passwords". The primary "+ Add teacher" button wraps onto its own line under the title. Next, a horizontally scrollable segmented control "Students | Teachers | Admins" with Teachers selected. Then a full-width 46px search field "Search name, email or employee ID", and below it a full-width "Status" select.
Count line: "28 teachers".
Stacked white cards (radius 16, 10px gap). Each card shows the name, an employee ID tag "BIIT419" (#E1E3FA/primary), and an Active/Suspended pill on a wrapping line. Then the email (breaks anywhere), then "Computer Science · Lecturer · Last login: 05 Oct 2026, 9:20 AM". The action buttons sit under the details in a wrapping row: "Edit", "Reset password", "Suspend"/"Activate" (32px, radius 9).
Also show the empty state as a second frame: a centred card with a 48px indigo tile (#E4E6F8) holding a Users icon, "No matching users", and "Try a different search or status filter."
```

#### Variant C – Create / edit / reset modals
```text
Design the account dialogs of the CurioCortex admin "Users" screen as four frames. Use Inter, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6, canvas #EEF0F8. Each dialog is a white modal, max 480px, radius 18, over a dim navy backdrop (#141747 at 40%). It has a header with a bold 16.5px title and a round close X, a divider, a scrollable body and a footer with right-aligned buttons. On mobile the same dialog slides up as a bottom sheet with top-rounded corners.

Frame 1 – "Add student": Full name; Email; "ARID number" (placeholder 2023-ARID-1259); Department select ("No department", Computer Science, Software Engineering…); a two-column row of Semester (Semester 1–12, "Choose") and Section (placeholder "A"); "Password (optional)" with placeholder "Leave empty to use the default" and the helper "If empty, the account gets the default password Curio@123." Footer: "Cancel" (white outline) and "Create student" (primary). Show an inline red error banner: "Enter the ARID number in the format 2023-ARID-1259."
Frame 2 – "Edit teacher": Full name, Email, read-only text "Employee ID: BIIT419", Department, "Designation (optional)" (placeholder Lecturer). Footer: Cancel / "Save changes".
Frame 3 – "Account created": a green success banner "Sara Ahmed can now sign in with sara@biit.edu.pk", and a canvas-coloured box labelled "Temporary password (share it with the user)" showing "Curio@123" in 18px mono bold. Footer: "Done".
Frame 4 – "Reset password": the text "Set a new password for Sara Ahmed (sara@biit.edu.pk).", a field "New password (optional)" with placeholder "Leave empty to use Curio@123", and the footer Cancel / "Reset password" (busy label "Resetting…").
Inputs are 50px tall, radius 14, with labels above, a #E2E5F0 border and an accent focus ring.
```

### Admin Courses
**Route:** `/admin/courses` · **Role:** Admin · **Source:** `components/screens/admin/AdminCoursesScreen.jsx`

#### Variant A – Desktop course hierarchy
```text
Design a desktop (1440px) CurioCortex admin "Courses" screen inside the admin shell. The shell is a 248px canvas (#EEF0F8) sidebar with the logo, an "ADMIN" label, nav items Overview / Users / Courses (active white pill, primary #2F3192 text) / Sessions / Materials / Exam, and a red "Log Out" row. Use Inter, ink #1B1D4A, accent #3A3DAE, muted #8A8FA6. Cards are white, radius 16, with a #E6E8F2 border.

Header: ShieldCheck icon, H1 "Courses", subtitle "Fall 2026 · Week 9 of 16", and a primary "+ Add course" button on the right. A 50px search field follows: "Search course, teacher or department".
Show three course cards that make the three-level hierarchy clear:
1) An accent label "CS-632 • MMAI", the title "Multimodal AI", and "Taught by Ayesha Khan, Usman Tariq". Top right: outline buttons "Edit" (Pencil) and "+ Offering". Below, two offering blocks separated by thin dividers: "Computer Science · Semester 7" with an accent ghost "+ Add section", and under it a two-column grid of section tiles. Each tile is canvas-tinted with radius 12: a white 34px tile with the bold letter "A", the teacher "Ayesha Khan", a muted "32 students" with a Users icon, a chevron, and ghost buttons "Reassign" (UserCog, accent) and "Delete" (Trash2, red). The second offering is "Software Engineering · Semester 7" with one section.
2) "CS-501 • ML / Machine Learning" with an offering that shows "No sections yet. Add one and assign a teacher."
3) "MTH-210 / Linear Algebra" showing "Not offered in this session yet."
Section tiles show a hover state: the teacher name turns accent and the chevron shifts right, because the tile links to the section detail page. Include a dismissible green banner at the top: "Section B of CS-632 was deleted."
```

#### Variant B – Mobile + no-active-session state
```text
Design a mobile (390px) CurioCortex admin "Courses" screen in the no-active-session state. Use Inter, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. A white 64px bottom tab bar is pinned at the bottom: Overview, Users, Courses (active primary with a dot), Materials, Exam.

Top: a ShieldCheck icon, H1 "Courses" (20px), subtitle "Offerings and sections of the active session", and a primary "+ Add course" button wrapping under the title. Below that, a red banner (#FCEBEC bg, #B42C3B text, CircleAlert icon, radius 12): "No session is active, so offerings and sections can't be added. Activate a session" with the last words as an underlined link. Then a full-width search field "Search course, teacher or department".
Course cards are stacked full width: an accent code line, the bold name, "Taught by …", and then a row of two small outline buttons, "Edit" and "+ Offering". "+ Offering" is visibly disabled at 60% opacity. Section tiles stack in one column, with the "Reassign"/"Delete" ghost buttons wrapping below the teacher info.
Add a second frame showing the empty search state: a centred white card with an indigo BookOpen tile, "No matching courses", and "Nothing matches "physics"."
```

#### Variant C – The four form modals + delete confirm
```text
Design the dialogs of the CurioCortex admin "Courses" screen as five frames. Each is a white modal, max 480px, radius 18, with a dim navy backdrop, a bold title with a close X, and a footer with a "Cancel" outline button and a primary submit (#2F3192, hover #3A3DAE, busy label "Saving…"). On mobile they appear as bottom sheets. Inputs are 50px, radius 14, with labels above. Use Inter, ink #1B1D4A, muted #8A8FA6.

1) "Add course": "Course code" (placeholder CS-632), "Course name" (placeholder Multimodal AI). Submit "Add course". (In edit mode the title is "Edit CS-632" and the submit is "Save changes".)
2) "Offer CS-632": muted text "Offer **Multimodal AI** to a department and semester in the active session.", a "Department" select ("Choose a department"), and a "Semester" select ("Choose a semester", Semester 1–12). Submit "Add offering".
3) "Add section": muted context "CS-632 · Computer Science · Semester 7", a "Section" field (placeholder A), and a "Teacher" select with an open dropdown listing "Ayesha Khan (BIIT419)", "Usman Tariq (BIIT402)" and "Bilal Hussain (BIIT388) – suspended". Submit "Add section". Show the inline red error "Choose a teacher."
4) "Reassign section A": the context "CS-632 · Computer Science · Semester 7. Topic coverage and materials stay with the section." and a "New teacher" select. Submit "Reassign".
5) "Delete section?": the message "Section B of CS-632 (Computer Science, semester 7) will be removed. Sections with enrolled students or uploaded materials can't be deleted." Footer: Cancel and a red #D63A4A "Delete" button. Show a server error banner inside the dialog: "This section has enrolled students."
```

### Admin Section detail
**Route:** `/admin/sections/[allocationId]` · **Role:** Admin · **Source:** `components/screens/admin/AdminSectionScreen.jsx`

#### Variant A – Desktop full page
```text
Design a desktop (1440px) CurioCortex admin section detail page inside the admin shell. The shell is a 248px canvas sidebar with "Courses" active (white pill, primary #2F3192 text) and a red "Log Out" at the bottom. Use Inter, canvas #EEF0F8, ink #1B1D4A, accent #3A3DAE, muted #8A8FA6. Cards are white, radius 16, with a #E6E8F2 border. Content is max 1000px.

At the top, an accent back link "← Courses". Then the header card: a 52px #E4E6F8 tile with a bold primary "A", an accent "CS-632", the H1 "Multimodal AI" (22px bold), and the muted line "Computer Science · Semester 7 · Section A · Ayesha Khan".
Below it, the "Enrol students" card: a UserPlus accent icon with the bold label, the helper "Paste ARID numbers separated by commas or new lines, e.g. 2023-ARID-1259.", a 4-row monospace textarea, and a right-aligned primary "Enrol" button.
Then the heading "Enrolled students (32)" with the count in muted, a search field "Search name, ARID number or email", and 6 compact student cards. Each card shows the name, an ARID tag (#E1E3FA/primary, e.g. "2023-ARID-1259") and the muted line "sara@biit.edu.pk · Enrolled 05 Oct 2026", with a red ghost "Remove" (UserMinus) on the right. One student shows a red "Suspended" pill.
```

#### Variant B – Bulk enrol result state
```text
Design a close-up of the "Enrol students" card on the CurioCortex admin section page, just after a bulk enrolment. Use Inter, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. The card is white, radius 16, with a #E6E8F2 border.

The card holds a UserPlus label "Enrol students", the helper text, and a monospace textarea that still contains one line, "2023-ARID-9999" (numbers that weren't found are left in for correction), plus the primary "Enrol" button.
Below it is the result panel (#F7F8FC bg, 1px #E6E8F2 border, radius 12, fade-in). Its header is the semibold "3 of 6 ARID numbers enrolled" with a right-aligned accent "Dismiss" link. Then four labelled groups of monospace chips (radius 6, 11.5px semibold):
- "Enrolled (3)": 2023-ARID-1259, 2023-ARID-1260, 2023-ARID-1261 in green #DDF5EC/#11845B
- "Already in this section (1)": 2023-ARID-1188 in lavender #E2E4F7/#3A3DAE
- "Already in another section of this course (1)": 2023-ARID-1302 in amber #FCEFD8/#A0650B
- "No student with this ARID number (1)": 2023-ARID-9999 in red #FCE4E6/#D63A4A
Add a second small frame showing the busy button "Enrolling…" (60% opacity) and a third showing the red validation banner "Paste at least one ARID number."
```

#### Variant C – Mobile with remove confirmation
```text
Design a mobile (390px) CurioCortex admin section detail screen with the "Remove student?" dialog open. Use Inter, canvas #EEF0F8, ink #1B1D4A, primary #2F3192, accent #3A3DAE, muted #8A8FA6. A white 64px bottom tab bar has "Courses" active.

Background page (dimmed by a #141747 40% overlay): the back link "← Courses", the header card with the "A" tile, "CS-632", "Multimodal AI" and "Computer Science · Semester 7 · Section A · Ayesha Khan", the enrol card, and the "Enrolled students (32)" list. In the list, cards stack full width and each red "Remove" button wraps under the student's name, ARID tag and email.
Foreground: a bottom sheet (white, top corners radius 20) with the title "Remove student?", a close X, the message "Sara Ahmed (2023-ARID-1259) will be removed from this section.", and a footer with "Cancel" (white outline) and a red #D63A4A "Remove" button.
Add a second frame showing the empty state instead of the list: a centred white card with an indigo Users tile, "No students enrolled yet", and "Use the form above to enrol students by ARID number."
```

