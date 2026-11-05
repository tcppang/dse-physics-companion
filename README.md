# DSE Physics Companion

A notes website for HKDSE Physics students. Students sign in with their school Google account (@plklsp.edu.hk), work through flashcards, and rate each one **Again / Not sure / Confident**. The ratings decide when each card comes back for review, and each topic's checklist shows which cards are mastered.

The deck has **314 flashcards** in five units. 211 come from the `hkdse-physics-flashcards/cards.json` export, 40 from the `radioactivity-update` add-on, and the 63 Wave Motion cards were written for this app in the same format:

| Unit | Cards | Topics | Formula cards |
|---|---|---|---|
| Heat and Gases | 42 | 5 | 8 |
| Mechanics | 81 | 7 | 18 |
| Wave Motion | 63 | 7 | 9 |
| Electricity and Magnetism | 88 | 9 | 24 |
| Radioactivity and Nuclear Energy | 40 | 4 | 7 |

Each card has:
- **Question side:** the question, the diagram with the answer parts removed, and a **quick check** (tap an option and see right or wrong straight away).
- **Answer side:** the Chinese term, the answer, the full diagram, and the quick-check answer with its explanation.
- **Formula cards** also show the formula, a **GIVEN / NOT GIVEN** badge (whether it's on the DSE formula sheet) and the symbol list.

Students can filter a unit by topic, or show formula cards only. Teachers can filter the dashboard by unit and by topic.

## Two roles: student and teacher

| | Student | Teacher |
|---|---|---|
| Signs in with | school Google account (@plklsp.edu.hk) | an email on the teacher list (school or personal Google account) |
| First sign-in | chooses class and class number (once; can change later) | nothing to set up |
| Sees | notes, ratings, own checklist | **class dashboard**, plus the notes |
| Can read | only their own progress | every student's progress (read-only) |

### Making someone a teacher

Add their email in **two** places, then deploy again:
1. `teacherEmails` in `public/js/config.js`. This decides which screen they see.
2. The list inside `isTeacher()` in `firestore.rules`. This is what actually gives access to student data, so a student can't make themselves a teacher.

### The student list

In the dashboard, tap **Student list**, choose your Excel (.xlsx) or CSV file, check the summary, then tap **Replace the student list**.

- The file needs a header row with an **Email** column. Group, Form, Class, Class Number, English Name, Chinese Name and Student ID are read if present. Every sheet is read, and duplicates are merged.
- Students on the list get their physics group, class and number automatically, so they skip the "which group" question.
- The dashboard shows **every** student on the list, including those who haven't signed in ("Not signed in").
- Once a list exists, school accounts that aren't on it see "You're not on the physics student list".
- Uploading again replaces the whole list. Do this at the start of each school year, or when students change groups. Progress is kept, because it's linked to the student's email.
- The list is stored in the database, never in the website files. Only teachers can read the whole list; each student can read only their own entry.

Keep the Excel file itself private. Don't put it in the `public` folder.

### The teacher dashboard

- **Summary:** number of students, how many were active in the last 7 days, average % of cards mastered, ratings this week, and how many haven't started.
- **Hardest cards:** every card sorted by the share of students whose latest rating was Again or Not sure, with a coloured bar of the latest ratings and the total Again presses. Re-teach the cards at the top. Tap a card to see which students rated it Again or Not sure, or haven't rated it.
- **Students:** class, number, name, cards mastered, cards still learning, overdue reviews, ratings in the last 7 days, and last active. Each column is sortable. Tap a student for a card-by-card breakdown.
- **Filters:** by physics group, and search by English or Chinese name, email or student ID.
- **Download CSV:** opens in Excel, with one row per student and their latest rating on every card.

The dashboard loads data when it opens. Tap **Refresh** to fetch the latest.

### Student view (for teachers)

Tap **Student view** in the top bar to use the app exactly as a student sees it: Today, Learn, Review, Goals,
Badges, boss battles and amendments. A yellow bar at the top shows you are in the student view.

- **Practice only.** Your answers, streak, XP and badges in the student view are kept on that device only
  (browser storage). Nothing is written to Firestore, so no student's record, the amendments queue or any
  class's challenge total changes, and you never appear on the dashboard.
- **Real class settings.** It reads this week's focus units and the class-challenge totals, so the Goals tab
  looks as it does for students. You pick which group's challenge to see the first time.
- **Start again** clears your practice data on that device. **Back to teacher view** returns to the dashboard.
- Signing out also leaves the student view.

## XP, levels, quests, class challenge and boss battles

**XP and levels**
- **XP:** each review gives 10 XP, +5 if the quick check was right, and +5 if the card was due (rewarding spaced review over cramming). Bonuses: +20 for the daily goal, +50 per weekly quest, +100 for a boss's first defeat.
- **Levels:** level *n* needs 50·n·(n−1) XP (Level 2: 100, Level 5: 1,000, Level 10: 4,500, Level 20: 19,000). The titles are Newcomer, Lab Assistant (3), Experimenter (5), Researcher (8), Lecturer (11), Professor (15) and Nobel Laureate (20).
- **Where it shows:** the top bar shows the level, the home page has a level ring and XP bar, and each review shows "+15 XP".

**Weekly quests** (Monday to Sunday, 3 each week, +50 XP each)
1. Reach the daily goal on 4 days.
2. Review 25 cards in a **focus unit**. The teacher can set this for each group on the dashboard under **This week**; on Auto, it's the student's weakest started unit.
3. A rotating one: 15 quick checks right, master 5 new cards, 10 formula cards, a 5-day streak, or defeat a boss.

**Class challenge**
- Each group shares one weekly XP goal (default 4,000, set per group under **This week** on the dashboard).
- Students see their group's bar and a friendly race against the other group in the same form. Only group totals are shown; no student rankings.
- A pop-up celebrates when a student's XP pushes the group past the goal.

**Boss battles** (one per unit)
- **Unlocking:** a boss unlocks at 60% of the unit mastered (`bossUnlock` in `config.js`).
- **The battle:** 10 of the unit's quick checks, 20 seconds each. Each correct answer takes a heart off the boss, and 8 right defeats it.
- **Rewards:** the first win gives +100 XP and a crown badge.
- **Learning:** after every battle, the wrong answers are listed with their explanations and a link to the card.

**For teachers:**
- The dashboard has a **Level** column, and each student's page shows level, XP, XP this week and bosses beaten. The CSV adds level, XP total, XP this week and bosses beaten.
- The **This week** panel sets the focus unit and XP goal per group, and shows each group's progress.

**Storage:** XP (`xpTotal`, `xpDays`) and boss results are kept on each student's user record; the week's settings in `settings/week`; class totals in `challenge/{week}_{group}`. The database rules only let a student *add* to their own group's total (at most 300 XP per write). `tests/rules.test.js` checks this against the Firestore emulator.

## Streaks and badges

**Streak.** A day counts when a student reviews at least **5 cards** (`dailyGoal` in `config.js`). Reviewing cards counts, not just logging in, so a streak always means some studying. Days follow the iPad's local time.
- The top bar shows a flame with the streak number: grey until today's goal is reached, orange after, and red when the streak will end unless they study today.
- The home page shows the streak, this week's days, today's progress and a short message.
- **Streak savers:** every 7 days in a row earns one (keep up to 2). A saver is used automatically on a missed day, so one sick day doesn't wipe out a month.
- A pop-up celebrates reaching the daily goal.

**Badges (35).**

| Group | Badges |
|---|---|
| Getting started | First login (earned the first time the app is opened, with a welcome pop-up) |
| Streaks | 3, 7, 14, 30, 50 and 100 days |
| Cards mastered | 1, 10, 25, 50, 100, 200, all |
| Units | 80% of each unit mastered |
| Formulas | 5, 20, all formula cards mastered |
| Quick checks | 10, 50, 200 right |
| Effort | 50, 250, 1000 reviews |
| Boss battles | one crown per unit |
| Special | Explorer (tried every unit), Comeback (back after 7+ days away) |

**Artwork.**
- Each unit has its own icon and colour: a thermometer for Heat and Gases, a rocket for Mechanics, waves for Wave Motion, a horseshoe magnet for Electricity and Magnetism, and an atom for Radioactivity.
- Badges use the same icons, plus a flame (streaks), a trophy (cards mastered), a formula pad, a target (quick checks), a dumbbell (effort), a compass (Explorer) and a return arrow (Comeback).
- The icons are drawn in `public/js/art.js` and follow light/dark mode.

**Road to Level 4.** The home page shows a journey map: Start → the five units → a Level 4 flag.
- Each stop fills a ring with that unit's mastery and gets a tick at 80%.
- The "You" marker moves along the road. The flag is reached when 80% of all cards are mastered.
- Tapping a stop opens that unit. On phones the road runs top to bottom.

Students see them on the **Badges** page (tap the flame, or the Badges panel on the home page), with a progress bar for each badge they haven't earned yet. A pop-up shows each new badge.

**For teachers:**
- The dashboard has **Streak** and **Badges** columns (sortable) and an "on a 3+ day streak" tile.
- A streak shown in red will end today.
- The CSV includes current streak, best streak and badges.

**How it's stored:** badges and streaks are worked out from data the app already saves: card progress, plus a count of cards reviewed per day (`activity` on each student's user record). Nothing else is stored.

