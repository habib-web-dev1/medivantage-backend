# MediVantage | Portfolio polish decisions

Decision date 2026-12-13 · Production release · Applies to both repositories

## Implementation record

The homepage sample works without the API. For the connected walkthrough, use the matching demo API and NEXT_PUBLIC_DEMO_FIXTURES=true. Both repositories document setup in README.md. The frontend keeps the original demo shortcuts by default. Use fictional records only.

- Browser verified a sample confirmation, role switching, a completed visit and reset. The patient demo booked 11 AM while the previously reserved 10 AM slot was disabled. The doctor approved the request and the patient saw Confirmed. Sign-out, directory selection, sign-in and a full reload preserved the chosen doctor on return.
- Local API verification used a temporary database and two Socket.IO clients. Both appointment events arrived, the queue and patient list agreed and the completed visit returned a PDF. A serverless API without persistent sockets uses a 30-second foreground refresh fallback.
- Eight frontend tests cover role switching, direct and preselected booking, unavailable doctors, the signed-out redirect, local tracker rollover across users, PDF failure and retry, and the disconnected socket fallback. Two database tests cover competing bookings, cancellations, repeat seeding and preservation of unrelated visits.
- The admin UI prioritizes pending doctors. Disease management remains API-only. A new admin disease editor is outside this release.
- Deployed the backend first. A read-only production check confirmed the unique partial index and zero duplicate active slots. No demo records were added to production.

## Product direction

