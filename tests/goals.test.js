/* A goal's bar has to move by itself.
 *
 * It did not. `goalProgress()` read two things: ticked milestones, and numbers typed into the
 * `goal-log` box. So you could link four habits to a goal, keep every one of them for a month, and
 * watch the bar sit at 0% — with those habits' streaks listed in the same sheet, directly above the
 * bar that ignored them. Worse, a new goal defaulted to the milestone kind with no milestones on
 * it, which is a bar that cannot move however well the month goes. That is what "I don't understand
 * how to work with it in order for the progress bar to move" was describing.
 *
 * So these assertions pin two things. First, that each feed reads the data that is already there —
 * habits kept, tracker totals, category spending, class sessions attended. Second, and the reason
 * this file is long: that the app still refuses to assert what it cannot know. A goal with no start
 * date counts nothing and says so. A class term whose dates were never recorded is not counted. A
 * budget that has been blown is never reported as "Reached". Dollars and toman are never summed.
 */
const { chromium } = require("playwright-core");
const { harness, open, noOverflow } = require("./_env.js");

async function run() {
  const { state, chk, section } = harness("goals");
  const { browser, page, errors } = await open(chromium);
  try {
    /* ------------------------------------------------------------------ */
    section("A save from before `measure` existed keeps the progress it had");
    const mig = await page.evaluate(() => {
      /* schema 27: one checklist goal part-ticked, one outcome goal part-logged */
      const old = Object.assign(defaultState(), {
        schema: 27,
        goals: [
          { id: "old-check", title: "Ship v1", emoji: "x", type: "checklist", unit: "",
            direction: "down", start: 0, target: 0, startedOn: "", deadline: "", note: "",
            priority: "med", status: "active", tags: [], progress: [], habitIds: ["dead"],
            milestones: [{ id: "m1", text: "a", done: true }, { id: "m2", text: "b", done: false },
                         { id: "m3", text: "c", done: true }, { id: "m4", text: "d", done: false }] },
          { id: "old-num", title: "Lose weight", emoji: "x", type: "outcome", unit: "kg",
            direction: "down", start: 80, target: 70, startedOn: "", deadline: "", note: "",
            priority: "med", status: "active", tags: [], habitIds: [],
            progress: [{ date: "2026-01-01", value: 80 }, { date: "2026-02-01", value: 75 }],
            milestones: [] },
        ],
      });
      state = migrate(old); save();
      const [c, n] = state.goals;
      return {
        schema: state.schema,
        checkHow: measureHow(c), numHow: measureHow(n),
        checkPct: goalProgress(c).pct, numPct: goalProgress(n).pct,
        checkCur: goalCurrent(c), numCur: goalCurrent(n),
        checkReached: goalReached(c), numReached: goalReached(n),
        /* the dead field, written at creation and never once read */
        habitIdsGone: !("habitIds" in c) && !("habitIds" in n),
      };
    });
    chk("the save is walked to the current schema", mig.schema === 28, String(mig.schema));
    chk("a checklist goal becomes a milestones measure", mig.checkHow === "milestones", mig.checkHow);
    chk("an outcome goal becomes a number measure", mig.numHow === "number", mig.numHow);
    /* 2 of 4 ticked, and 80 → 75 of a 10 kg span: both computed here from the RAW fields, so this
       is an independent check that the rewrite did not shift anybody's history. */
    chk("...and the checklist keeps the exact percentage it had — 2 of 4 is 50%",
      mig.checkPct === 50, String(mig.checkPct));
    chk("...and the number goal keeps its own — 80 → 75 against a 70 target is 50%",
      mig.numPct === 50, String(mig.numPct));
    chk("the number goal still reads its latest logged value", mig.numCur === 75, String(mig.numCur));
    chk("neither is suddenly 'reached'", !mig.checkReached && !mig.numReached);
    chk("the dead `habitIds` field is gone from both", mig.habitIdsGone);

    /* ------------------------------------------------------------------ */
    section("Days I keep the habits linked to it");
    const hab = await page.evaluate(() => {
      const t = todayIso(), d = (n) => addDays(t, n);
      state = migrate(defaultState());
      const H = (id, log, cadence) => ({ id, name: id, emoji: "A", type: "build", target: 0,
        unit: "", why: "", cadence: cadence || { mode: "daily" }, kind: "", color: "#6a5ae0",
        goalIds: ["g"], milestones: [], log, archived: false });
      state.habits = [
        H("h1", { [d(-1)]: true, [d(-2)]: true, [t]: true }),
        H("h2", { [d(-1)]: true, [t]: true }),
      ];
      state.goals = [{ id: "g", title: "Keep it up", emoji: "x", type: "outcome",
        measure: { how: "habits", kind: "", cat: "", cur: "", classId: "", mode: "reach" },
        unit: "days", direction: "up", start: 0, target: 3, startedOn: d(-7), deadline: "",
        note: "", priority: "med", status: "active", tags: [], progress: [], milestones: [] }];
      const g = state.goals[0];
      const both = goalCurrent(g);
      /* a day where only ONE of the two was kept must not count as a day kept */
      const onlyOne = (() => { delete state.habits[1].log[t]; return goalCurrent(g); })();
      /* unlink the one that lapsed and only h1 counts — kept on three of the days */
      const unlinked = (() => { state.habits[1].goalIds = []; return goalCurrent(g); })();
      /* a habit not scheduled that day is neither kept nor missed */
      /* isScheduled() indexes weekdays Monday-first, so the app's own helper picks the day */
      state.habits = [H("h3", { [d(-1)]: true }, { mode: "days", days: [WEEKDAY_MON0(d(-1))] })];
      const scheduledOnly = goalCurrent(g);
      return { both, onlyOne, unlinked, scheduledOnly, sub: goalSubLine(g, goalProgress(g)),
        pct: goalProgress(g).pct, sentence: measureSentence(g).txt };
    });
    chk("two days where BOTH linked habits were kept — 2", hab.both === 2, String(hab.both));
    chk("...a day only one of them was kept does not count", hab.onlyOne === 1, String(hab.onlyOne));
    chk("...and unlinking the one that lapsed leaves the other's three days", hab.unlinked === 3, String(hab.unlinked));
    chk("a day the habit was not due is neither kept nor missed — 1", hab.scheduledOnly === 1, String(hab.scheduledOnly));
    chk("the bar is a real fraction of the target, not 0%", hab.pct > 0 && hab.pct <= 100, String(hab.pct));
    chk("it says what it counted", /day/.test(hab.sub), hab.sub);
    chk("...and the sheet says what moves it", /keep/i.test(hab.sentence), hab.sentence);

    /* ------------------------------------------------------------------ */
    section("A running total out of a tracker");
    const tr = await page.evaluate(() => {
      const t = todayIso(), d = (n) => addDays(t, n);
      state = migrate(defaultState());
      state.habits = [];
      state.reading.log = { [d(-1)]: 40, [t]: 25, [d(-40)]: 999 };   // the old one is outside the window
      state.workout.log = { [d(-2)]: [{ id: "w", name: "Legs" }], [t]: [{ id: "w2", name: "Push" }] };
      const mk = (kind, target) => ({ id: "g" + kind, title: kind, emoji: "x", type: "outcome",
        measure: { how: "tracker", kind, cat: "", cur: "", classId: "", mode: "reach" },
        unit: "", direction: "up", start: 0, target, startedOn: d(-7), deadline: "", note: "",
        priority: "med", status: "active", tags: [], progress: [], milestones: [] });
      state.goals = [mk("reading", 1000), mk("workout", 10)];
      const [r, w] = state.goals;
      return { pages: goalCurrent(r), sessions: goalCurrent(w),
        sub: goalSubLine(r, goalProgress(r)), sentence: measureSentence(r).txt,
        unitReading: measureUnit({ how: "tracker", kind: "reading" }, ""),
        unitWorkout: measureUnit({ how: "tracker", kind: "workout" }, "") };
    });
    chk("pages logged inside the window are totalled — 65", tr.pages === 65, String(tr.pages));
    chk("...and a page count from before the start date is not", tr.pages === 65, String(tr.pages));
    /* sourceAmount() has no workout case, so summing it would have returned 0 forever */
    chk("a workout tracker counts SESSIONS rather than summing zeroes — 2",
      tr.sessions === 2, String(tr.sessions));
    chk("the total reads as climbing toward the target, not falling to it",
      / of /.test(tr.sub) && !/→/.test(tr.sub), tr.sub);
    chk("the sheet names the area the number comes from", /Reading/.test(tr.sentence), tr.sentence);
    chk("the unit comes from the feed, not from retyping — pages", tr.unitReading === "pages", tr.unitReading);
    chk("...and a workout tracker counts in sessions", tr.unitWorkout === "sessions", tr.unitWorkout);

    /* ------------------------------------------------------------------ */
    section("What I spend in one category — and a cap is not a trophy");
    const mon = await page.evaluate(() => {
      const t = todayIso(), d = (n) => addDays(t, n);
      state = migrate(defaultState());
      state.habits = [];
      state.finance.entries = [
        { id: "e1", type: "expense", category: "Food", amount: 100, cur: "USD", date: d(-1) },
        { id: "e2", type: "expense", category: "Food", amount: 42, cur: "USD", date: t },
        { id: "e3", type: "expense", category: "Food", amount: 900000, cur: "IRT", date: t },
        { id: "e4", type: "income", category: "Salary", amount: 5000, cur: "USD", date: t },
        { id: "e5", type: "expense", category: "Fun", amount: 60, cur: "USD", date: t },
        { id: "e6", type: "expense", category: "Food", amount: 500, cur: "USD", date: d(-40) },
      ];
      const mk = (cur, mode, target) => ({ id: "g" + cur + mode, title: "Food", emoji: "x",
        type: "outcome", measure: { how: "money", kind: "", cat: "Food", cur, classId: "", mode },
        unit: "", direction: "up", start: 0, target, startedOn: d(-7), deadline: "", note: "",
        priority: "med", status: "active", tags: [], progress: [], milestones: [] });
      state.goals = [mk("USD", "cap", 200), mk("IRT", "cap", 2000000), mk("USD", "cap", 100)];
      const [usd, irt, blown] = state.goals;
      return {
        usd: goalCurrent(usd), irt: goalCurrent(irt),
        under: capLine(usd), over: capLine(blown),
        reachedWhenBlown: goalReached(blown),
        statusWhenBlown: goalStatus(blown).txt,
        subBlown: goalSubLine(blown, goalProgress(blown)),
        pctBlown: goalProgress(blown).pct,
      };
    });
    chk("only this category, in this currency — $100 + $42 = 142", mon.usd === 142, String(mon.usd));
    chk("...income is not spending", mon.usd === 142, String(mon.usd));
    chk("...another category is not this one", mon.usd === 142, String(mon.usd));
    chk("...and spending from before the start date is outside the window", mon.usd === 142, String(mon.usd));
    /* the money discipline this app holds everywhere: these two never become one number */
    chk("toman is counted as toman, never folded into the dollars", mon.irt === 900000, String(mon.irt));
    chk("under the cap it says what is left", /58 left/.test(mon.under.txt), mon.under.txt);
    chk("...in a calm colour", mon.under.cls === "ok" || mon.under.cls === "warn", mon.under.cls);
    chk("over the cap it says so plainly", /over by/.test(mon.over.txt), mon.over.txt);
    chk("...and in red", mon.over.cls === "err", mon.over.cls);
    /* overspending must never be dressed up as an achievement */
    chk("a blown budget is NOT 'reached'", mon.reachedWhenBlown === false, String(mon.reachedWhenBlown));
    chk("...and its status does not say Reached", !/Reached/.test(mon.statusWhenBlown), mon.statusWhenBlown);
    chk("...the one line under the bar states the overspend", /over by/.test(mon.subBlown), mon.subBlown);
    chk("...and the bar is pinned at 100%, not past it", mon.pctBlown === 100, String(mon.pctBlown));

    /* ------------------------------------------------------------------ */
    section("On a cap, the clock comparison inverts");
    const pace = await page.evaluate(() => {
      const t = todayIso(), d = (n) => addDays(t, n);
      state = migrate(defaultState());
      state.habits = [];
      state.finance.entries = [{ id: "e1", type: "expense", category: "Food", amount: 142,
        cur: "USD", date: t }];
      const mk = (mode) => ({ id: "gp" + mode, title: "Food", emoji: "x", type: "outcome",
        measure: { how: "money", kind: "", cat: "Food", cur: "USD", classId: "", mode },
        unit: "", direction: "up", start: 0, target: 200,
        /* 26% of the way through the window, 71% of the money gone */
        startedOn: d(-10), deadline: addDays(t, 28), note: "", priority: "med",
        status: "active", tags: [], progress: [], milestones: [] });
      const cap = goalPace(mk("cap")), reach = goalPace(mk("reach"));
      return { cap, reach };
    });
    /* spending 71% of a budget in 26% of the month is the WARNING, not the praise */
    chk("burning the budget early is not called being ahead",
      !/[Aa]head of the clock/.test(pace.cap.txt), pace.cap.txt);
    chk("...it says the spending is outrunning the month", /faster than the month/.test(pace.cap.txt), pace.cap.txt);
    chk("...and it is coloured as a problem", pace.cap.cls === "err", pace.cap.cls);
    chk("...and the percentage is described as the cap, not the goal", pace.cap.noun === "cap", String(pace.cap.noun));
    /* the same numbers on a target you want to reach are genuinely good news */
    chk("the same numbers on a reach target are still ahead of the clock",
      /[Aa]head of the clock/.test(pace.reach.txt), pace.reach.txt);
    chk("...and stay green", pace.reach.cls === "ok", pace.reach.cls);

    /* ------------------------------------------------------------------ */
    section("Classes attended, across the terms already finished");
    const cls = await page.evaluate(() => {
      const t = todayIso(), d = (n) => addDays(t, n);
      state = migrate(defaultState());
      state.habits = [];
      state.workout.classes = [{ id: "c1", name: "Yoga studio", total: 8, price: 100, cur: "USD",
        start: d(-60), log: [d(-3), d(-1)], paidOn: "", receipt: null,
        terms: [{ id: "t1", dates: [d(-30), d(-25), d(-20)], price: 100 }],
        /* two terms paid for but only one has recorded dates — the other is genuinely lost */
        renewals: 2 }];
      const mk = (from) => ({ id: "g" + from, title: "Attend", emoji: "x", type: "outcome",
        measure: { how: "classes", kind: "", cat: "", cur: "", classId: "c1", mode: "reach" },
        unit: "sessions", direction: "up", start: 0, target: 10, startedOn: from, deadline: "",
        note: "", priority: "med", status: "active", tags: [], progress: [], milestones: [] });
      state.goals = [mk(d(-45)), mk(d(-7)), mk("")];
      const [wide, narrow, undated] = state.goals;
      return { wide: goalCurrent(wide), narrow: goalCurrent(narrow), undated: goalCurrent(undated),
        lost: classLostTerms(state.workout.classes[0]),
        undatedSentence: measureSentence(undated).txt,
        sub: goalSubLine(wide, goalProgress(wide)) };
    });
    chk("the current term and the archived one both count — 2 + 3 = 5", cls.wide === 5, String(cls.wide));
    chk("...a narrower window counts only what falls inside it — 2", cls.narrow === 2, String(cls.narrow));
    /* migration 26 → 27 refused to invent dates for the terms that ran before they were kept, and
       this must not quietly invent them either by counting `renewals` */
    chk("a term whose dates were never recorded is still known about", cls.lost === 1, String(cls.lost));
    chk("...but is NOT counted as sessions attended", cls.wide === 5, String(cls.wide));
    chk("it says what it counted", /session/.test(cls.sub), cls.sub);

    /* ------------------------------------------------------------------ */
    section("With no start date it counts nothing, and says so");
    chk("a goal with no start date reads 0 rather than counting from the beginning of time",
      cls.undated === 0, String(cls.undated));
    chk("...and the sheet asks for the date instead of showing a dead bar",
      /start date/i.test(cls.undatedSentence), cls.undatedSentence);

    /* ------------------------------------------------------------------ */
    section("A checklist with nothing on it stops pretending to be 0%");
    const empty = await page.evaluate(() => {
      state = migrate(defaultState());
      state.habits = [];
      state.goals = [{ id: "ge", title: "Vague plan", emoji: "x", type: "checklist",
        measure: { how: "milestones", kind: "", cat: "", cur: "", classId: "", mode: "reach" },
        unit: "", direction: "down", start: 0, target: 0, startedOn: todayIso(), deadline: "",
        note: "", priority: "med", status: "active", tags: [], progress: [], milestones: [] }];
      const g = state.goals[0], gp = goalProgress(g);
      openGoalDetail("ge");
      const sheet = document.querySelector("#modal").textContent;
      closeModal();
      return { empty: gp.empty, pct: gp.pct, sub: goalSubLine(g, gp), sheet,
        sentence: measureSentence(g).txt };
    });
    chk("the progress object admits there is nothing to measure", empty.empty === true, String(empty.empty));
    chk("the line under the bar says so instead of reading 0/0", /No milestones yet/.test(empty.sub), empty.sub);
    chk("...and the sheet explains why the bar is not moving",
      /stays at 0%|add one/i.test(empty.sheet), "sheet text");
    chk("...and still names the mechanism", /milestone/i.test(empty.sentence), empty.sentence);

    /* ------------------------------------------------------------------ */
    section("Nothing returns NaN on empty data");
    const nan = await page.evaluate(() => {
      state = migrate(defaultState());
      state.habits = []; state.goals = []; state.finance.entries = [];
      state.reading.log = {}; state.workout.classes = []; state.workout.log = {};
      const hows = ["milestones", "number", "habits", "tracker", "money", "classes"];
      const bad = [];
      hows.forEach(how => {
        /* deliberately hostile: a feed pointed at nothing, with and without a start date */
        [todayIso(), ""].forEach(from => {
          const g = { id: "x" + how + from, title: "t", emoji: "x", type: "outcome",
            measure: { how, kind: "nope", cat: "nope", cur: "nope", classId: "nope", mode: "cap" },
            unit: "", direction: "up", start: 0, target: 0, startedOn: from, deadline: "",
            note: "", priority: "med", status: "active", tags: [], progress: [], milestones: [] };
          const cur = goalCurrent(g), gp = goalProgress(g);
          if (!Number.isFinite(cur)) bad.push(`${how}/${from || "nodate"} cur=${cur}`);
          if (!Number.isFinite(gp.pct)) bad.push(`${how}/${from || "nodate"} pct=${gp.pct}`);
          if (typeof goalSubLine(g, gp) !== "string") bad.push(`${how} sub`);
          if (typeof measureSentence(g).txt !== "string") bad.push(`${how} sentence`);
          if (typeof goalStatus(g).txt !== "string") bad.push(`${how} status`);
        });
      });
      return bad;
    });
    chk("every measure survives empty data and a bad id", nan.length === 0, nan.join("; ") || "all finite");

    /* ------------------------------------------------------------------ */
    section("The form asks how it will move, and only asks what that needs");
    const form = await page.evaluate(() => {
      state = migrate(defaultState()); save();
      ACTIONS["goal-add"]({ dataset: {} });
      const f = document.querySelector("#modal form");
      const labels = [...f.querySelectorAll(".fld > span")].map(x => x.textContent);
      const shown = () => [...f.querySelectorAll("[data-measure-block]")]
        .filter(b => !b.hidden).map(b => b.dataset.measureBlock);
      const start = shown();
      const sel = f.querySelector('[name="how"]');
      sel.value = "money"; sel.dispatchEvent(new Event("change", { bubbles: true }));
      const afterSwitch = shown();
      /* a field you cannot see must not reach the submit */
      f.querySelector('[name="title"]').value = "Food budget";
      f.querySelector('[data-measure-block="money"] [name="mcat"]').value = "Food";
      f.querySelector('[data-measure-block="money"] [name="mmode"]').value = "cap";
      f.querySelector('[data-measure-block="money"] [name="target"]').value = "200";
      const posted = Object.keys(Object.fromEntries(new FormData(f).entries()));
      SUBMITS["goal-add"](Object.fromEntries(new FormData(f).entries()));
      const g = state.goals[state.goals.length - 1];
      closeModal();
      return { labels, start, afterSwitch, posted,
        measure: g.measure, target: g.target, type: g.type, start0: g.start,
        hasHabitIds: "habitIds" in g, startedOn: !!g.startedOn };
    });
    chk("the third thing it asks is how the goal will move",
      form.labels[2] === "How will this move?", form.labels.slice(0, 3).join(" | "));
    chk("exactly one measure's fields are shown at a time", form.start.length === 1, form.start.join(","));
    chk("...and picking another swaps them", form.afterSwitch.join() === "money", form.afterSwitch.join(","));
    /* a hidden `required` input blocks a submit nobody can see failing, and a hidden value would
       still be posted — so the blocks that do not apply are disabled, not merely invisible */
    chk("a field from a measure you did not pick never reaches the submit",
      !form.posted.includes("mkind") && !form.posted.includes("direction"), form.posted.join(","));
    chk("the measure is stored from the form", form.measure.how === "money" && form.measure.cat === "Food",
      JSON.stringify(form.measure));
    chk("...including whether it is a cap", form.measure.mode === "cap", form.measure.mode);
    chk("the old `type` is kept in step for an older build", form.type === "outcome", form.type);
    chk("a rising count starts at 0, whatever the form had", form.start0 === 0, String(form.start0));
    chk("the dead field is not written back", form.hasHabitIds === false);
    chk("a start date is always set, because every fed measure needs one", form.startedOn);

    /* ------------------------------------------------------------------ */
    section("Habits ticked on the create form are linked for real");
    const link = await page.evaluate(() => {
      state = migrate(defaultState());
      state.habits = [{ id: "hl", name: "Train", emoji: "A", type: "build", target: 0, unit: "",
        why: "", cadence: { mode: "daily" }, kind: "", color: "#6a5ae0", goalIds: [],
        milestones: [], log: {}, archived: false }];
      save();
      const h = state.habits[0];
      ACTIONS["goal-add"]({ dataset: {} });
      const f = document.querySelector("#modal form");
      f.querySelector('[name="title"]').value = "Built on habits";
      f.querySelector(`[name="hlink_${h.id}"]`).checked = true;
      SUBMITS["goal-add"](Object.fromEntries(new FormData(f).entries()));
      const g = state.goals[state.goals.length - 1];
      closeModal();
      return { how: measureHow(g), onHabit: (state.habits[0].goalIds || []).includes(g.id),
        /* the links must live in ONE place, not be duplicated onto the goal */
        notOnGoal: !("habitIds" in g) && !("habitIds" in g.measure) };
    });
    chk("the new goal is fed by habits", link.how === "habits", link.how);
    chk("...and the ticked habit really points at it", link.onHabit);
    chk("...stored on the habit only, so there is one source of truth", link.notOnGoal);

    /* ------------------------------------------------------------------ */
    section("A fed goal's milestones tick themselves, once");
    const settle = await page.evaluate(() => {
      const t = todayIso(), d = (n) => addDays(t, n);
      state = migrate(defaultState());
      state.habits = [];
      state.reading.log = { [t]: 60 };
      state.goals = [{ id: "gs", title: "Read", emoji: "x", type: "outcome",
        measure: { how: "tracker", kind: "reading", cat: "", cur: "", classId: "", mode: "reach" },
        unit: "pages", direction: "up", start: 0, target: 1000, startedOn: d(-7), deadline: "",
        note: "", priority: "med", status: "active", tags: [], progress: [], milestones: [
          { id: "m1", text: "first 50 pages", target: 50, done: false },
          { id: "m2", text: "first 500 pages", target: 500, done: false }] }];
      let writes = 0;
      const realSave = window.save;
      window.save = function () { writes++; return realSave.apply(this, arguments); };
      settleGoals();
      const afterFirst = { done: state.goals[0].milestones.map(m => m.done), writes };
      writes = 0;
      settleGoals(); settleGoals(); settleGoals();
      const afterMore = { done: state.goals[0].milestones.map(m => m.done), writes };
      window.save = realSave;
      return { afterFirst, afterMore };
    });
    chk("the milestone the total has passed ticks itself", settle.afterFirst.done[0] === true,
      JSON.stringify(settle.afterFirst.done));
    chk("...and the one it has not does not", settle.afterFirst.done[1] === false,
      JSON.stringify(settle.afterFirst.done));
    chk("...and that first settle persisted it", settle.afterFirst.writes >= 1, String(settle.afterFirst.writes));
    /* the same discipline render.test.js pins: settle once, then stay silent however often you look */
    chk("looking again writes nothing", settle.afterMore.writes === 0, String(settle.afterMore.writes));

    /* ------------------------------------------------------------------ */
    section("The sheet and the goals page render it");
    const ui = await page.evaluate(() => {
      const t = todayIso(), d = (n) => addDays(t, n);
      state = migrate(defaultState());
      state.habits = [];
      state.reading.log = { [d(-1)]: 420 };
      state.goals = [{ id: "gu", title: "Read 1000 pages", emoji: "\u{1F4D6}", type: "outcome",
        measure: { how: "tracker", kind: "reading", cat: "", cur: "", classId: "", mode: "reach" },
        unit: "pages", direction: "up", start: 0, target: 1000, startedOn: d(-7), deadline: "",
        note: "", priority: "med", status: "active", tags: [], progress: [], milestones: [] }];
      save(); go("goals");
      const board = document.querySelector("#view").textContent;
      openGoalDetail("gu");
      const modal = document.querySelector("#modal");
      const sheet = modal.textContent;
      const hasHow = !!modal.querySelector(".goal-how");
      /* a fed goal must not offer a Log button — a second, disagreeing record of the same thing */
      const hasLogBtn = !!modal.querySelector('[data-action="goal-log"]');
      closeModal();
      return { board, sheet, hasHow, hasLogBtn };
    });
    chk("the goals page shows the fed total", /420/.test(ui.board), "board text");
    chk("the sheet carries the one line that says what moves it", ui.hasHow);
    chk("...naming the area it reads", /Reading/.test(ui.sheet), "sheet text");
    chk("...and the numbers it got there", /420/.test(ui.sheet) && /1,?000/.test(ui.sheet), "sheet text");
    chk("a fed goal offers no Log button to disagree with the feed", ui.hasLogBtn === false);

    /* ------------------------------------------------------------------ */
    section("A number goal you log by hand is untouched");
    const hand = await page.evaluate(() => {
      state = migrate(defaultState());
      state.habits = [];
      state.goals = [{ id: "gh", title: "Lose 8 kg", emoji: "x", type: "outcome",
        measure: { how: "number", kind: "", cat: "", cur: "", classId: "", mode: "reach" },
        unit: "kg", direction: "down", start: 80, target: 72, startedOn: todayIso(), deadline: "",
        note: "", priority: "med", status: "active", tags: [], progress: [], milestones: [] }];
      SUBMITS["goal-log"]({ gid: "gh", value: 76 });
      const g = state.goals[0];
      openGoalDetail("gh");
      const hasLogBtn = !!document.querySelector('#modal [data-action="goal-log"]');
      closeModal();
      return { cur: goalCurrent(g), pct: goalProgress(g).pct, hasLogBtn,
        sub: goalSubLine(g, goalProgress(g)) };
    });
    chk("logging a value still moves it — 76", hand.cur === 76, String(hand.cur));
    chk("...with the same arithmetic as before — 80 → 76 of 8 kg is 50%", hand.pct === 50, String(hand.pct));
    chk("...still reading start → target", /→/.test(hand.sub), hand.sub);
    chk("...and it keeps its Log button, because nothing else knows your weight", hand.hasLogBtn);

    /* ------------------------------------------------------------------ */
    section("Layout");
    await page.evaluate(() => { go("goals"); });
    await noOverflow(page, chk, "goals page");
    await page.evaluate(() => { ACTIONS["goal-add"]({ dataset: {} }); });
    await page.waitForTimeout(80);
    await noOverflow(page, chk, "new-goal form");
  } finally {
    await browser.close();
  }
  state.errors = errors;
  return state;
}

module.exports = { run };