## How answering works: the four groups

On every card the student:
1. picks an answer in the quick check (they can change it), then
2. taps one of three buttons **before** seeing if it's right: **I don't know** (no answer needed), **Not sure** or **Confident**.

After marking, the answer side shows the group. The answer is only saved after **5 seconds** (or on **Next card**). Until then **Undo** puts the card back, for accidental taps.

The app marks it and puts the card in one of four groups, which also sets the next review:

| Group | Meaning | Next review |
|---|---|---|
| Correct and confident | knows it | 2 days, then about 5 days, then 2 weeks… |
| Correct with hesitation | shaky or a lucky guess | tomorrow |
| Incorrect but confident | **misconception**, fix first | 10 minutes (and again later in the session) |
| Incorrect and hesitant (or "I don't know") | knowledge gap | 10 minutes (and again later in the session) |

- **Mastered:** a card counts as Mastered when it is answered correctly and confidently on two different days.
- **Review tab:** shows the four groups as a 2×2 grid, the cards in each group, and a "Practise these" button. Misconceptions are listed first and counted on the Review tab and the Today page.
- **For teachers:**
  - **Hardest cards** shows each card's latest results in the four colours, with Wrong %, Misconceptions and Correct-but-unsure counts.
  - Each **card page** lists the students in each group.
  - The **Students** table has a Misconceptions column.
  - Each **student page** shows their counts.
  - The **CSV** includes the four counts and each card's latest group.
