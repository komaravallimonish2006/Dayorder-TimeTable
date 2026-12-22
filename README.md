# DayOrder

An offline-ready Progressive Web App for **I MCA Gen AI - D** students at SRM Institute of Science and Technology (Kattankulathur, Regulations 2025).

Live app: https://dayorder-app.vercel.app

## Features

- **Timetable (Day Order 1–5):** Automatically resolves today's Day Order from the official 2026–2027 academic calendar, highlights current and upcoming periods, supports manual overrides, full-week matrix view, and one-tap `P / A / OD` attendance logging.
- **Academic Calendar (2026–2027):** Odd and even semester dates with Day Order badges, working day numbers, holidays, examination milestones, countdowns, and personal assignment deadlines.
- **Subjects:** All enrolled Semester II courses (including dynamic Discipline Elective batch switching for AR/VR, Gen AI & LLMs, and IoT Cloud), credits, faculty codes, syllabus progress, weighted scores, attendance buffers, and prescribed textbooks.
- **Syllabus Tracker:** Unit-wise checklists covering every theory topic and lab exercise with exam-scope filtering (`CT1`, `CT2`, `Model`).
- **Marks Tracker:** Self-entry table for `CT1`, `CT2`, `Model`, `CLA-4`, `Final`, and custom quizzes/assignments using official CLA weightages, plus a live target-score calculator.
- **Student Profile & Settings:** Editable name, register number (one-tap copy), section, room, program, semester, email, and faculty advisor. Light and dark glass themes, attendance toggle, and JSON backup/restore.

## Tech Stack

- React 19 + TypeScript 5.7
- Vite 6
- Tailwind CSS v4 (`@tailwindcss/vite`)
- Lucide React icons
- Local-only persistence via `localStorage` (no backend or database)
- Service worker (`public/sw.js`) with network-first HTML caching for smooth PWA updates
- Deployed on Vercel

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run build
npm run preview
```

## Privacy

All personal details, marks, syllabus progress, attendance logs, and custom deadlines are stored strictly in each user's browser (`localStorage`). Use **Profile & Settings -> Export JSON** to create a backup or move data between devices.
