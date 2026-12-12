# Margam | Antigravity implementation brief

Put this file in the project as docs/BUILD_BRIEF.md. Paste the following instruction once.

> Read docs/BUILD_BRIEF.md completely. It supersedes earlier conflicting design and workflow instructions. Implement the actual working application in this repository. Start Stage 1 now. Keep the whole brief as context. Complete one stage per request, including its tests, screenshots and documentation. Record progress in docs/STATUS.md. End with the exact next instruction. When I say “Continue”, resume at the earliest unfinished gate. Never claim an integration works without evidence.

## Standing instructions for every stage

Build Margam, an independent bilingual study companion for AP and Telangana Engineering EAPCET students searching for EAMCET preparation. Use the convenience of SuperTutor and the daily practice rhythm of LeetCode as references. Create original artwork, copy, interactions and branding. Pilot scope is Maths, Physics and Chemistry, including repeat aspirants. Keep biology extensible but hidden. Let students prepare for AP, TG or both and choose daily subjects independently of full mock coverage.

Inspect existing code, migrations, tests and local instructions first. Preserve user changes. Reuse compatible work. Present a short plan and proceed. Ask only for genuinely blocking decisions. Complete independent work while credentials or content are pending. Track external dependencies explicitly. Never publish, spend money or modify live data without authorization. Commit only your changes locally if Git is configured.

Use Next.js 16 App Router, React 19, strict TypeScript, Tailwind 4, self-managed PostgreSQL with Prisma and Better Auth, Zod, Motion, accessible primitives, KaTeX with unsafe commands disabled, ts-fsrs, Vitest, Playwright and axe. Check compatibility, pin dependencies and commit a lockfile. Prefer server rendering and small interactive components. Store timestamps in UTC. Derive student days on the server in Asia/Kolkata. Use new numbered migrations and reproducible local setup.

Build real persistence. Never simulate login, submissions, email delivery, audio playback or successful saves in production. No dead buttons, placeholder links, random scores, fake activity, fabricated opportunities, ranks, testimonials or countdowns. Hide unfinished actions. Provide meaningful loading, empty, denied, offline, retry and success states. Preserve input on recoverable errors. Distinguish missing data from zero.

## Mandatory architecture for all stages, starting in Stage 1

Use standalone PostgreSQL. Remove every dependency on Supabase, including Auth, hosted functions, client SDKs, storage and environment variables. Use Docker Compose with persistent volume and health check locally. Support any standard PostgreSQL host with TLS in production. Use Prisma migrations and typed queries. Use Better Auth with its Prisma adapter and Next.js handlers under /api/auth, integrating its required schema through migrations. Verify compatible versions and actual callback paths. Configure email delivery via server SMTP and local Mailpit. Never implement custom password cryptography. Use secure HTTP-only session cookies, origin checks, CSRF defenses and session invalidation. Rotate sessions on sensitive changes.

Browser → Next.js server → authorized service → PostgreSQL. Never expose SQL credentials. Separate migration owner, restricted runtime, auth and maintenance privileges. Auth internals are private to the auth service. Enforce row-level security on student data and publication rules on content. Within each transaction set a transaction-local user identity from verified session data using parameterized SQL. Use a non-owner runtime role without BYPASSRLS and deny by default when context is absent. Test connection reuse across users. Never trust submitted user IDs, scores, roles or timestamps. Isolate answer keys, reviewer actions and scheduled jobs from student grants. Use server-only authorization for every route, action, export and file. Sanitize rich content. Avoid logging personal data or tokens.

Provide .env.example with DATABASE_URL, migration connection, BETTER_AUTH_SECRET, BETTER_AUTH_URL, trusted app origin, SMTP settings, sender, job secret and optional Google credentials. Document any additional variables. Keep secrets out of NEXT_PUBLIC_* and Git. Provide seed, migration, backup, restore and rollback commands. If replacing an existing backend, inventory policies, users, files and IDs, rehearse migration on a copy, reconcile counts and permissions and plan secure reauthentication where needed. Never drop live data or assume password compatibility.

## Stage 1 | Art direction, landing page and foundation

Design a student’s well-used study notebook. A hand-drawn continuous green pencil line starts under the wordmark, becomes the cat’s tail in the hero and reappears beside section numbers. Keep it away from text. Use custom illustrations sparingly. Make studying feel calm and grown-up.