- **Older data:** cards answered before this change get a best-guess group from their old rating and quick-check result.

**Amendments (corrections).**
- **Which cards:** every card whose latest answer was wrong (misconception or gap) needs an amendment.
- **The student's three steps:**
  1. try the question again (options shuffled);
  2. read the answer;
  3. write a correction in their own words (at least 15 characters).
- **Rewards:** +15 XP per new amendment, an "Amend 5 mistakes" weekly quest, and badges at 1, 10 and 50 amendments.
- **Status:** the Review page lists "Amendments to do", misconceptions first. Each card shows *Amend*, *Waiting for teacher*, *Redo* or *Checked ✓*. If the student gets the card wrong again later, it needs a new amendment.
- **Teachers:** the dashboard's **Amendments** tab lists corrections to check, oldest first. You see the student, the card, whether they got it right on retry, and their text. Mark it **OK**, or **Redo** with a note the student sees.
- **Database rules:** students can only write their own amendments, and only as "pending". Only teachers can set OK / Redo, and they can't change the student's text. This is tested in `tests/rules.test.js`.

**Menu (students):** a tab bar at the bottom: **Today** (what to do now), **Learn** (road map and units), **Review** (the four groups), **Goals** (level, quests, class challenge) and **Badges**. It hides while a card, session or boss battle is open.

## Try it on your computer (preview mode)

While `firebase` is `null` in `public/js/config.js`, the app runs in preview mode. Sign-in isn't needed, and progress is saved only in that browser. The login page offers **Try as a student** and **Try as a teacher**. The teacher view shows a made-up sample class (clearly labelled), plus any ratings you made as the preview student on the same device.

```bash
cd public
python3 -m http.server 8000
# open http://localhost:8000
```

## Go live with school Google sign-in (about 20 minutes, free)

The app uses **Firebase**, Google's free hosting and database service.

