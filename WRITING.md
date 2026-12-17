# Writing blog entries

Each entry is one Markdown file in `src/posts/`. The file name becomes the web address:
`src/posts/user-interviews.md` → `/blog/user-interviews`.

## 1. Start a new entry

Copy `src/posts/thesis-kickoff.md`, rename it (lowercase, words joined with dashes), and edit the top block:

```md
---
title: User interviews
date: 2026-09-28
phase: Research
summary: What I learned from talking to five people about the problem.
draft: true
---
```

| Field | What it does |
|---|---|
| `title` | The entry's headline |
| `date` | `YEAR-MONTH-DAY`. Entries are numbered in date order (001, 002, 003…) and grouped by year |
| `topic` | Optional. The first word of the crimson label, e.g. `Food`. Without it, the entry says `Thesis` |
| `phase` | The second word of that label: `Research`, `Concept`, `Prototype`, `Critique` or anything else |
| `summary` | One or two sentences shown in the entry list |
| `cover` | Optional. A large image at the top: the file name of an image in the entry's `public/blog/` folder. `placeholder` shows a gray block |
| `coverAlt` | Describes the cover image for screen readers |
| `project` | Optional. Links the entry to a project: the project's file name, e.g. `apair` |
| `draft` | `true` shows it only on your computer; `false` publishes it |

## 2. Write

Everything under the top block is normal Markdown. Each heading (`##` or `###`) becomes a part in the contents list and the narrator:

```md
## A section heading

A paragraph with **bold**, *italic*, and a [link](https://example.com).

- A bullet
- [ ] A to-do item

> A quote from an interview or reading.
```

## 3. Images and sketches

1. Make a folder named after the entry in `public/blog/`, e.g. `public/blog/user-interviews/`.
2. Put the image there.
3. Write the image on its own line. The text in brackets describes the image: screen readers read it aloud, and it also appears under the image as "image: …". The quoted text is an optional caption.

```md
![Paper sketches of the onboarding flow](sketches-01.jpg "First round of onboarding sketches")
```

To put an image beside a paragraph, start the image line with an arrow. `←` puts the image on the left and the next paragraph on the right; `→` swaps them. On phones the image sits above the paragraph.

```md
← ![Pencil sketches of MEEP!](img-2284.jpg)

This paragraph sits to the right of the sketch.
```

## 4. Figma prototypes and videos

Use an `embed` block with the link on the first line and an optional caption on the second:

````md
```embed
https://www.figma.com/proto/abc123/My-prototype
Clickable prototype, version 1
```
````

Works with Figma links (set the file to "Anyone with the link can view"), YouTube, Vimeo, or a video file (`.mp4` / `.webm`) placed in the entry's `public/blog/` folder.

## 5. Sources and citations

List sources under a `## Sources` heading, or cite inline with footnotes:

```md
Accessibility is a baseline, not a feature.[^1]

[^1]: Kat Holmes, *Mismatch: How Inclusion Shapes Design*, 2018.
```

## 6. Tables and column maps

Write a table with pipes. The first row is the header:

```md
| Old field | New field | Type |
| --- | --- | --- |
| user_name | fullName | text |
| zip_code | postalCode | text |
```

Wide tables scroll sideways on the page, so column maps with many columns are fine. To turn an Excel or Google Sheets file into a table, use the import in step 7.

## 7. Or import a Word document, PDF or spreadsheet

Put the document in a folder inside `blog-inbox/` together with its images and spreadsheets (.xlsx or .csv). Mark each spot with the file name in brackets, like `[sketch-01.jpeg]` or `[column-map.xlsx]`, then ask Claude to import it. Details: `blog-inbox/README.md`.

## 8. Preview and publish

- Preview while writing: `npm run dev`, then open http://localhost:5173/blog
- Publish: set `draft: false`, commit, and push to GitHub. Netlify rebuilds the live site automatically in about a minute.

# Adding projects

Each project on the UX/UI projects page is one Markdown file in `src/projects/`. The file name becomes the web address: `src/projects/apair.md` → `/projects/apair`.

| Field | What it does |
|---|---|
| `title` | The project's name |
| `order` | Its place in the list: 1 is first |
| `category` | The filter it belongs to: `UX/UI`, `Product`, `Research` or a new one |
| `tags` | The small line above the title, e.g. `UX/UI · Mobile app` |
| `years` | `2025` or `2026 – 27` |
| `summary` | One sentence shown in the list and at the top of the case study |
| `cover` | The image in the hover preview and at the top of the case study: a file name in `public/projects/<file name>/`. Leave it empty for a gray block |
| `coverAlt` | Describes the cover image for screen readers |
| `draft` | `true` shows it only on your computer; `false` publishes it |

Write the case study under the top block, the same way as a blog entry. Its images go in `public/projects/<file name>/`.