- Absolutely no purple, violet, indigo, lavender, glassmorphism, translucent panels, backdrop blur, glowing gradients, floating blobs, generic robot art, emoji navigation or repetitive grids of identical feature cards. Check dark mode, visited links, charts, focus rings and library defaults.
- Use opaque paper #FAF8F0, ink #172B25, forest #125641, white surfaces, muted lines #D7DED5 and marigold #F4B740 with dark text. Use rust sparingly for errors with labels. Dark theme uses charcoal green, off-white text and mint actions. Verify contrast in context.
- Use a distinctive editorial serif such as Fraunces for English marketing headlines, a clean sans such as DM Sans for controls and Noto Sans Telugu with generous line height. Self-host licensed subsets. Use tabular figures for timers. Use an 8 px spacing rhythm, mostly 12–16 px corners, thin rules, restrained shadows, consistent line icons. Avoid wrapping every element in a box.
- At 1440 px use a centered ~1160 px canvas. At 360 px use 18 px gutters and one column. Support 320 px, landscape, tablet, safe areas, keyboard, zoom, reduced motion and 44 px targets. Aim for WCAG 2.2 AA. Test long Telugu labels and equations.

Build / as a complete responsive experience.

1. Header with original path-and-cat mark, Margam, How it works, Practice, FAQ, English/తెలుగు switch and Sign in. Collapse gracefully. Returning students see Open dashboard.
2. Hero split roughly 48/52. Small label “AP & TG EAPCET • Engineering pilot”. Headline “Start with one question.” Draw a mustard pencil underline under “one”. Body “Practise Maths, Physics and Chemistry, take timed tests and come back to the topics you find tricky. In English and Telugu.” Primary “Start preparing” opens setup through authentication. Secondary “Try a question” scrolls to the interactive preview. Keep the primary action visible on small screens.
3. Make the right side a working piece of Margam. An original ginger cat with a cream muzzle, one folded ear and a green pencil tucked behind it leans over an open paper exercise. Tail moves once on interaction. Subject tabs switch the exercise. Allow selecting, checking and reading a reviewed explanation through the server. Use only licensed public preview questions, isolated from scored tests. Keep guest progress ephemeral. Without approved questions, replace this with a working subject planner and rename the secondary action “Plan my day”. Stack directly below the CTA on mobile.
4. Follow with a wide interactive study walkthrough. Toggle Today / Timed test / Revision to demonstrate the real controls with clearly labelled previews. Use a short editorial list linking videos, scholarships and hobby events. Explain how sources are checked. Avoid promises about unavailable features.
5. Include accessible FAQ covering both exams, language, guest access, privacy, source review and independence from exam authorities. Finish with Margi asleep on books, a single signup action and working privacy, terms and support destinations using owner-approved details. Flag missing policy copy before launch.
6. Add metadata, social preview, favicon, error and missing-page views. Lazy-load heavy media. Target mobile LCP ≤2.5 s, CLS ≤0.1 and INP ≤200 ms. Distinguish lab estimates from measured field results.

Prepare reusable components and app shell. Desktop order is Dashboard, Tests, Flashcards, Playlists, Scholarships, Events & Workshops, Settings. Mobile tabs are Home, Tests, Cards, Videos, Explore. Explore exposes both Scholarships and Events & Workshops with distinct URLs. Include a direct scholarships shortcut on Home. Keep active state, browser Back and deep links working. Gate unfinished routes during development.

Pass when both hero paths, keyboard navigation, theme and language switching work. Capture desktop and phone screenshots and refine typography, spacing and cat placement after visually inspecting them.

## Stage 2 | Authentication, consent and a speaking Margi

Build /login, /signup, /auth/callback, /forgot-password, /reset-password, /onboarding and /settings. Provide real email/password signup, confirmation, resend cooldown, login, password visibility, recovery, expiry handling and logout. Add Google only when configured and tested. Support password managers and paste. Use Better Auth with database-backed sessions, server-validated identity and protected mutations. Allow only safe local return paths. Clear private caches on logout. Avoid account enumeration. Rate-limit abuse. Document exact local and hosted callback URLs and SMTP setup. Route incomplete profiles to setup and returning students to their destination without loops.

