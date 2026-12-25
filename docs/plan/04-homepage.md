# 04 Homepage and the opening scene

**Outcome:** within ten seconds, and without reading a claim, a visitor senses that this person makes tedious work disappear.

States: [`diagrams/homepage-scene-states.md`](../../diagrams/homepage-scene-states.md)

## Page order

1. **Opening:** name, plain role, two buttons and the scene
2. **Tools,** with placeholders last
3. **Three lead stories**
4. **Supporting stories,** starting with the diamond trader's spreadsheet, which a small business owner will recognise
5. **More work:** a compact list
6. **Experience, skills and certifications,** condensed
7. **Contact**

Today, visitors on a phone pass the work history and 31 skill labels before the first tool.

## Opening text

- **Name:** Shrey Jariwala
- **Line:** I set up and connect business systems: ERP, Power BI reports and automation. Toronto.
- **Buttons:** "Book a call" and "See the work". If the booking link is missing, the first reads "Get in touch" and goes to Contact.

Keep a small portrait. Remove "can't leave a manual process alone" here and from the page description. On a phone, the top of the scene must show on the first screen.

Just above the contact routes, list what a business owner can ask for. Confirm the list with the owner first:

- Set up or connect an ERP
- Build reports in Power BI
- Automate a repeated process

## The scene

A pile of messy timesheet lines sits beside three columns of empty slots. A few get filed by hand. Then the rest file themselves, until only the ones that need people are left.

### The rows

Use invented timesheet lines, because the audience knows them. The three columns are three invented jobs, each with a name and a shape.

- A **clear row** carries one job's shape, so it has one obvious home.
- An **unclear row** carries two jobs' shapes, so it could go to either.

Write the same kind of value in clashing ways: `7:30`, `7.5h`, `7,5`. When a row lands, its value changes to one tidy format. That small change shows the work being done. Shapes carry the meaning, so the sorting never relies on colour alone.

| | Clear rows | Unclear rows | Total |
|---|---|---|---|
| Desktop | 21, seven for each job | 3 | 24 |
| Phone | 9, three for each job | 3 | 12 |

Each unclear row fits a different pair of jobs, so a column receives at most two extra. Give every column room for them, and remove unused slots at the end.

### What happens

1. **Mess.** The first view already shows both the pile and the waiting slots, so before and after are clear even if nobody touches it.
2. **Hint.** Once the scene is in view, one clear row slides into its slot by itself. This teaches the gesture without an instruction.
3. **By hand.** The visitor presses a clear row and it files itself. They do this three times.
4. **Release.** The remaining clear rows file themselves in under two seconds. It should feel like a breath out, not a firework.
5. **Three wait.** The unclear rows stop, each with a faint thread to both possible places. Each is held by a different small marker, standing for a different person. One of them is the visitor's.
6. **People decide.** The visitor picks a column for theirs. Then the other two markers settle theirs, one after the other. Each takes the column with fewer hours at that moment.
7. **Settled.** Each column shows its true total. The three totals join into one line running across the scene, and everything goes still. A small "Start over" appears.

**If nobody presses anything,** the release starts by itself three seconds after the hint, once, and stops at step 5. Any press before then cancels that and hands over control. This way, a visitor who only watches still sees the work clear itself.

Steps 5 to 7 matter most. The machine clears the routine work, several people make the calls that are left, and those calls together shape the result. A different choice gives a visibly different line, and no choice is marked wrong.

### Rules

- Each row is a real button with a useful name, such as "Timesheet line, Tuesday, 7.5 hours, Harbour job".
- A press is enough. Dragging is optional, and must never block scrolling.
- If the visitor presses an unclear row early, it moves to its waiting place and shows its two threads. It doesn't count towards the three, and can't be decided until the release ends.
- The visitor's waiting row has two buttons, named for its two jobs.
- Press targets are at least 44 px high on touch screens. Rows may overlap in the pile, but each needs a clear area to press.
- For someone using a keyboard inside the scene, focus moves to the next row in the pile after each filing, then to the first choice button after the release, then to "Start over". If their focus is elsewhere on the page, leave it alone.
- Announce three moments to screen readers: rows filed, your decision is waiting, all settled. Don't announce each row.
- With reduced motion, skip the hint and the self-starting release, and make each change instant.
- With scripts off, show a still picture of the settled columns beside a few messy rows.
- The scene never blocks, delays or takes over scrolling.
- No sound, confetti, score or congratulations.

### Look

Keep the white ground, dark ink and green the site already has. Add one warm accent, used only for something waiting for a person. Use that accent the same way everywhere on the site.

Row movement: about 650 ms each, gently slowing, with the starts spread out so the whole release stays under two seconds.

## The other sections

- **Tools:** a visible heading, and real screenshots as artwork. This is the only place placeholders appear. Details in [part 06](./06-tools.md).
- **Lead stories:** large, each with a small drawing of its own route in place of product logos. It rests on a still before-and-after. When half of it is in view, it plays the change once in under three seconds, then rests on the result. Only one plays at a time. With reduced motion or scripts off, the still stays. Pressing it opens the story, and the drawing carries across to the new page.
- **More work:** one line each: title, description, who it is for, status, year.
- **Skills:** six to eight the owner wants to be hired for, each linked to a story that proves it. Move the rest to the web résumé, which must be live first ([part 07](./07-resume-and-launch.md)). Ask the owner to confirm the choice.
- **Certifications:** link to the public credential where one exists.
- **Footer:** replace the Canada wordmark and India's State Emblem with original drawings for Toronto and Surat. The official marks may have restricted uses. This hasn't been checked, and original artwork avoids the question.

## Build it in two steps

1. The scene alone, on a page that isn't linked from the site. Show the owner, and run the test below.
2. The new homepage around it.

## Done when

- [ ] **Silent test:** with all text outside the scene hidden, show it to three to five people from finance, operations or a small business. First they only watch for ten seconds. Then they may touch it, without being told how. Ask what this person does and how it felt. Most should mention sorting out a mess, or something running itself. After finishing it, some should mention people or a team. If they don't, change the scene, not the copy.
- [ ] No text on the page states one of the three feelings in the [aim](./README.md#the-aim).
- [ ] The scene can be completed by touch, by mouse and by keyboard alone.
- [ ] With reduced motion on, it can be completed and nothing travels.
- [ ] The column totals are correct for either choice, and the two choices end in visibly different lines.
- [ ] Left alone, the scene reaches "three wait" and stops. Its own movement adds up to less than five seconds.
- [ ] On a 390 px phone, tools start within two screens. They start after about three today.
- [ ] Largest content appears within 2.5 seconds on a slow phone connection, and nothing jumps as it loads.
- [ ] Added motion script is at most 10 KB gzipped.
