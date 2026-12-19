# StudyPulse — Smart Student Study Planner

A modern, responsive, framework-free Student Productivity Platform built with **HTML5**, **CSS3**, **Vanilla JavaScript (ES6+)**, **Chart.js**, and **Lucide Icons**. All data is persisted locally in the browser using `localStorage` with validation, JSON backup export/import, and automatic demo seeding.

## Features

- **Dashboard**: Dynamic greeting, live date/day, KPI stat cards (subjects, total study hours, completed/pending assignments, overdue badge), weekly study activity chart, today's schedule with inline completion toggles, subject progress bars, upcoming exams, study streak, quick actions, and smart recommendations preview.
- **My Subjects**: Full CRUD for subjects (name, course code, instructor, color swatches), chapter/topic checklist management, live completion percentages, search, and status filter tabs.
- **Study Timetable**: Weekly and daily views, add/edit/delete study sessions, subject color coding, priority badges, live overlap conflict detection, completion toggles, and drag-and-drop rescheduling across days.
- **Assignments**: Full CRUD with description, subject link, deadline, priority (`Low`/`Medium`/`High`), filter tabs (`All`, `Pending`, `Overdue`, `Completed`), search, sorting (`Due Soonest`, `Due Latest`, `Highest Priority`), and upcoming deadline pills.
- **Focus Room (Pomodoro Timer)**: 25m focus / 5m short break / 15m long break presets, customizable durations, animated SVG circular countdown, subject selector, accurate wall-clock timing that handles tab visibility changes (`visibilitychange`), Web Audio completion chime, optional browser notifications, mini active-timer banner on other views, and persistent focus logs.
- **My Notes**: Split-pane notes editor with subject filtering, search, pin/unpin, debounced auto-save, creation/modification timestamps, word counter, and delete confirmation.
- **Exam Planner**: Chronologically sorted exams with live Days / Hours / Minutes countdowns, room/location, preparation notes, and interactive syllabus unit tracker.
- **Study Analytics**: 100% live Chart.js visualizations powered by actual saved data — weekly study hours bar chart, subject-wise distribution doughnut chart, 30-day productivity trend area chart, and assignment status breakdown.
- **Smart Recommendations**: Rule-based JavaScript engine analyzing daily goal progress, overdue tasks, approaching deadlines, upcoming exams, lowest chapter completion, and least studied subjects.
- **Settings**: Student profile & daily study target, Dark/Light theme switcher, sound & browser notification toggles, JSON export/import backup, Load Demo Data, and Clear All Data.

## Folder Structure

```text
student-study-planner/
├── index.html
├── README.md
├── css/
│   ├── style.css
│   ├── components.css
│   ├── dashboard.css
│   └── responsive.css
├── js/
│   ├── storage.js
│   ├── ui.js
│   ├── recommendations.js
│   ├── dashboard.js
│   ├── subjects.js
│   ├── timetable.js
│   ├── assignments.js
│   ├── focus.js
│   ├── notes.js
│   ├── exams.js
│   ├── analytics.js
│   ├── settings.js
│   └── app.js
└── assets/
    ├── images/
    │   └── logo.svg
    └── icons/
        └── favicon.svg
```

## How to Run Locally

1. **Direct Browser Open (no server required)**:
   Double-click `index.html` to open it in Chrome, Edge, Firefox, or Safari.
   *(StudyPulse uses an ordered namespace architecture instead of ES module imports, so it works cleanly over both `file://` and `http://`.)*

2. **Optional Local HTTP Server (recommended)**:
   - Using VS Code **Live Server**: Right-click `index.html` → *Open with Live Server*.
   - Or using Python:
     ```bash
     cd student-study-planner
     python -m http.server 8080
     ```
     Then visit `http://localhost:8080`.

> **Note**: Chart.js, Lucide Icons, and Google Fonts load from CDNs when online. If offline, core planner functionality still works without crashing, and chart containers display a clear fallback message.

## Data Storage & Privacy

- All data is stored strictly in your browser under the LocalStorage key `studypulse_planner_v1`.
- No backend or authentication server is used (and LocalStorage is not meant for multi-user security).
- Use **Settings → Export JSON** to back up or migrate your planner data.
