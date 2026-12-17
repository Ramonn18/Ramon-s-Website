# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Vite + React, with Motion for animation (recommended by Claude and accepted by the user for an interactive site). Playwright CLI is a dev dependency for browser checks. Deploy target: Netlify, auto-deploying from the GitHub repo `Ramonn18/Ramon-s-Website` (the user switched from GitHub Pages).

## Users

SVA faculty and classmates who are reviewing Ramon's work for coursework, critiques, and class showcases.

## Product Purpose

Ramon's personal website: a portfolio that presents his UI/UX and web design work to the SVA community.

## Positioning

Undecided. Not yet stated by the user.

## Capabilities and Constraints

- The site is interactive; animation and motion are expected.
- Pages are designed in Figma first (file "Ramon's website", key `KioVKyRwqwoKVVl5lSGULD`). The Home landing page is frame `79:125`.
- UX/UI projects: one Markdown file per project in `src/projects/`, listed with category filters and a cursor-driven preview, each opening a case study. Every project except aPair is a placeholder.
- Hosted on Netlify as a static build with no server. `netlify.toml` holds the build settings and the single-page-app redirect.
- Blog: a thesis process log. Ramon writes each entry himself as a Markdown file in `src/posts/`. Entries are dated, numbered, tagged with a topic and phase, and grouped by year. A narrator reads each entry aloud with the browser's built-in voice, following along paragraph by paragraph. They can include writing, images and sketches, sources, and Figma or video embeds. Drafts are hidden on the live site.

## Brand Commitments

The Figma file is the visual authority for pages it covers.

## Evidence on Hand

The Figma designs only. No case studies, project write-ups, testimonials, or bio copy have been provided yet. Don't invent any.
