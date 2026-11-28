---
version: alpha
name: Project Name
description: One line. Who the product is for and how it should feel.
colors:
  primary: "#2563EB"
  on-primary: "#FFFFFF"
  background: "#F9FAFB"
  foreground: "#0F172A"
  muted-foreground: "#566376"
  border: "#CED5DE"
  background-dark: "#09090C"
  foreground-dark: "#F8FAFC"
typography:
  heading:
    fontFamily: Space Grotesk
    fontSize: 3rem
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: -0.025em
  body:
    fontFamily: DM Sans
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: 8px
  md: 10px
  lg: 12px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.lg}"
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.lg}"
  card-dark:
    backgroundColor: "{colors.background-dark}"
    textColor: "{colors.foreground-dark}"
  divider:
    backgroundColor: "{colors.border}"
    height: 1px
  caption:
    textColor: "{colors.muted-foreground}"
---

<!--
  Starting file for web-design. Every value above is an EXAMPLE.
  Replace each one with the value your code really uses, and name its source below.
  Delete what you did not measure. Check it: npx @google/design.md lint DESIGN.md
-->

## Overview

Two or three sentences: who uses this, and how it should feel (for example: calm, fast, sure).

## Colors

| Token | Value | Source in the code |
|---|---|---|
| primary | #2563EB | `--primary` in `src/index.css` |

## Typography

Which family is for headings and which is for body text. Name any accent face and when it is used.

## Layout

The page width, the section spacing and the grid. Say what happens at 375 px.

## Components

Buttons, cards and inputs: the real classes or tokens. Then the motion numbers:

| Motion | Web | Video (30 fps) |
|---|---|---|
| Hover, press | 150 ms | 5 frames |
| Enter | 350 ms, cubic-bezier(0.16, 1, 0.3, 1) | 11 frames, same curve |
| Spring (snappy) | stiffness 380, damping 30 | same numbers |

## Do's and Don'ts

- Do: things the brand always does.
- Don't: things that broke before. Give the date and say what broke.
