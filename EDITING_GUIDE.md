# Editing Guide (Organizers)

This website is meant for workshop audiences (authors + attendees), not the CVPR workshop review committee. Keep pages lightweight, scannable, and action-oriented.

The files below are for the current edition (2027). The 2026 archive keeps its own copies in `_data/y2026/` and should not change.

## Where to edit content (non-HTML)
- Key workshop messaging: `_data/site.yml`
- Navigation items: `_data/navigation.yml`
- Research themes and questions on Home, full topic lists on the Call for Papers — `_data/topics.yml`
- Important dates — `_data/dates.yml`. Keep the paper submission date and its AoE `deadline` timestamp in sync. The first entry with a timestamp supplies the homepage, CFP and search shortcut.
- Challenge — `challenge.html` and the short notice in `index.html`. Keep `_data/challenge_dates.yml` empty until teams can see verified results before submitting archival reports.
- Speakers and panelists — `_data/speakers.yml`. Use `role` for the professional title and `org` for the affiliation. Both appear on Home, Speakers and Program.
- Program schedule: `_data/program.yml`
- Footer sponsors — add one entry per sponsor in `_data/sponsors.yml` with `name`, `href` and `logo`. The heading follows the count, and an empty list hides the section.
- Submission (CFP) details: `cfp.html`
- Organizers (and their links/photos): `_data/organizers.yml`
- FAQ: `_data/faq.yml`

Photos can be stored in `assets/people/` and referenced from the relevant YAML as `photo: "/assets/people/<file>"`.

## What to optimize for
1) **Submissions**: make the “why submit”, deadlines, and “how to submit” obvious in the first screen.
2) **Clarity**: remove proposal-style prose; use short sections, bullets, and FAQs.
3) **Trust**: show confirmed speakers, organizers, and clear policies/formatting requirements.
4) **Findability**: keep nav labels familiar (CFP, Program, Speakers, Dates) and use the built-in site search.

## Recommended content pattern
- **Home**: 1-2 sentence description + primary CTA (Submit) + countdown + “What we want” bullets.
- **Call for Papers**: “We’re looking for …” + topic tags + formatting + dates + submission link.
- **Program**: schedule + what’s in each block (keynotes, posters, panel).
- **Speakers**: photos + links (homepage/scholar/linkedin).
- **FAQ**: short, direct answers; link to deeper pages when needed.
