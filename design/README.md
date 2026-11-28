# LifeHub redesign: Life Assessment

Working notes from the brainstorm. Nothing here is wired into the app yet.

`life-assessment-mockup.html` is a clickable mockup of the new dashboard. Open it in a browser;
it has its own layouts for iPhone, iPad portrait and iPad landscape. All numbers are sample data
and reset on reload.

## Decisions so far

- **Evolve LifeHub**, don't start a new app. Sync, encryption, data and tests stay. The current
  screens are too long on a phone, waste the iPad's width, and treat every card the same; the
  redesign fixes usability, not only looks.
- **Seven fixed domains:** University, IELTS, Gymnastics, Calisthenics, Habits, Goals, Wellbeing.
- **Phone and iPad** are the targets. Phone: bottom tabs (Today, Domains, Log, Plan, More).
  iPad: sidebar plus a 2-column (portrait) or 3-column (landscape) grid.
- **The other areas stay** (Health & Food, Reading, Projects, Finance, Social, Memories,
  Movies & Series, Journal) under "More". They keep their pages and don't count toward the Life Score.
- **No XP, levels or badges** in the new design.
- **Track everything, with full control:** every number says where it comes from.
  - *Measured*: worked out from logs (habit check-ins, study minutes, mock test bands, best sets).
  - *Self-rated*: given once a month in the assessment (exam readiness, technique, form, how you feel).
  - *Stage*: skills sit on a ladder (Learning, Practicing, Consistent, Mastered) that you set.
- **Life Score** is a weighted average of the 7 domains. You set the weights; anything above 1×
  becomes the month's main focus.
- **Monthly assessment** saves a snapshot. It powers "vs last month", the radar overlay and the trend.
- **Goals show pace**, not a verdict: progress from your starting point next to the share of time used.
- **Real units where they exist:** IELTS in bands, GPA out of 20, pull-ups as a count.

## Known limits

LifeHub is a web app installed to the home screen. On iPhone and iPad it can't read Apple Health
(steps and sleep are typed in) and can't show home-screen widgets. Wrapping it as a native iOS
app later (for example with Capacitor) would unlock both.

## Open questions

- Which parts of the mockup to change before building it into the app.
- Starting values for the goals (GPA 16.0, Band 5.5, 3 pull-ups in the mockup) and real targets.