Offer a public guest preview. Before collecting personal details, use a minimal age-band gate and readable privacy notice. For minors implement a separately verified guardian approval flow under an owner-reviewed policy before personal storage or tracking. Minimize temporary consent data, expire invitations, use single-use tokens, record policy version, scope and revocation. A student checkbox alone cannot grant approval. If verification is unavailable, retain guest mode and block protected writes. No advertising, public student profiles, precise location, unnecessary birthdates or automatic guardian reports. Require privacy review before release.

Onboarding feels like a short conversation. Show one decision at a time, Back, progress, optional Skip and editable final summary. Persist permitted drafts and resume after refresh. Never force speech or wait for animation.

1. Choose English or తెలుగు and try the voice. “Hi, I’m Margi. What should I call you?” Accept a nickname or skip.
2. Choose Intermediate first year, second year, repeat aspirant or other, then target year and AP, TG or both. Explain the choice. Allow undecided year.
3. Pick at least one daily subject, then optional topics that feel difficult. Explain full mocks retain their official structure.
4. Choose optional study minutes and preferred video language. Ask interests with selectable illustrated choices including coding, robotics, music, dance, sport, art, writing, volunteering, photography and entrepreneurship. Optional broad district for local discovery, with online-only option.
5. Show an editable plan. Example only if supported by selections, “Anu, let’s start with Physics. I’ll also look for photography workshops.” Save once transactionally and open Dashboard. Editing settings later updates recommendations without erasing history.

Draw Margi as reusable layered SVG with consistent silhouette, paws, eyes, ears and mouth. Animate idle blinking, listening visually to selections, thinking, speaking, encouragement and celebration. Never imply the microphone is active. Provide always-readable captions, Speak, Replay, Stop, Mute, speed and remembered opt-in. Default silent. Start audible speech on user gesture. Use en-IN and te-IN, handle delayed voice lists and unavailable voices. Prefer approved bundled human recordings for common lines and local speech synthesis for personalized lines. When no suitable local voice exists, play a matching generic recording with full personalized captions or explain text-only mode. Never silently switch languages or send personal details to remote speech. Cancel stale utterances on edits, navigation and mute. Animate mouth only during actual playback. Announce the full line once to assistive technology. Respect reduced motion. Document recording filenames, licensing and missing lines. Test real sound on Android and iPhone.

Make “Ask Margi” useful throughout the app. Provide quick questions and simple bilingual intent matching. Support “What should I study next?”, “What is my streak?”, “Why did I get this wrong?”, “What is due?”, “When is my exam?” and “Find workshops I like”. Resolve from authorized live queries and reviewed bilingual templates. Link to the relevant action and cite the source of exam facts. Explain a recommendation using actual evidence. If data is missing, say what is unknown. Suppress hints, answers, voice and interruptions during mocks. No unrestricted chatbot or fabricated facts.

Pass with fresh signup, verification, reset, logout, expired link, denied consent, resumed setup, two isolated accounts and audible playback plus a no-voice fallback. Record which devices were actually heard.

## Stage 3 | Dashboard and daily practice

Make /dashboard the first signed-in screen. Above everything except the compact greeting and exam selector, show daily streak AND Question of the Day for every chosen subject. Desktop uses a narrow streak panel beside a wide exercise panel. Mobile uses a compact streak strip immediately followed by all chosen subject tabs with completion markers and the active question. No oversized welcome banner. Display solved/available and distinguish unavailable subjects. Start on the first unfinished subject.

Streak shows current, longest, seven labelled days and expandable monthly activity calendar. Count one day for any submitted daily answer, completed nonempty test or rated review. Opening the site never counts. Use a unique student/day activity record. Yesterday’s streak remains current until today ends. A missed full day resets it. Avoid guilt messages. Award completion separately from correctness.

Persist one assignment per exam/year/subject/IST date using a unique constraint, immutable reviewed question version and conflict-safe creation. Prefer least recently used eligible questions. Reuse compatible questions for dual targets with clear labels and deduplicate credit. Switching targets never destroys history. Changes to subjects update visible tabs. Never substitute unrelated material. Show availability and next reset. Archive earlier assignments as practice without backdating credit.