1. Go to <https://console.firebase.google.com>, click **Create a project** and give it a name, e.g. `dse-physics`. Google Analytics isn't needed.
2. **Add a web app**: on the project home page click the `</>` icon and register the app. Firebase shows a `firebaseConfig = { ... }` block. Copy those values into `public/js/config.js`, replacing `firebase: null`.
3. **Turn on Google sign-in**: go to *Build → Authentication → Get started → Sign-in method → Google → Enable*, choose a support email, then Save.
4. **Create the database**: go to *Build → Firestore Database → Create database*. Choose the location `asia-east2 (Hong Kong)` and start in **production mode**.
5. **Deploy**: install [Node.js](https://nodejs.org) on your computer, then run:
   ```bash
   npm install -g firebase-tools
   firebase login
   cd physics-app
   firebase use --add          # pick your project
   firebase deploy             # uploads the site and the security rules
   ```
   Your site is now live at `https://<project-id>.web.app`.
6. **Ask the school IT admin to allow the app.** Many Google Workspace for Education schools block students, especially those under 18, from signing in to apps the school hasn't approved. If students see "Access blocked" or "This app is blocked", the admin opens *Admin console → Security → Access and data control → API controls → Manage third-party app access*, adds the app (search for the OAuth client ID shown in Firebase under *Authentication → Settings*), and marks it **Trusted**.
7. On each iPad, open the site in Safari, then tap **Share → Add to Home Screen**. The app then opens full-screen like a normal app.

### Who can sign in

- The sign-in page only offers `@plklsp.edu.hk` accounts. The app also checks the address after sign-in.
- The database rules in `firestore.rules` enforce the same domain on the server, and each student can only read and write their own progress.
- To let another account in (e.g. your personal Gmail for testing), add it to `extraAllowedEmails` in `config.js` **and** to the list in `firestore.rules`, then run `firebase deploy` again.

### What is stored

The student list as uploaded (email, names, group, class, number, student ID). For each student who signs in: name, school email, group, class and class number, last active time, and for each card the rating history (last 20 ratings), next review date and interval. Nothing else is stored. Only the student and the accounts on the teacher list can read it.

## Updating the flashcards

The card data lives in `content-src/`:
- `cards.json`: the hkdse-physics-flashcards export (Heat and Gases, Mechanics, Electricity and Magnetism).
- `cards-radioactivity.json`: the Radioactivity and Nuclear Energy add-on (ids `nuc-001` … `nuc-040`).
- `wave-cards.json`: the Wave Motion cards, generated by `tools/wave_cards.py`. The Wave Motion text, quick checks and diagrams are edited in that script. Its GIVEN / NOT GIVEN badges follow the HKDSE Physics Formula Guide: C1–C3 given, X15–X20 memorise.

After changing either file, rebuild the app's card file:

```bash
python3 -I tools/wave_cards.py            # only if you changed the Wave Motion script
python3 -I tools/import-cards.py content-src/cards.json content-src/wave-cards.json content-src/cards-radioactivity.json
```

To add a future add-on file, put it in `content-src/`, add its unit to `UNITS` in `tools/import-cards.py` (the id prefix must match its card ids), and list the file in the command above. Existing cards and progress are not affected.

This checks every card and rewrites `public/js/content/cards.js`; don't edit that file by hand. The importer:
- escapes all plain text;
- allows only fraction markup in formulas;
- rejects any diagram that contains scripts, event handlers or external links.

Diagram colours come from `public/css/cards-svg.css`, the export's `svg-styles.css` limited to the diagram area.

**Never change a card's `id`** (`heat-001`, `mech-001`, `em-001` …) once students use it. Progress, including quick-check results, is saved under that id. New cards need new ids.


## Files

```
public/index.html                  page shell
public/css/style.css               styles (light and dark mode, iPad-first)
public/js/config.js                ← your settings (domain, Firebase keys)
public/js/srs.js                   review scheduler (Again / Not sure / Confident)
public/js/store.js                 sign-in + saving progress
public/js/app.js                   screens: sign-in, class setup, home, checklist, card, review session
public/js/dashboard.js             teacher dashboard and CSV export
public/js/sample-class.js          made-up class for preview mode only
public/js/content/cards.js         all 314 flashcards (generated by tools/import-cards.py)
content-src/cards.json             card data: the hkdse-physics-flashcards export
content-src/wave-cards.json        card data: Wave Motion (generated by tools/wave_cards.py)
content-src/cards-radioactivity.json  card data: Radioactivity and Nuclear Energy add-on
tools/wave_cards.py                writes the Wave Motion cards and diagrams
public/css/cards-svg.css           diagram colours (light and dark)
tools/import-cards.py              imports cards.json
firestore.rules                    database security rules
firebase.json                      hosting settings
test-srs.js, test-streak.js, test-badges.js   tests: node test-srs.js (etc.)
public/js/streak.js                daily streak and streak savers
public/js/badges.js                the 30 badges
public/js/art.js                   unit icons, badge artwork, journey map
public/js/game.js                  XP, levels, weekly quests, boss battles
tests/rules.test.js                database rules test (Firestore emulator)
```

## Next steps (planned)

- MC practice: questions with a drawing pad, an "Are you confident?" question after each answer, and a mistake bank for re-practice.
- Dashboard: add MC results (most common wrong option, confident-but-wrong answers) once practice questions exist.
