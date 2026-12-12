# How CurioCortex Works

This document explains, in simple English, how the CurioCortex learning assistant works:

- what each part of the system is and which tools it uses
- what students, teachers and admins can do, screen by screen
- what happens when material is uploaded
- how the AI tutor answers questions, including questions in **Roman Urdu** and **Urdu**, **voice questions** and **photos**
- how **audio and images** are processed (speech-to-text and picture descriptions)
- how **exam preparation** (mid-terms and finals) finds the topics every teacher has covered
- **which API endpoint does which job**
- where the data is stored, and how to run everything

---

## Contents

1. [The big picture](#1-the-big-picture)
2. [What is used (tools and libraries)](#2-what-is-used-tools-and-libraries)
3. [The AI models](#3-the-ai-models)
4. [Who uses CurioCortex: the three roles](#4-who-uses-curiocortex-the-three-roles)
5. [What happens when material is uploaded](#5-what-happens-when-material-is-uploaded)
6. [How the AI Tutor answers a question](#6-how-the-ai-tutor-answers-a-question)
7. [Questions in Roman Urdu and Urdu](#7-questions-in-roman-urdu-and-urdu)
8. [Exam preparation (mid-terms and finals)](#8-exam-preparation-mid-terms-and-finals)
9. [Other AI features: summaries, quizzes, flashcards](#9-other-ai-features-summaries-quizzes-flashcards)
10. [Progress, streak and sessions](#10-progress-streak-and-sessions)
11. [Teacher screens](#11-teacher-screens)
12. [Admin screens](#12-admin-screens)
13. [API reference: which endpoint does what](#13-api-reference-which-endpoint-does-what)
14. [Where the data is stored](#14-where-the-data-is-stored)
15. [Backend code map](#15-backend-code-map)
16. [Model test results](#16-model-test-results)
17. [How to run everything](#17-how-to-run-everything)
18. [Glossary](#18-glossary)

---

## 1. The big picture

CurioCortex has three main parts:

| Part | What it is | Where it lives |
|---|---|---|
| **Frontend** | The website students, teachers and admins use (built with Next.js) | `Frontend_final/` |
| **Backend** | The server that does all the work: saving data, reading files, talking to the AI (built with FastAPI in Python) | `Backend/` |
| **Storage** | A SQL Server database for normal data, plus a "vector database" (ChromaDB) for searching inside course material | SQL Server + `vector_database/` |

**Everything runs on your own computer.** No data is sent to the internet. The AI models are downloaded once and then work offline.

```
 Browser (Next.js, port 3000)
        │  HTTPS-style JSON requests with a sign-in token
        ▼
 FastAPI backend (port 8000) ──► SQL Server        (users, courses, materials, quizzes, chats…)
        │                    ──► ChromaDB          (embeddings of every text chunk)
        │                    ──► Ollama (port 11434, Qwen 2.5 7B)   (writes answers, summaries, quizzes)
        │                    ──► Ollama vision model (Gemma 3 4B)  (describes diagrams and photos)
        └──► Docling + MiniLM + Whisper (inside the backend: read files, make embeddings, speech to text)
```

---

## 2. What is used (tools and libraries)

### Backend (`Backend/`, Python 3.12, virtual environment `venv312/`)

| Tool / library | What it is used for |
|---|---|
| **FastAPI** + **Uvicorn** | The web API and the server that runs it |
| **pyodbc** (ODBC Driver 18) | Talking to SQL Server |
| **PyJWT** | Sign-in tokens (JWT) sent with every request |
| **bcrypt** | Storing passwords safely (hashed, never as plain text) |
| **python-multipart** | Receiving uploaded files |
| **python-dotenv** | Reading settings from `Backend/.env` |
| **Docling** | Reading PDFs, Word, PowerPoint and images, including OCR for scans and handwriting |
| **sentence-transformers** (`all-MiniLM-L6-v2`) | Turning text into embeddings for meaning-based search |
| **ChromaDB** | The vector database that stores the embeddings and finds the closest ones |
| **ollama** (Python client) | Sending prompts to the local Qwen 2.5 model, and images to the vision model |
| **faster-whisper** | Speech to text: lecture recordings and voice questions |
| **pywin32** | Asking Microsoft Word / PowerPoint to make PDF previews of Office files |

### Frontend (`Frontend_final/`)

| Tool / library | What it is used for |
|---|---|
| **Next.js 14** (App Router) + **React 18** | The web app and its pages |
| **Tailwind CSS** | Styling |
| **lucide-react** | Icons |

The frontend never talks to the database directly. Every screen calls a **service** file in `Frontend_final/services/` (for example `examService.js`), and every service calls the backend through `services/apiClient.js`, which adds the sign-in token. All backend URLs are listed in one place: `Frontend_final/config/api.js`.

---

## 3. The AI models

CurioCortex uses five AI tools. Each one does one job.

| Model | Job | Size | Runs on |
|---|---|---|---|
| **Qwen 2.5** (through Ollama) | The "brain": writes tutor answers, translations, summaries, quizzes and flashcards | 7B (was 3B) | Your computer, offline |
| **all-MiniLM-L6-v2** | Turns text into numbers ("embeddings") so we can find the parts of the notes that match a question | ~90 MB | Your computer, offline |
| **Docling** | Reads PDFs, slides and images, including handwriting and scanned pages (OCR) | — | Your computer, offline |
| **Whisper** (`small`, through faster-whisper) | Turns speech into text: lecture recordings and voice questions. Understands English and Urdu | ~460 MB | Your computer, offline |
| **Gemma 3 4B** (through Ollama) | (1) Looks at images and describes diagrams, charts, trees and handwritten notes in words. (2) Writes the Urdu / Roman Urdu explanation for Urdu questions, because its Urdu is much better than Qwen's (section 7) | 3.4 GB | Your computer, offline |

### What is Ollama?
Ollama is a free program that runs large language models (LLMs) on a normal computer. The backend sends it a question and gets the answer back. The model in use is set in `Backend/.env`:

```
OLLAMA_MODEL=qwen2.5:7b
```

### Why we replaced Qwen 2.5 3B with Qwen 2.5 7B

The "B" means billions of parameters, roughly how much the model has learned. A 7B model is about twice as large as a 3B model.

When we tested the tutor with the 3B model, it made mistakes we can't accept in a learning app:

1. **It refused questions it should have answered.** For example, it called "What is breadth-first search?" irrelevant, even though the student's own notes explain it.
2. **It contradicted itself.** It wrote an answer taken from the notes, then said it found nothing in the notes.
3. **It was inconsistent.** The same question (about IDA\* search) was correctly marked "not in your notes" in one run, then wrongly marked "from your notes" in the next.
4. **It paraphrased loosely**, which sometimes changed the meaning (for example, how much memory DFS uses).
5. **It put plain sentences in the formula box**, such as "BFS uses more memory than DFS".

A larger model follows instructions much more reliably. It is better at deciding whether the notes really contain the answer, sticks closer to the wording of the notes, produces cleaner JSON (the structured format the app reads), and handles Urdu and Roman Urdu better.

**The trade-off is speed.** This computer has no dedicated graphics card, so the model runs on the processor (CPU). See section 16 for measured times.

**Why not an even bigger model?** Models of 14B or more need far more memory and would take minutes per answer on this computer. 7B is the best balance between quality and speed for this hardware.

---

## 4. Who uses CurioCortex: the three roles

Everyone signs in on the same page (`/sign-in`). The backend checks the password, creates a sign-in token, and the app sends each person to their own area.

| Role | Signs in with | Lands on | Can do |
|---|---|---|---|
| **Student** | ARID email or roll number (e.g. `2025-ARID-5300`) | `/home` | Read materials, ask the AI tutor (English, Roman Urdu or Urdu), generate summaries, quizzes and flashcards, **prepare for exams**, track progress, upload own notes |
| **Teacher** | Email or employee ID (e.g. `BIIT419`) | `/teacher` | Upload lecture material per week, mark topics as taught, see **exam coverage** across all teachers of a course, review student uploads (approve them for public sharing). Teachers cannot see student rosters or performance |
| **Admin** | Email | `/admin` | Manage users, departments, sessions (semesters), courses, offerings, sections, enrolments and materials; see exam coverage of any course |

**First admin account.** When the backend starts and finds no admin, it creates one:

```
email:    admin@curiocortex.edu
password: Curio@123      ← change it after the first sign-in (Users → Reset password)
```

Each area is protected twice: the frontend sends a signed-in user to their own home page if they open another role's page, and the backend refuses (HTTP 403) any request for another role's endpoints.

---

## 5. What happens when material is uploaded

When a teacher or student uploads a file (PDF, slides, image, audio or text), it goes through a **processing pipeline** in the background. The upload screen shows the progress.

```
Upload ─► Extracting (35%) ─► Analyzing (65%) ─► Indexing (85%) ─► Ready (100%)
```

**APIs:** `POST /teachers/me/materials` (teacher upload), `POST /students/me/materials` (student upload), `GET /materials/{id}/status` (progress shown on the processing screen).

### Step 1 – Extracting (reading the file)
**Docling** reads the file and pulls out the text in reading order. For scanned pages, photos and handwritten notes it uses **OCR** (Optical Character Recognition: reading text from an image). It also records each heading and the page number of each piece of text.

Audio and images get extra processing (code: `Backend/app/services/media.py`):

| File type | What happens |
|---|---|
| **Audio** (`.mp3`, `.m4a`, `.wav`, `.ogg`, `.webm`, …) | **Whisper** listens to the recording and writes down what was said. The text is grouped into blocks of about one minute, each headed with its time ("Transcript 03:00–04:00"), so the tutor can point to the part of the lecture it used. If the lecture is spoken in **Urdu** (or another language), Whisper **translates it into English**, so it can be searched together with the English notes. The recording's length is saved too. |
| **Images** (`.png`, `.jpg`, …) | OCR reads the words. Then the **vision model** describes the picture: what a diagram, chart, tree or flowchart shows, its labels and how the parts are connected. The description is saved as an extra block headed "Image description". This makes pictures with little text (for example a search-tree diagram) searchable. |

"Transcript …" and "Image description" headings are not turned into topics.

### Step 2 – Analyzing (cutting into chunks and finding topics)
- The text is cut into **chunks** of about 800 characters (a few paragraphs each). A chunk never mixes two headings, so each one stays about a single idea.
- For teacher uploads, the headings become the **topics** of that week's lecture. Boilerplate headings such as "Introduction", "References" or "Lab" are skipped. This is how the course gets its list of lectures and topics, which appear in the teacher's **Topic Tracker**, the tutor's lecture/topic picker and the **Exam** screens.
- The topic list is **shared by all teachers of a course** in a semester. If two teachers upload a Week 3 lecture, both lectures go under the same Week 3 module and their headings are added as topics of that week.
- Because of this, a teacher upload **must have a week**. The upload screen fills it in automatically from the file name ("AI-WK-1-Lec-1-2" → Week 1, "Wk03 …" → Week 3). If the week can't be worked out, the teacher is asked to choose it.

### Step 3 – Indexing (making it searchable)
- **MiniLM** turns every chunk into a list of numbers (an **embedding**) that captures its meaning. Chunks about similar ideas get similar numbers.
- The embeddings are stored in **ChromaDB** (the vector database). The chunk text, page number, heading and topic are also saved in SQL Server (the `document_chunks` table).

### Step 4 – Ready
The material is marked as ready (`indexed`). The uploader gets a notification and, for teacher uploads, so do the students of that section (or all sections).

Audio files can still be played in the app. Their transcript is what the tutor, summaries and quizzes use. Video files are not allowed in the project and are rejected at upload.

### Opening Word and PowerPoint files in the app
Browsers can show PDFs, images and audio, but not Word (`.docx`) or PowerPoint (`.pptx`) files. So the backend converts each Office file into a **preview** that opens inside the app (`GET /materials/{id}/preview`):

1. It first asks **Microsoft Word or PowerPoint** (installed on this computer) to save the file as a PDF. This keeps the exact look.
2. If Office isn't available or the conversion fails, **Docling** turns the document into a simple web page.

The preview is saved next to the original file (for example `notes.docx.preview.pdf`), so later opens are instant. The **Download** button still gives the original file.

### Who can see what
- **Teacher uploads** are visible to their section (or to every section of the course).
- **Student uploads** are private at first. If the student asks to share one, the teacher must approve it. A teacher can choose to always trust a particular student.
- **Exam preparation exception:** a student may also open another teacher's lecture material of the same course **if it covers a topic every teacher has taught** (see section 8).
- Everyone always sees their own uploads. Admins can see and delete every upload.

### Deleting material
Teachers can delete their own uploads (`DELETE /teachers/me/materials/{id}`) and admins can delete any upload (`DELETE /admin/materials/{id}`). Deleting removes the file and its preview, its chunks in SQL Server, its embeddings in ChromaDB, bookmarks of it and summaries made from it. Saved quizzes, flashcard decks and tutor chats are kept but no longer link to the material. A material can't be deleted while it is still being processed.

---

## 6. How the AI Tutor answers a question

This is the most important process. It uses a method called **RAG (Retrieval-Augmented Generation)**: first *retrieve* the right parts of the notes, then *generate* an answer from them.

**API:** `POST /students/me/tutor/messages` (code: `Backend/app/routers/tutor.py`).

### Step 1 – The student picks what to study
At the top of the Tutor page the student chooses:
- a **Course** (required)
- a **Lecture**, which is one week's module (optional; default "All lectures")
- a **Topic** inside that lecture (optional; default "All topics")

These lists come live from the database (`GET /students/me/tutor/courses`).

### Step 2 – Detecting the language
Before anything else, the backend works out the question's language: **English**, **Roman Urdu** or **Urdu**. English questions continue below as normal. Roman Urdu and Urdu questions are first translated into English. Section 7 explains this.

### Step 3 – Finding the right notes (retrieval)
1. The backend collects the materials the student is allowed to see in that course.
2. If a lecture or topic is chosen, it keeps only the materials linked to it, **plus** materials not linked to any lecture (such as a student's personal notes), because those may cover the topic too.
3. The (English) question is turned into an embedding with MiniLM, and ChromaDB finds the **6 chunks** whose meaning is closest to it.
4. Chunks that match much more weakly than the best one are thrown away, so they don't confuse the AI.

### Step 4 – Deciding what kind of question it is
The AI first sorts the question into one of three groups:

| Type | Meaning | What the student sees |
|---|---|---|
| ✅ **From the material** | The notes contain the answer | An answer built **only** from the notes, plus a link to the exact material and page it came from |
| ⚠️ **Related, but not in the notes** | The question is about the course or chosen lecture, but the notes don't cover it | A short general explanation, plus a yellow notice: *"This information isn't present in your uploaded notes…"* |
| ⛔ **Irrelevant** | Nothing to do with the course (sports, food, celebrities, small talk…) | *"Sorry, but that's way too irrelevant to your course material. Let's stick to the material content."* |

To decide, the AI is given the course name, the chosen lecture and topic, the course syllabus (the list of all lectures and topics), the question, and the matching excerpts.

**Safety rule:** if a chunk from the notes matches the question very closely, the question is never refused as irrelevant, even if the AI thinks so.

### Step 5 – Writing the answer
- **From the material:** the AI may use only facts written in the excerpts and must say which excerpts it used. Those become the citation links (up to 3) under the answer, for example "My search algorithms notes · p. 1".
- **Related:** the AI writes a general explanation, and the app adds the "not in your notes" warning. No citation is shown.
- **Irrelevant:** the AI doesn't write anything. The app shows the fixed refusal message.

The backend checks the AI's reply before showing it. For example, an answer can only count as "from the material" if excerpts were actually found, and the formula box only appears if the formula really looks like maths.

### Step 6 – Converting to Urdu (Urdu / Roman Urdu questions only)
See section 7.

### Step 7 – Saving the chat
Every question and answer is saved in the `chat_history` table with a **conversation ID**, the **lecture or topic** it was asked about, the material and page that were cited, and (new) the **question's language** and its **English translation**.

### Photos and screenshots
A student can attach a photo of their notes, a diagram or a screenshot (the **+** or **camera** button). Two things happen:
1. Docling reads the text in the image (OCR).
2. The vision model describes what the picture shows (for example "a tree with root A and children B and C…").

Both are given to the AI with the question, and also used to search the notes. So a student can photograph a diagram and ask "explain this".

### Voice questions
A student can press the **microphone** button, speak the question and press it again to stop (or attach a saved audio clip). The recording is sent with the question, and **Whisper writes down what was said** in the language it was spoken in: English speech becomes English text, Urdu speech becomes Urdu text. That text then goes through the normal flow, including the language step in section 7, so an Urdu voice question gets an Urdu answer. Voice questions can be up to 3 minutes long. The recording is saved with the chat and can be played back.

The app's own buttons and labels stay in English. Only the tutor's answers follow the student's language.

### Chat history
- The **clock icon** on the Tutor page opens the **History** panel (`GET /students/me/tutor/threads`).
- It lists past conversations, newest first, grouped by **Today**, **Yesterday** and older dates.
- Students can **search**, **open** a conversation to continue it (`GET /students/me/tutor?thread_id=…`), **delete** one (`DELETE /students/me/tutor/threads/{id}`), or start a **New chat**.

---

## 7. Questions in Roman Urdu and Urdu

Many students think and ask in Roman Urdu ("BFS kya hota hai?"). The course notes are in English, so the tutor works like this (code: `Backend/app/services/language.py`):

```
Question ──► 1. Detect language ──► English? ──────────────────────────► normal tutor flow ──► English answer
                    │
                    └─ Roman Urdu / Urdu
                          ▼
                 2. Translate the question into English
                          ▼
                 3. Search the notes + write the answer in English (same rules as section 6)
                          ▼
                 4. Convert the answer into Urdu, and add two English parts:
                      • the English definition, as the notes put it
                      • how to answer this question in a quiz or exam
                          ▼
                 Shown to the student
```

### 1. Detecting the language
- **Urdu script** (اردو) is recognised by its letters.
- **Roman Urdu** is recognised by common Urdu words written in English letters, such as *kya, hai, hota, kaise, mein, ka, ki, ke, aur, nahi, batao, samjhao, farq, matlab*. Short words that are also English (*me, to, or, do*) count only together with clearer Urdu words, so "Is DFS complete or not?" stays English.
- Only when this check is unsure (for example one Urdu-looking word in an English sentence) is the AI asked to decide.
- This check costs no AI time for most questions.

### 2. Translating to English
The AI translates the question into clear English and keeps technical terms exactly as written (BFS, heuristic, A\*). Example: *"DFS aur BFS mein kya farq hai?"* → *"What is the difference between DFS and BFS?"*. The English question is used for the note search, because embeddings of English notes match English questions best.

### 3. Answering in English
Exactly the same as section 6: retrieval, the three answer types, citations and the safety checks.

### 4. Converting to Urdu
One more AI call turns the English answer into the reply the student sees:

| Part | Language | What it is |
|---|---|---|
| "Asked in Roman Urdu · searched your notes as: …" | English | Shows the English translation that was used, so the student can see the question was understood |
| Heading and explanation | Urdu | The answer explained simply. Technical terms stay in English inside the Urdu text |
| **English definition** — *from your notes* | English | 1–2 sentences using the wording of the notes as closely as possible (for "related" answers: a standard textbook definition) |
| **How to answer this in a quiz or exam** | English | The key points to write in an exam answer |
| Formula, citations | — | Kept from the English answer |
| "Not in your notes" notice | Urdu | Only for "related" answers |

Irrelevant questions get a fixed Urdu refusal message instead.

**Which Urdu script?** By default the reply uses the script the student used: Roman Urdu questions get Roman Urdu answers, and Urdu-script questions get Urdu-script answers (shown right-to-left). To always use one script, set this in `Backend/.env`:

```
TUTOR_URDU_SCRIPT=match    # default: same script as the question
TUTOR_URDU_SCRIPT=roman    # always Roman Urdu
TUTOR_URDU_SCRIPT=urdu     # always Urdu script
```

**How the conversion is checked:** the Urdu text is requested as plain text (not JSON, which made the model drift back into English) and then checked to really be Roman Urdu / Urdu. If it isn't, the conversion is tried once more. If it still fails, the student gets the English answer with the translation line, never an error or wrong-language text.

**Speed:** a Roman Urdu / Urdu question needs three more AI calls (translate, convert to Urdu, definition + exam tip) than an English one, so it takes longer to answer (see section 16).

**Which model writes the Urdu?** Qwen 2.5 7B (the main model) writes poor Urdu: understandable Roman Urdu with wrong words, and broken Urdu script that sometimes drifts into Chinese. So the Urdu step uses a separate, more multilingual model, **Gemma 3 4B**. It writes much better Urdu and Roman Urdu, and is also faster (comparison in section 16). Everything else (translating the question, deciding the answer type, the English answer, the definition and exam tip) stays on Qwen 2.5 7B. The same Gemma model also describes images, so only one extra model is needed.

```
TUTOR_TRANSLATION_MODEL=gemma3:4b   # set in Backend/.env (install once: ollama pull gemma3:4b)
TUTOR_TRANSLATION_MODEL=            # empty = use OLLAMA_MODEL for the Urdu step too
```

As an extra safety check, an Urdu reply that contains Chinese, Japanese, Korean or Russian letters counts as "wrong language" and is retried.

---

## 8. Exam preparation (mid-terms and finals)

**Screen:** Student → **Exam Preparation** (`/exam-prep`). Reached from the side menu, the Practice page, and the "Prepare for exams" link on the home page.
**Code:** `Backend/app/services/exam.py` (rules) and `Backend/app/routers/exam_prep.py` (student endpoints).

### Which weeks each exam covers

| Exam | Default weeks | Shown first when |
|---|---|---|
| **Mid-term** ("mids") | 1 – 8 | the current week is up to the mid-term's last week |
| **Final** ("finals") | 9 – 16 | the current week is after the mid-term's last week |

**Teachers can change the weeks.** On the **Exams** screen a teacher presses **Edit weeks**, picks the first and last week, and saves (`PUT /teachers/me/exam-weeks`). Because the exam and its common topics are shared by the whole course, the change applies to **every section, teacher and student of the course** for that semester, and the screen shows who changed it ("Changed by …"). For example, a teacher can set the final to weeks 1–16 for a comprehensive final, or the mid-term to weeks 1–7. **Reset to 1–8 / 9–16** goes back to the default. Weeks can be chosen up to the length of the semester (at least 16). Saved changes are kept in the `exam_settings` table (one row per course, semester and exam; no row = default weeks).

**Teachers can choose the exam topics.** On the same screen, **Edit topics** shows every lecture of the exam with checkboxes. A teacher can **remove** single topics or whole lectures, and under **Add from other weeks** can **add** a whole lecture from any week (e.g. week 4 of the mid-term into the final) or just one of its topics (`PUT /teachers/me/exam-topics`). Added topics count even if not every teacher has marked them taught. Like the weeks, the change applies to the whole course. The board marks changed topics **Added** / **Removed**, and **Reset topics** (`DELETE /teachers/me/exam-topics`) goes back to the common topics of the exam weeks. Changes are kept in `exam_topic_overrides` (one row per changed topic; no row = default).

**Exam topics** = common topics of the exam weeks + topics teachers added − topics teachers removed. Exam summaries, quizzes and the *All teachers* materials below use the exam topics.

The current week comes from the active session's start date (set by the admin). The student can always switch between **Mid-term** and **Final** with the toggle at the top.

### Common topics: what "covered by all teachers" means
One course (for example Artificial Intelligence) is often taught by several teachers, each to their own sections, sometimes across departments. Each teacher marks what they have taught in their **Topic Tracker** (stored per section in `covered_topics`).

A topic is **common** when **every teacher of the course has marked it as taught in at least one of their sections**. Here a "topic" is a sub-topic of a week's lecture, or the lecture itself if it has no sub-topics.

Each lecture (week) gets a status:

| Status | Meaning |
|---|---|
| 🟢 **Common to all teachers** | every topic of the week is common |
| 🟡 **Partly common** | some topics are common |
| ⚪ **Not common yet** | no topic of the week has been taught by every teacher |

Example: teacher A taught "Defining AI" and "Domains of AI"; teacher B taught only "Defining AI". Then "Defining AI" is common, "Domains of AI" is not, and Week 1 is *partly common*.

### What the student sees
The screen is kept short:
1. **Course** and **Mid-term / Final** switches.
2. One line: the exam's weeks and how many topics all teachers have taught ("Weeks 1–8 · 5 topics taught by all teachers").
3. Two buttons:
   - **Exam summary**: overview, key points per common topic, key definitions, formulas, exam tips and likely exam questions.
   - **Exam quiz**: 10 multiple-choice questions from the common topics. It opens in the normal quiz player, and results, review and weak-topic suggestions work as usual. (Quizzes with other settings can be made on the Practice page.)
   - Both are disabled, with a one-line reason, until there is at least one common topic with processed material.
4. Tabs:
   - **My lectures** (default): the student's own section's lectures for the exam weeks.
   - **All teachers**: lecture materials from **every teacher** of the course for lectures that have common topics, with the teacher's name. The student can open these even if they come from another teacher's section.
   - **Topics**: a compact week-by-week list; a tick means all teachers taught it, and a lecture opens to show its topics.
   - **Saved**: earlier exam summaries and exam quizzes for this course and exam (with scores). Only shown when there are some.

### How the exam summary and quiz are made
1. The backend works out the common topics for the course and exam weeks.
2. It collects the **teacher lecture materials** (public, processed) linked to lectures that have common topics, from all teachers of the course.
3. From those materials it takes **only the chunks that belong to common topics** (chunks tagged with a common sub-topic, or untagged chunks of a fully common lecture).
4. **Summary:** the chunks (up to ~10,000 characters, sampled evenly) and the list of common topic names go to the AI, which must use only that material. The result is saved in `exam_summaries`.
5. **Quiz:** the same chunks go through the normal quiz generator (batches of 5 questions, rotating through the material). The quiz is saved in `quizzes` with `exam_type = 'mids'` or `'finals'`, and each question is linked to its common topic where the names match.
6. Exam summaries count towards the **streak** and weekly **sessions**, and appear in the Practice **History**.

**APIs:**

| Endpoint | Job |
|---|---|
| `GET /students/me/exam-prep?course_id=&exam=` | Everything the screen shows: exam window, teachers, lectures with coverage, my lectures, common materials, earlier summaries and quizzes |
| `POST /students/me/exam-prep/summaries` | Generate an exam summary from the common topics |
| `GET /students/me/exam-prep/summaries/{id}` | Open a saved exam summary |
| `POST /students/me/exam-prep/quizzes` | Generate an exam quiz from the common topics (then played through the normal quiz endpoints) |

Teachers (`GET /teachers/me/exam-coverage`) and admins (`GET /admin/exam-coverage`) see the same coverage, so teachers can see which topics are still missing before the exam.

---

## 9. Other AI features: summaries, quizzes, flashcards

All of these use the same rule: **use only the uploaded material**.

| Feature | How it works | API |
|---|---|---|
| **Summaries** | The material's chunks are joined (up to about 5,000 characters for a short summary, 9,000 for a detailed one) and the AI writes an overview, key concepts, a formula, important points and an exam tip. | `POST /students/me/summaries`, `GET /students/me/summaries/{id}` |
| **Quizzes** | The AI writes multiple-choice or true/false questions in batches of 5, moving through different parts of the material so the questions cover all of it. Each question is tagged with a topic. The next question adapts to recent answers (easy / medium / hard). | `POST /students/me/quizzes`, then `GET …/{id}`, `GET …/{id}/next`, `POST …/{id}/answers`, `POST …/{id}/finish` |
| **Quiz results** | Scores are worked out per topic. Weak topics (below 60%) are saved as weak points, suggested for revision and shown on the Progress page. | `GET /students/me/quizzes/{id}/result`, `GET …/{id}/review` |
| **Flashcards** | The AI writes question-and-answer cards from the material, each with a short explanation and the page it came from. | `POST /students/me/flashcards`, `GET /students/me/flashcards/{id}` |
| **Exam summaries / quizzes** | Same idea, but across all teachers' materials, limited to common topics (section 8). | see section 8 |

---

## 10. Progress, streak and sessions

**API:** `GET /students/me/progress?week_start=` (Progress page), `GET /students/me/dashboard` (home page).

A day counts as an **active day** if the student does at least one of these:
- **finishes a quiz** (including exam quizzes)
- **generates a summary** (including exam summaries)
- **generates a flashcard deck**

Just opening or reading a material does **not** count.

- **Streak** is the number of active days in a row, counting back from today (or from yesterday if nothing has been done yet today). Missing a whole day resets it to 0.
- **Sessions** (on the Progress page) is how many of these activities happened in the selected week.
- **Topic & revision history** lists the topics the student practised in quizzes during the selected week.
- The **calendar button** opens a month view. Clicking any day shows that week (Monday to Sunday).

These are worked out live from `quiz_attempts`, `summaries`, `exam_summaries` and `flashcard_decks`, so nothing extra is stored.

---

## 11. Teacher screens

The teacher area is under `/teacher`. Desktop shows a sidebar and mobile a bottom tab bar (Dashboard · Tracker · Uploads · Exam · Profile). Teachers have no student roster or performance screen.

| Screen | Route | What it does | APIs |
|---|---|---|---|
| **Dashboard** | `/teacher` | Welcome, current term, assigned courses with % of syllabus taught per section, a banner for student uploads waiting for review | `GET /teachers/me/dashboard` |
| **Topic Tracker** | `/teacher/tracker` | Pick a section and mark each week or sub-topic as taught. A week switch applies to all its sub-topics. These marks decide the exam **common topics** | `GET /teachers/me/tracker`, `PUT /teachers/me/allocations/{allocation}/topics/{topic}` |
| **Uploads** | `/teacher/materials` | **My materials**: every upload with course, week, section and processing status, searchable. Open one to see its processing details, or delete it. **Student requests**: student uploads waiting for review | `GET /teachers/me/materials`, `DELETE /teachers/me/materials/{id}`, `GET /teachers/me/upload-requests` |
| **Upload material** | `/teacher/upload` | Course, section (or all sections), week, title, type and files. The week is detected from the file name when possible | `POST /teachers/me/materials` |
| **Processing** | `/teacher/materials/{id}` | Live progress of the pipeline, and the file once ready | `GET /materials/{id}/status`, `GET /materials/{id}/file` |
| **Review a student upload** | `/teacher/reviews/{id}` | See the file, then approve (once, or always for this student) or decline with a note. The student is notified | `GET /teachers/me/upload-requests/{id}`, `POST /teachers/me/upload-requests/{id}/review` |
| **Exams** | `/teacher/exam` | Mid-term / final toggle; the exam's weeks with **Edit weeks** (changes them for the whole course) and the number of exam topics; **Edit topics** to include / exclude topics or add lectures from other weeks; the course's teachers on one line; a compact week-by-week list (tick = taught by all teachers; open a lecture to see who taught the topics that are not common yet) | `GET /teachers/me/exam-coverage`, `PUT /teachers/me/exam-weeks` |
| **Notifications** | `/teacher/notifications` | Processing results and review requests | `GET /teachers/me/notifications`, `POST …/{id}/read`, `POST …/read-all` |
| **Profile / Edit profile** | `/teacher/profile`, `/teacher/profile/edit` | Identity, courses and sections; edit name, contact email, phone and bio; log out | `GET /teachers/me/profile`, `PATCH /teachers/me/profile` |

---

## 12. Admin screens

The admin area is under `/admin` and uses the same layout as the teacher area. Mobile bottom bar: Overview · Users · Courses · Materials · Exam; **Sessions** is in the desktop sidebar.

| Screen | Route | What it does | APIs |
|---|---|---|---|
| **Overview** | `/admin` | Active session and week, the current exam period, counts (students, teachers, courses, sections, materials ready / processing / failed, pending reviews, tutor questions and quizzes this week), recent uploads | `GET /admin/overview` |
| **Users** | `/admin/users` | Students / Teachers / Admins tabs, search and status filter. Create a user (students: ARID number, department, semester, section; teachers: employee ID, department, designation), edit details, **suspend / activate**, **reset password**. If no password is typed, the account gets `Curio@123` | `GET /admin/users`, `POST /admin/users`, `PATCH /admin/users/{id}`, `POST /admin/users/{id}/password`, `GET /admin/departments`, `POST /admin/departments` |
| **Courses** | `/admin/courses` | Every course with its offerings (department + semester) in the active session and their sections (teacher, number of students). Add or edit a course, offer it to a department and semester, add a section with its teacher, give a section to another teacher, or delete an empty section | `GET /admin/courses`, `POST /admin/courses`, `PATCH /admin/courses/{id}`, `POST /admin/offerings`, `POST /admin/allocations`, `PATCH /admin/allocations/{id}`, `DELETE /admin/allocations/{id}` |
| **Section** | `/admin/sections/{id}` | The section's enrolled students. Enrol students by pasting ARID numbers (commas or new lines); the result lists who was added, already enrolled, not found, or already in another section of the course. Remove a student | `GET /admin/allocations/{id}/students`, `POST /admin/allocations/{id}/students`, `DELETE /admin/allocations/{id}/students/{student}` |
| **Sessions** | `/admin/sessions` | Semesters with start and end dates. Create one and choose which is **active**. The active session decides the academic week, and so the default exam (mids/finals) | `GET /admin/sessions`, `POST /admin/sessions`, `POST /admin/sessions/{id}/activate` |
| **Materials** | `/admin/materials` | Every upload with course, section, week, uploader, visibility and status; search and status filter; open or delete | `GET /admin/materials`, `DELETE /admin/materials/{id}` |
| **Exam** | `/admin/exam` | The exam coverage board (section 8) for any course in the active session | `GET /admin/exam-coverage` |

**Safety rules in the admin API:** an admin can't suspend their own account; emails, ARID numbers, employee IDs, course codes and section letters must be unique; a student can be in only one section of a course; a section can't be deleted while it has students or materials.

---

## 13. API reference: which endpoint does what

All endpoints are served by the backend on `http://127.0.0.1:8000`. Interactive documentation, where every endpoint can be tried, is at **`http://127.0.0.1:8000/docs`**.
Except for sign-in and password reset, every request needs the header `Authorization: Bearer <token>`. File links opened directly by the browser (images, PDFs) send `?token=` instead.

### Sign-in (`routers/auth.py`)
| Method & path | Job |
|---|---|
| `POST /auth/login` | Check email / ARID number / employee ID + password; return a token and the user's role |
| `POST /auth/logout` | Sign out (the app forgets the token) |
| `POST /auth/forgot-password` | Students: create a 15-minute reset link (logged in the backend console, as no mail server is set up) |
| `POST /auth/reset-password` | Set a new password with a reset link |

### Student: home, profile, search (`routers/student.py`, `routers/progress.py`, `routers/notifications.py`)
| Method & path | Job |
|---|---|
| `GET /students/me/dashboard` | Home page: academic week, continue learning, quiz average, study time, recent materials |
| `GET /students/me` | Profile with courses, study time and streak |
| `GET / PATCH /students/me/settings` | Theme, study notifications, weekly goal |
| `POST /students/me/study-time` | Record time spent studying a material |
| `GET /search?q=` | Search materials and topics |
| `GET / POST / DELETE /students/me/recent-searches` | Recent searches |
| `GET /students/me/courses/{course}` | Course page: teacher, modules, progress |
| `GET /students/me/progress?week_start=` | Progress page for one week |
| `GET /students/me/notifications`, `POST …/{id}/read`, `POST …/read-all` | Notifications |

### Student: materials (`routers/materials.py`)
| Method & path | Job |
|---|---|
| `GET /students/me/materials/courses` | Courses with material counts |
| `GET /students/me/materials/courses/{course}` / `…/items` | One course's materials (tabs, paging) |
| `POST /students/me/materials` | Upload own notes (private or ask to share) |
| `GET /students/me/bookmarks`, `PUT / DELETE /students/me/bookmarks/{material}` | Bookmarks |
| `GET /materials/{id}` | Material details (any role with access) |
| `GET /materials/{id}/file` | The file itself (`view=1`: Office files as their preview) |
| `GET /materials/{id}/preview` | PDF/HTML preview of a Word or PowerPoint file |
| `GET /materials/{id}/status` | Processing progress |

### Student: AI tutor (`routers/tutor.py`)
| Method & path | Job |
|---|---|
| `GET /students/me/tutor/courses` | Courses with their lectures and topics (for the pickers) |
| `GET /students/me/tutor?course_id=&thread_id=` | Open a conversation, or start an empty one |
| `GET /students/me/tutor/threads` | Conversation history list |
| `DELETE /students/me/tutor/threads/{thread}` | Delete a conversation |
| `POST /students/me/tutor/messages` | Ask a question: text, an image (OCR + vision description) or a voice recording (Whisper). Detects the language, translates Roman Urdu / Urdu, retrieves notes, answers, converts to Urdu when needed, saves |
| `GET /tutor/attachments/{chat}` | An image or voice recording the student attached |

### Student: practice (`routers/practice.py`)
| Method & path | Job |
|---|---|
| `GET /students/me/practice/catalog` | Courses and materials to practise from |
| `GET /students/me/practice/history` | Saved summaries, exam summaries, quiz attempts, flashcard decks |
| `POST /students/me/summaries`, `GET …/{id}` | Material summary |
| `POST /students/me/quizzes` | Create a quiz from a material or topic |
| `GET /students/me/quizzes/{id}` | Quiz session info (time limit, progress) |
| `GET /students/me/quizzes/{id}/next` | Next question (adapts to difficulty) |
| `POST /students/me/quizzes/{id}/answers` | Answer a question |
| `POST /students/me/quizzes/{id}/finish` | Finish: score, per-topic progress, revision suggestions |
| `GET /students/me/quizzes/{id}/result`, `GET …/review` | Results and answer review |
| `POST /students/me/flashcards`, `GET …/{id}` | Flashcard decks |

### Student: exam preparation (`routers/exam_prep.py`)
| Method & path | Job |
|---|---|
| `GET /students/me/exam-prep?course_id=&exam=mids\|finals` | Exam window, coverage, my lectures, common materials, earlier prep |
| `POST /students/me/exam-prep/summaries` | Generate an exam summary from common topics |
| `GET /students/me/exam-prep/summaries/{id}` | Open an exam summary |
| `POST /students/me/exam-prep/quizzes` | Generate an exam quiz from common topics |

### Teacher (`routers/teacher.py`)
| Method & path | Job |
|---|---|
| `GET /teachers/me/dashboard` | Courses, sections, % taught, pending reviews |
| `GET / PATCH /teachers/me/profile` | Profile |
| `GET /teachers/me/tracker?allocation_id=` | Topic Tracker for one section |
| `PUT /teachers/me/allocations/{allocation}/topics/{topic}` | Mark a week or topic taught / not taught |
| `POST /teachers/me/materials` | Upload lecture material (starts processing) |
| `GET /teachers/me/materials` | Own uploads with course, week, section, status |
| `DELETE /teachers/me/materials/{id}` | Delete an own upload |
| `GET /teachers/me/upload-requests`, `GET …/{id}` | Student uploads waiting for review |
| `POST /teachers/me/upload-requests/{id}/review` | Approve or decline a student upload |
| `GET /teachers/me/exam-coverage?course_id=&exam=` | The exam's weeks and the common topics across all teachers of the course |
| `PUT /teachers/me/exam-weeks` | Change the weeks of the mid-term or final for the whole course (`{course_id, exam, from_week, to_week}`); the default weeks remove the change |
| `PUT /teachers/me/exam-topics` | Include or exclude topics for an exam of the whole course (`{course_id, exam, topic_ids, include}`; a lecture id means all its topics; any week) |
| `DELETE /teachers/me/exam-topics?course_id=&exam=` | Undo every topic change of an exam |
| `GET /teachers/me/notifications`, `POST …/{id}/read`, `POST …/read-all` | Notifications |

### Admin (`routers/admin.py`)
| Method & path | Job |
|---|---|
| `GET /admin/overview` | Counts, active session, exam period, recent uploads |
| `GET / POST /admin/departments` | List / add departments |
| `GET /admin/users?role=&q=&status=` | List and search users |
| `POST /admin/users` | Create a student, teacher or admin |
| `PATCH /admin/users/{id}` | Edit details, suspend or activate |
| `POST /admin/users/{id}/password` | Reset a password (empty = `Curio@123`) |
| `GET / POST /admin/sessions` | List / create sessions (semesters) |
| `POST /admin/sessions/{id}/activate` | Make a session the active one |
| `GET /admin/courses?session_id=` | Courses → offerings → sections |
| `POST /admin/courses`, `PATCH /admin/courses/{id}` | Add / edit a course |
| `POST /admin/offerings` | Offer a course to a department and semester |
| `POST /admin/allocations` | Add a section with its teacher |
| `PATCH /admin/allocations/{id}` | Give a section to another teacher |
| `DELETE /admin/allocations/{id}` | Delete an empty section |
| `GET / POST /admin/allocations/{id}/students` | List / enrol students (by ARID numbers) |
| `DELETE /admin/allocations/{id}/students/{student}` | Remove a student from a section |
| `GET /admin/materials?q=&status=` | All uploads |
| `DELETE /admin/materials/{id}` | Delete any upload |
| `GET /admin/exam-coverage?course_id=&exam=` | Common topics for any course |

### Other
| Method & path | Job |
|---|---|
| `GET /` | Health check: is the backend and database running, which model is used |
| `POST /chat` | Old test endpoint kept for existing scripts (plain chat, no notes) |

---

## 14. Where the data is stored

| Data | Stored in |
|---|---|
| Users, students, teachers, admins | SQL Server: `users`, `students`, `teachers`, `admins` |
| Departments, sessions (semesters) | SQL Server: `departments`, `sessions` |
| Courses, offerings, sections, enrolments | SQL Server: `courses`, `offered_courses`, `allocations` (a section + its teacher), `enrollments` |
| Lectures (weeks) and topics | SQL Server: `topics` (a week is a topic with no parent; its sub-topics point to it) |
| What each teacher has taught | SQL Server: `covered_topics` (per section) |
| Materials (title, status, uploader, visibility) | SQL Server: `materials` |
| Text chunks of each material | SQL Server: `document_chunks` |
| Embeddings of each chunk | ChromaDB: `vector_database/` |
| Tutor conversations | SQL Server: `chat_history` (now with `question_language` and `question_en`) |
| Quizzes, answers, results per topic | SQL Server: `quizzes` (now with `exam_type`), `quiz_questions`, `quiz_options`, `quiz_attempts`, `quiz_answers`, `student_progress` |
| Summaries, exam summaries, flashcards | SQL Server: `summaries`, **`exam_summaries`** (new), `flashcard_decks`, `flashcards` |
| Notifications, bookmarks, settings, study time | SQL Server: `notifications`, `bookmarks`, `user_settings`, `study_activity` |
| Uploaded files and previews | The backend's `uploads/` folder |

### Database updates (migrations)
All migrations only **add** tables and columns, and are safe to run more than once. They are in `Backend/db/migrations/`.

| File | Adds |
|---|---|
| `001_app_features.sql` | Profile fields, material processing fields, notifications, flashcard decks, bookmarks, settings, study time, password resets, upload trust; shared password `Curio@123` |
| `002_tutor_threads.sql` | `chat_history.thread_id` and `topic_id` (conversations, lecture/topic scope) |
| `003_exam_prep_admin.sql` | `exam_summaries` table, `quizzes.exam_type`, `chat_history.question_language` and `question_en`, the first admin account |
| `004_exam_weeks.sql` | `exam_settings` table: exam weeks changed by a course's teachers |
| `005_exam_topics.sql` | `exam_topic_overrides` table: topics teachers include in / exclude from an exam |
| `006_weeks_scope_citations.sql` | Semester calendar on `sessions` (Fall 2026: classes 31 Aug – 25 Dec = 17 weeks, finals 26 – 31 Dec), `materials.week_no` (week picked on upload), `chat_history.selected_material_ids` (student uploads picked for the tutor) |

**002 – 006 are applied automatically** when the backend starts (`Backend/app/services/schema.py`). Running them by hand in SQL Server Management Studio is optional. 001 must be run once by hand.

After updating an existing database, run `python backfill.py` once in `Backend/`: it fills page numbers for Word-document chunks
(found in the material's PDF preview), the page of past tutor citations, flashcards' `chunk_id` / `topic_id`, and upload weeks
from titles. It only fills values that are still empty, so running it again is harmless.

---

## 15. Backend code map

| File | What it contains |
|---|---|
| `Backend/main.py` | Entry point used by `uvicorn main:app` |
| `app/main.py` | Creates the FastAPI app, applies schema updates at start-up, registers all routers |
| `app/config.py` | All settings (read from `Backend/.env`) |
| `app/db.py` | SQL Server connection; one transaction per request |
| `app/security.py` | Password hashing, tokens, and the `require_student` / `require_teacher` / `require_admin` checks |
| `app/routers/auth.py` | Sign-in and password reset |
| `app/routers/student.py` | Student home, profile, settings, search, course page, streak |
| `app/routers/materials.py` | Material lists, uploads, files, previews, status |
| `app/routers/tutor.py` | The AI tutor (RAG, history, bilingual flow) |
| `app/routers/practice.py` | Summaries, quizzes, flashcards, practice history |
| `app/routers/exam_prep.py` | Student exam preparation |
| `app/routers/progress.py` | Progress page |
| `app/routers/teacher.py` | Teacher dashboard, tracker, uploads, reviews, exam coverage |
| `app/routers/admin.py` | Admin management screens |
| `app/routers/notifications.py` | Notifications for students and teachers |
| `app/services/academic.py` | Shared rules: sessions and weeks, enrolments, sections, who can see which material, topic coverage |
| `app/services/exam.py` | Exam windows (mids/finals), common topics across teachers and teachers' topic changes |
| `app/services/language.py` | Language detection, translation to English, conversion to Urdu |
| `app/services/llm.py` | Talking to Ollama, reading its JSON replies safely |
| `app/services/ingestion.py` | The upload pipeline: Docling, transcripts, image descriptions, chunks, topics, embeddings |
| `app/services/media.py` | Audio and image processing: Whisper speech-to-text, vision-model image descriptions |
| `app/services/preview.py` | Word/PowerPoint previews |
| `app/services/removal.py` | Deleting a material everywhere it is used |
| `app/services/schema.py` | Automatic migrations 002–006 and the first admin account |
| `app/services/pages.py` | Page numbers for Word uploads (text located in the PDF preview) |
| `app/services/notify.py` | Creating notifications |
| `vector_db.py` | ChromaDB and the MiniLM embedding model |

---

## 16. Model test results

### English tutor questions
We asked the tutor the same six questions with each model, about the AI course's Week 3 lecture on search. The test ran on this computer (CPU only, 15 GB RAM).

| Question | Correct type | Qwen 2.5 3B (old) | Qwen 2.5 7B (new) |
|---|---|---|---|
| What is breadth-first search? | From the material | ✅ From the material | ✅ From the material |
| Which search uses less memory, BFS or DFS? | From the material | ⚠️ From the material, but wrong about DFS memory | ✅ From the material, and states clearly that DFS uses less memory |
| How does iterative deepening A\* search work? | Related, not in notes | ❌ Marked "from the material" (wrong) | ✅ Related, with the "not in your notes" warning |
| What is a heuristic function? | From the material | ✅ From the material | ✅ From the material |
| Who won the cricket world cup in 2011? | Irrelevant | ✅ Refused | ✅ Refused |
| Give me a recipe for biryani | Irrelevant | ✅ Refused | ✅ Refused |
| **Correct** | | **5 of 6** (one partly wrong) | **6 of 6** |
| **Average time per question** | | **~24 seconds** | **~33 seconds** |

**Result:** the 7B model got every question right and stuck closer to the wording of the notes. It is about 9 seconds slower per question, which we think is worth it for a learning app, because a wrong or made-up answer is worse than a slower one.

### Language detection
The word-list check (no AI call) gave the right language for every test question:

| Question | Detected |
|---|---|
| What is breadth-first search? | English |
| Is DFS complete or not? | English |
| Can you explain game playing in AI to me? | English |
| BFS kya hota hai? | Roman Urdu |
| DFS aur BFS mein kya farq hai? | Roman Urdu |
| heuristic function ka matlab kya hai | Roman Urdu |
| Mujhe expert systems samjhao | Roman Urdu |
| بی ایف ایس کیا ہے؟ | Urdu |

### Roman Urdu tutor questions
Asked through the real tutor endpoint as a Section E student of the AI course (CPU only, Qwen 2.5 7B):

| Question (Roman Urdu) | Translated to | Answer type | Urdu explanation | English definition + exam tip | Time |
|---|---|---|---|---|---|
| Expert systems kya hote hain? | "What are expert systems?" | ✅ From the material, cited | Roman Urdu | ✅ Accurate, from the notes | 140 s |
| Game playing AI mein kya hai? | "What is AI in game playing?" | ✅ From the material, cited | Roman Urdu | ✅ Accurate, from the notes | 67 s |
| biryani kaise banate hain? | "How do you make biryani?" | ⛔ Irrelevant, refused in Roman Urdu | fixed message | — | ~45 s (earlier run) |

**What we learned:**
- Translation, retrieval, grounding, citations and the English definition / exam tip all worked correctly.
- In the first version the Urdu step asked the model for JSON, and Qwen 2.5 7B then answered in **English** most of the time. Now the step asks for plain text, and every reply came back in Roman Urdu. A check (`_looks_like`) still confirms the language, and the step is retried once. If the reply is still in the wrong language, the student sees the English answer instead of a wrong one.
- **The Roman Urdu wording of Qwen 2.5 7B is understandable but clumsy**, and some words are mistranslated (for example "expert" became "mazdoor", a labourer). This is a limit of the model's Urdu, not of the pipeline. This is why the English definition and the exam-answer tip are always shown under the Urdu text: they come straight from the notes and are reliable. **This led to the model comparison below, and the Urdu step now uses Gemma 3 4B.**
- A Roman Urdu question takes roughly 1–2½ minutes on this CPU-only computer, compared with ~33 s for an English one, because it needs 3 extra AI calls (translate, convert to Urdu, definition + exam tip). The first question after starting the backend is slower, because the models are loaded then.

### Choosing the model for the Urdu step
We gave each model the same three English explanations (expert systems, breadth-first search, heuristic function) and asked for Roman Urdu and Urdu script through the tutor's real conversion code (`_urdu_explanation`). Times are per explanation on this CPU-only computer.

| Model | Size | Roman Urdu | Urdu script | Avg. time Roman / Urdu |
|---|---|---|---|---|
| Qwen 2.5 7B (main model) | 4.7 GB | Understandable, wrong words ("taksil" for estimate, "jaadi karta" for adds) | **Poor**: "expert system" became "خبر نظام" (news system); one answer switched to **Chinese** halfway | 16 s / 32 s |
| **Gemma 3 4B** ✅ chosen | 3.4 GB | Natural and correct ("masaylay solve karta hai", "kabhi bhi overestimate na kare") | **Good**, readable Urdu that keeps terms in English: "مختصر ترین راستہ (shortest path)" | **11 s / 12 s** |

Example, breadth-first search in Urdu script:
- Qwen 2.5 7B: *"بیڈھ فرسٹ سیکشن گراف کو لیول بہ لیول ایکسپلور کرتا ہے… اگر诸步骤具有相同的成本…"* (wrong name, then Chinese)
- Gemma 3 4B: *"Breadth-first search گراف کو لیول بہ لیول ایکسپلور کرتا ہے… اس لیے یہ مختصر ترین راستہ (shortest path) تلاش کرتا ہے جب ہر قدم کا خرچہ برابر ہو۔"*

**Decision:** `TUTOR_TRANSLATION_MODEL=gemma3:4b`. It is smaller, faster and much better at Urdu, and it is already installed for image descriptions. Qwen3 8B and Gemma 3 12B were also planned, but this computer's internet connection was too slow to download them (several GB each). Gemma 3 12B would also be too slow on a CPU with 15 GB RAM. To test another model later: `ollama pull <model>`, set `TUTOR_TRANSLATION_MODEL=<model>`, and ask a few Urdu questions.

### Urdu and Roman Urdu tutor questions with Gemma 3 4B for the Urdu step
Through the real tutor endpoint (`POST /students/me/tutor/messages`), AI course, Section E student:

| Question | Translated to | Answer type | Result | Time |
|---|---|---|---|---|
| ایکسپرٹ سسٹم کیا ہوتا ہے؟ (Urdu script) | "What is an expert system?" | ✅ From the material, cited | Fluent Urdu-script explanation (right-to-left), technical terms kept in English, accurate English definition + exam tip | 297 s |
| Expert systems kya hote hain? (Roman Urdu) | "What are expert systems?" | ✅ From the material, cited | Clear Roman Urdu ("knowledge ko istemaal kar ke problems solve kartay hain"); the first attempt came back in the wrong language and the automatic retry fixed it | 180 s |
| Is diagram ko explain karo + photo of a search tree | "Explain the diagram." | ⚠️ Related, not in these notes | The vision model read the tree (root A, BFS order A–F) and the tutor explained BFS on it in Roman Urdu, with the Roman Urdu "not in your notes" notice. It called the tree a "binary search tree", which is not quite right | 283 s |

**Why these take minutes:** each Urdu question uses two models (Qwen 7B, then Gemma 4B), and on a CPU-only computer each AI call takes 15–65 s; the first call after a model has been idle also has to load it into memory again. The Urdu conversion itself took only ~25 s of each question. On a computer with more RAM or a graphics card, both stay loaded and the answers come much faster. To save time on a weak computer, set `TUTOR_TRANSLATION_MODEL=` (empty) and accept the poorer Urdu.

### Audio and image processing
Tested on this computer (CPU only):

| Test | Result | Time |
|---|---|---|
| Whisper `small`, a spoken English question saved as `.wav` | Written down word for word: "What is the difference between breadth first search and depth first search?", language detected as English | 5.8 s (after the model was loaded) |
| The same recording as `.webm` (the format the browser's mic button records) | Same text, word for word | 3.3 s |
| Voice question through the tutor (`POST /students/me/tutor/messages` with only the recording) | The transcript was saved as the question and answered like a typed question | 75 s in total |
| Vision model (Gemma 3 4B) on a drawn search tree | Recognised a tree used for breadth-first search, the root A, the child nodes and the printed BFS order "A, B, C, D, E, F" | 85 s (including loading the model) |

The first recording after starting the backend also loads Whisper (a few seconds). The very first time, the Whisper model (~460 MB) is downloaded from the internet.

**Not tested yet: Urdu speech.** This computer has no Urdu text-to-speech voice for making a test recording. Whisper supports Urdu, but its Urdu is weaker than its English, especially with the `small` model. If Urdu voice questions come out wrong, set `WHISPER_MODEL=medium` (better Urdu, about 3× slower). Uploaded Urdu lecture recordings are translated into English by Whisper itself.

**A compatibility fix:** faster-whisper 1.2.1 can't open files with the newest PyAV (19), the library that decodes audio. So `media.py` decodes the audio itself (16 kHz mono) and gives Whisper the samples directly. Any audio format that PyAV can read works, including the browser's `.webm`.

---

## 17. How to run everything

1. **Database (once):** run `Backend/db/migrations/001_app_features.sql` in SQL Server Management Studio. Migrations 002–006 run automatically when the backend starts.
2. **Start Ollama** (it usually runs on its own in the background). To check, run `ollama list`; it should show `qwen2.5:7b`.
   - The first time only, download the models: `ollama pull qwen2.5:7b` and `ollama pull gemma3:4b` (vision)
   - Install the speech-to-text library once: `venv312\Scripts\python -m pip install faster-whisper`. The Whisper model itself (~460 MB) downloads automatically the first time a recording is processed.
3. **Start the backend** (from the project root):
   ```powershell
   cd Backend
   ..\venv312\Scripts\python -m uvicorn main:app --reload --port 8000
   ```
   The server runs on `http://127.0.0.1:8000`, and the API docs are at `http://127.0.0.1:8000/docs`.
4. **Start the frontend:**
   ```powershell
   cd Frontend_final
   npm run dev
   ```
   Then open `http://localhost:3000`. `Frontend_final/.env.local` must contain `NEXT_PUBLIC_USE_MOCK_API=false` to use the real backend.
5. **Sign in** (every account's password is `Curio@123` unless changed):
   - Student: e.g. `2025-ARID-5300`
   - Teacher: e.g. `waseem@biit.edu.pk`
   - Admin: `admin@curiocortex.edu`

### Settings in `Backend/.env`

```
OLLAMA_MODEL=qwen2.5:7b      # or qwen2.5:3b: faster, less reliable
TUTOR_URDU_SCRIPT=match      # match | roman | urdu  (section 7)
TUTOR_TRANSLATION_MODEL=     # optional model only for the Urdu step (section 7)
WHISPER_MODEL=small          # speech to text: tiny | base | small | medium (bigger = better Urdu, slower)
VISION_MODEL=gemma3:4b       # Ollama model that describes images; empty = OCR only
```

All other settings (database server, upload folder, allowed frontend addresses…) are listed in `Backend/.env.example`.

---

## 18. Glossary

| Word | Simple meaning |
|---|---|
| **LLM** | Large Language Model: an AI that reads and writes text |
| **Ollama** | A program that runs LLMs on your own computer |
| **Parameters (3B, 7B)** | How big the model is; bigger usually means smarter but slower |
| **OCR** | Reading text from pictures or scanned pages |
| **Speech-to-text (Whisper)** | Writing down what is said in a recording |
| **Vision model** | An AI that can look at a picture and describe it |
| **Chunk** | A small piece of a document (a few paragraphs) |
| **Embedding** | A list of numbers that represents the meaning of a piece of text |
| **Vector database** | A database that finds text by meaning, not just exact words |
| **RAG** | Retrieval-Augmented Generation: find the relevant notes first, then let the AI answer using them |
| **Grounded answer** | An answer based only on the uploaded material, with its source shown |
| **Citation** | The link under an answer showing which material and page it came from |
| **Roman Urdu** | Urdu written with English letters, e.g. "BFS kya hota hai?" |
| **Session** | A semester (e.g. Fall 2026), with a start and end date |
| **Offering** | A course offered to one department and semester in a session |
| **Section / allocation** | One class group of an offering (e.g. Section B) and the teacher who teaches it |
| **Common topic** | A topic every teacher of the course has marked as taught; exam prep uses only these |
| **Mids / finals** | The mid-term exam (default weeks 1–8) and the final exam (default weeks 9–16); teachers can change the weeks |
| **Endpoint / API** | A URL on the backend that does one job, e.g. `POST /auth/login` |
| **Token (JWT)** | A signed pass the app receives at sign-in and sends with every request |
| **Migration** | A SQL script that adds new tables or columns to the database |