Make one appointment easy to follow from both sides. The [featured portfolio card](https://ahsan-habib.vercel.app/#medivantage) promises patient booking, the doctor queue and the API connecting them. The [live demo](https://medivantage.vercel.app) should demonstrate that promise within 90 seconds, without asking a reviewer to register or supply health information.

Success means a first-time visitor can identify the same fictional visit in both dashboards, understand its status and see what happens next. Keep the existing Next.js, Tailwind, React Query, Express, MongoDB and Socket.IO stack. Preserve existing routes and all three roles.

## P0 — Make the walkthrough reliable

1. **Carry the doctor into booking.** The directory writes selectedDoctorId to session storage. No reader was found in the frontend source and BookingForm initializes doctorId empty. Use /patient/bookings?doctorId=… as the single source for this handoff. Preserve the return path through login for patients. Open the form, match against the loaded directory and preselect the doctor. Let the patient change it. If unavailable, explain and show the picker. Remove the unused storage write. Test direct entry, signed-out entry, refresh and stale IDs.
2. **Provide a reproducible demo.** Login already has patient and doctor shortcuts. Reuse them. The backend README and package script reference src/scripts/seed.ts, absent in this checkout. Restore a repeatable demo-only fixture command with a fictional patient and doctor, one pending visit and one completed visit with a sample PDF. Use relative dates. Run only against a dedicated demo dataset. Never clear unrelated records. Verify two runs leave one copy of each fixture. Keep a clearly labeled sample walkthrough usable when the API is waking up.
3. **Make booking outcomes unambiguous.** BookingForm currently offers a static time list. Show doctor, date, local time and timezone together before submission. Disable past times and prevent repeat submission. Check availability on the server and enforce one active booking per doctor and instant atomically. Handle a conflict by preserving the doctor and date and offering fresh times. Test simultaneous requests and reuse after cancellation.
4. **Establish a test baseline.** Both TypeScript checks passed. Frontend lint reported two warnings and no errors. Jest and Vitest found zero tests and both scripts allow that result. Add the handoff and booking tests above, then remove --passWithNoTests from both scripts. Use isolated test data. Verify CI actually runs each suite.

## P1 — Redesign the first impression

Replace the long sequence in medivantage-frontend/src/app/page.tsx with four sections. Keep the navigation visible and put sign-in within easy reach on mobile.

| Section | Decision |
| --- | --- |
| Hero | Use “One appointment, from booking to follow-up.” Lead with **Try patient demo** and **View doctor queue**. Keep registration and directory links secondary. |
| Interactive preview | Beside the headline on desktop and below the actions on mobile, show a labeled sample visit with Patient and Doctor tabs. Reuse real appointment components. Keep the same date, time and status when switching perspectives. This preview uses fixtures and makes no live changes. |
| Walkthrough | Show three steps with actual product views. Book a visit, confirm it in the queue, open the completed visit’s sample prescription. Clearly distinguish the completed example from the pending visit. |
| Explore | Link to doctors, medicines and symptom matching. Include a concise admin overview and footer. Keep implementation details in the portfolio case study. |

Remove the hardcoded counters, “100% Secure & Encrypted” claim and unattributed endorsements. Use sample labels wherever data is illustrative. Describe symptom matching as rule-based and informational. Avoid diagnosis or probability claims. Keep the primary content visible without scroll-triggered animation.

### Visual system

- Extend the medical blue tokens in src/app/globals.css. Use deep navy text, cool off-white backgrounds, white surfaces and medical blue actions. Reserve amber, green and red for meaningful states. Pair color with text and an icon.
- Use a 1200px content limit, 24px desktop gutters, 16px mobile gutters, an 8px spacing rhythm and 12px panel corners. Use 48–56px desktop and 32–36px mobile hero type, 16px body and at least 14px for operational labels. Prefer fine borders and one subtle shadow on the preview.
- Share page headings, buttons, status badges, form errors and loading/empty/error states. Start with AppointmentCard and existing skeletons. Make keyboard focus visible, support reduced motion, maintain 4.5:1 body contrast and provide 44px touch targets. Check both themes. Avoid nested cards and automatic counters.

## P1 — Signature feature: visit timeline

Use the existing Appointment model as the source of truth. Show requested, confirmed and completed stages with a separate cancelled outcome. Mark the current stage and show one relevant next action. Only show timestamps actually recorded. Show a PDF link only when available. No separate timeline database is needed.

- **Patient** — Lead with the next visit, then recent appointments and prescriptions. With no upcoming visit, offer Find a doctor. Keep Book Appointment and Recent Appointments easy to find using the portfolio’s wording.
- **Doctor** — Lead with Appointment Queue. Separate pending requests from today’s confirmed visits, order by scheduled time and keep confirmation and prescribing actions close to each row. Use stacked rows on phones.
- **Live updates** — On booking or status change, refresh affected React Query lists and counts through the existing socket integration. Refetch on reconnect and window focus. Verify in two separate browser contexts that confirmation updates the patient view without a reload or duplicate notifications.
- **Demo navigation** — Offer “See the doctor view” in the demo walkthrough. Use the existing doctor sign-in flow and clear previous role data on transition. Restrict instant tab switching to the sample preview. Keep admin out of public demo shortcuts.

## P2 — Finish the supporting screens

| Area | Decision and acceptance check |
| --- | --- |
| Doctors and medicines | Preserve filters in the URL and offer Clear filters. Back from a detail page restores the list. Distinguish no matches from a failed request. |
| Symptoms | Share one input and result component between the modal and patient page. Explain matched symptoms in plain language and provide a path to the doctor directory. |
| Prescriptions and tracker | Show the visit date beside each PDF, with retry on failure. Label daily checkmarks as device-local while MedicineTrackerItem uses local storage. Verify day rollover and separation between users. |
| Admin | Prioritize pending doctor verification and retain user and medicine management. Add responsive rows, clear action feedback and empty states. Reconcile the original disease management requirement with the API and missing admin page before expanding scope. |
| Auth and navigation | Keep demo options distinct from normal sign-in. Use consistent theme controls, active navigation and field-level errors. Check keyboard navigation and mobile menu dismissal. |

Defer chat, payments, video visits, new AI features and a framework rewrite. Ship the appointment story first.

## Release checklist

- [x] Run TypeScript and production builds in both repositories, frontend lint and both test suites. Record actual test counts.
- [x] At 360, 768 and 1440px check public pages, login, registration and each dashboard in light and dark modes. Verify no horizontal overflow, clipped dialogs or hidden actions.
- [x] Run the 90-second walkthrough from a fresh browser. Also exercise slow API, empty queue, cancelled visit, unavailable slot, disconnected socket and failed PDF download.
- [x] Refresh portfolio homepage, patient and doctor screenshots together using fictional data. Verify the live link, walkthrough labels and case study match the shipped UI.
- [x] Update both READMEs and include the plan in each repository under docs/portfolio-polish.md.

## Release verification

- Verified patient, doctor and admin dashboards, admin users, admin doctors and the medicine catalogue at 360, 768 and 1440 CSS pixels in light and dark modes. Checked document width and visually inspected representative mobile screens. These were browser simulations, not physical devices.
- Used temporary local fixtures to verify doctor approval, disabling and restoring a fictional account, updating catalogue stock, and refreshing counts after a delayed stats response. Fixed the broken reports shortcut and removed unsupported growth and engagement metrics.
- Confirmed an empty queue filter, cancellation and a reserved time. A simulated HTTP 503 displayed a retry control. The automated retry test verified the download action on recovery. The disconnected socket test used a simulated clock and verified foreground polling and reconnection.
- Captured fictional homepage, patient, doctor and admin screenshots and corrected the reversed dashboard references in portfolio-v2. The portfolio includes the homepage preview and two role views.
- Verified the live homepage, doctor and medicine directories, login and registration at all three widths in both themes with zero horizontal overflow. Automated browser actions completed the sample flow after reload in under 90 seconds. Connected booking and admin actions used isolated local data.
- Verified https://medivantage.vercel.app/ and the sample PDF. Confirmed the updated walkthrough and app link on https://ahsan-habib.vercel.app/ and matched all five published image hashes to the local files.