Exercise view includes chapter, difficulty, accessible maths, diagrams with alt text, radio choices, submit, bookmark, report issue and next subject. Grade on server. Lock first scored answer, reveal reviewed steps and allow separate unscored retries. Never expose solutions before submission in HTML, JSON, caches or source maps. Show a useful next action after completion.

Below today show resume, cards due, recent mistakes, subject performance with denominators, recommended lesson, scholarship deadlines and matching events. Prioritize one primary action using unfinished daily work, due cards, then weak topics with sufficient evidence. Explain the choice. Avoid empty charts. Show exam countdown only for a confirmed applicable date. Label multiple sessions clearly.

Pass concurrent submissions, refresh, wrong answer, no bank, dual targets, missed days and 23:59 to 00:00 IST tests.

## Stage 4 | Tests and review

Build /tests, /tests/[id], /attempts/[attemptId] and /attempts/[attemptId]/result. Separate full mocks, subject tests, chapter practice and previous attempts. Filter by target, year, topic, difficulty and duration. Only label a mock exam-pattern when the current reviewed blueprint and sufficient unique licensed questions exist. Explain unavailable modes. Never silently shorten a full paper. Allow custom practice with clear rules.

Before start show instructions, language coverage, marking, duration and confirmation. Snapshot blueprint, question versions and shuffled order. Use server start/deadline and an expiry job plus lazy finalization. Recover remaining time after reload. Support subject switching, numbered palette, answered/unanswered/unvisited/flagged indicators with icons and labels, clear response, mark for review, previous, save and next. On phones use a collapsible palette and sticky controls. Keep screen uncluttered.

Autosave each change with revision checks, explicit Saving/Saved/Offline states, retry and reconciliation. Handle duplicate tabs and stale writes. Warn about unsaved changes. Never accept answers arriving after expiry. Final submission summarizes unanswered and flagged counts. Finalize atomically and idempotently, including timeout. Score entirely from stored rules. No premature answer access via another endpoint or overlapping public preview.

Results show marks/max, attempted, skipped, correct, incorrect, accuracy among attempted, topic breakdown, elapsed time and reviewed explanations. Handle zero denominators. Filter mistakes, save revision items and retry as a new attempt. Flag withdrawn items and document rescoring. Never predict ranks from insufficient evidence.

Pass interrupted connections, reload, clock tampering, double submit, timeout while closed, cross-account access, insufficient bank and hand-calculated fixture comparisons for two distinct blueprints.

## Stage 5 | Revision and videos

/flashcards lists decks by subject, chapter, language, due and new counts. Study one card at a time. Reveal with button or keyboard, then rate Again, Hard, Good or Easy. Use ts-fsrs server-side, persist scheduling state and immutable review log atomically. Deduplicate retries, support suspend, resume and review history. Show next due and session summary. Offer related reviewed cards from mistakes. Never auto-publish generated cards.

/playlists supports subject, chapter, teacher, medium, duration where known, saved and continue watching. Show creator, source and verification date. Load official YouTube player only after explicit interaction and appropriate consent. No autoplay or downloading. Save video ID and position when supported and permitted. Provide manual completion and direct YouTube link if embedding fails. Link lessons to relevant practice. Distinguish watched from mastered.

Pass scheduling persistence across devices, duplicate reviews, keyboard reveal, blocked embeds, saved lessons and resumed playback.

## Stage 6 | Scholarships, Events & Workshops, administration and release

/scholarships has search, state, education level, deadline, open status and saved filters. Show sponsor, award terms, eligibility, documents, deadline with timezone, verification date and official application link. Say “Check eligibility” when evidence is incomplete. No sensitive document collection. Allow private saved/applied tracking. Handle rolling, unknown and closed separately.

/explore combines events and workshops in one searchable calendar/list. Include academic, arts, coding, sport, culture, volunteering, competitions and career activities. Filter interest, format, cost, district, date and age suitability. Provide For you and Browse all. Rank eligible upcoming items by matching tags, preferred mode/location and nearest date. Explain matches, e.g. “Because you selected music”. Without hobbies show upcoming items. Never infer exact location. Show organizer, timings, fee, registration deadline, age rules, venue or online mode and official registration. Save, export ICS and report suspicious listings. Hide canceled or unsafe listings and flag changes on saved items. External registration is never marked successful automatically.

Build protected /admin with importer, review queue, preview, approve, reject, withdraw, expiry, broken links, duplicate resolution and audit trail. Separate editor, teacher reviewer and admin permissions. Bootstrap first admin via documented private command. No self-escalation. Include secure scheduled jobs for expiry, links and attempt finalization with retries and run logs. Reject nonpublic URLs and revalidate redirects against private networks. Retry transient failures and flag uncertain links for review. Hide confirmed broken or expired listings. A working URL alone cannot verify a claim.

Settings includes editable profile, interests, exams, voice, theme, language, consent withdrawal, session controls, authenticated data export and reauthenticated deletion with clear retention information. Test cascade cleanup and revoked access. Provide deployment, monitoring, incident, backup restore and content maintenance instructions.

Pass unauthorized admin denial, import rollback, expired opportunities, changed hobbies, ICS timezone, export isolation and deletion. Run the entire student journey from an empty database.

## Content contract | generate actual blank templates and import tools

Create UTF-8 CSV headers and JSON examples in development fixtures only. Supply a data dictionary, validation CLI, dry run, row errors, idempotent upsert by external ID/version, transactional import and publication workflow. Every published resource needs external_id, version, source_url, source_title, rights_basis, verified_at, reviewer_id, status, is_sample, language and optional valid_until. Store bilingual variants under a shared ID. Drafts can lack verification. Only authorized review sets verified. Display source and last checked wherever used, deferring revealing citations until grading if needed.

Additional columns by file

- exams.csv — exam_code, year, stream, fact_type, value_json, effective_from, official_notice_page. Store dates, syllabus and scoring blueprints separately by cycle. Never assume AP and TG match.
- topics.csv — subject, chapter_id, topic_id, syllabus_version, title
- questions.jsonl — exam_tags, topic_id, difficulty, stem, options_with_stable_ids, correct_id, explanation, diagram_ref, alt_text, teacher_signoff, permitted_use
- decks.csv — deck_id, topic_id, title, description
- cards.csv — deck_id, front, back, explanation
- playlists.csv — playlist_id, creator, title, topic_id, medium, duration_if_known, embed_checked_at
- scholarships.csv — title, sponsor, states, level, award_terms, eligibility, documents, deadline_kind, closes_at, application_url
- events.csv — title, organizer, type, tags, age_rules, mode, district, venue, starts_at, ends_at, timezone, fee_terms, register_by, registration_url
- mascot.csv — intent, locale, template, allowed_variables, fallback, pose, recording_ref, review_state

Owner supplies current official notices for each exam/year, licensed teacher-reviewed questions and explanations, reviewed cards, real playlist links, official scholarship and event notices, approved translations, recordings and policy/contact details. Never reproduce unauthorized papers. Internal original scripts may use internal provenance. Do not publish unreviewed translations. Missing content must leave fully functional empty states.

## Gates after every stage

1. Run clean install, migrations on fresh and upgraded databases, strict typecheck, lint, unit, integration, actual PostgreSQL permission tests, Playwright, axe, locale parity, link checks and production build. Document exact commands and results. Mark blocked checks explicitly.
2. Test guest, student A, student B, revoked consent and privileged roles. Check direct URL/API bypass, forged IDs, response payloads, auth redirects, retries and refresh. Keep samples visibly marked SAMPLE in isolated development fixtures. Production must reject sample imports and exclude them server-side even if a browser flag is changed.
3. Put interface copy in en.json and te.json with identical keys. Maintain docs/te-review.md. Review dynamic content separately. Label missing translations and offer the available language. Test both languages and themes at 360, 390, 768 and 1440 px. Inspect screenshots, keyboard order, focus return, screen reader labels and reduced motion.
4. Walk every visible action. Fix broken links, overflow, misleading copy, unsaved state and console errors. Never weaken tests. Distinguish mocked provider checks from live verification.
5. Deliver changed files, migration notes, screenshots, test evidence, setup steps, unresolved issues and next stage. Maintain README, .env.example, docs/STATUS.md and docs/RELEASE.md. At the end issue a go/no-go decision with outstanding human checks. Never call an untested deployment ready.
