---
name: "Internshala"
description: "A busy, high-energy job and internship portal for students and fresh graduates in India. The hero is deep navy with a bold sign-up box, then pale blue bands carry rows of cards. It feels practical and quick, built to get young job seekers to the next listing."
colors:
  background: "#ffffff"
  surface: "#eeeeee"
  text: "#484848"
  muted: "#666666"
  primary: "#00a5ec"
  on-primary: "#ffffff"
  border: "#eeeeee"
  inverse: "#333333"
  blue-100: "#cae7ff"
  neutral-400: "#8a8a8a"
  blue-400: "#008bdc"
  blue-500: "#3571bb"
  neutral-150: "#dddddd"
  blue-150: "#a4d4fc"
  blue-700: "#083269"
typography:
  display-lg:
    fontFamily: "Inter var"
    fontSize: 40px
    fontWeight: 800
    lineHeight: 1.2
  headline-md:
    fontFamily: "Inter var"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.25
  title-md:
    fontFamily: "Inter var"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 1.44
  body-md:
    fontFamily: "Inter var"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.57
  body-sm:
    fontFamily: "Inter var"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 1.33
  label-md:
    fontFamily: "Inter var"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1
rounded:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 16px
  full: 9999px
spacing:
  "2xs": 4px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 20px
  xl: 24px
  "2xl": 32px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.background}"
    typography: "{typography.label-md}"
    rounded: "{rounded.xs}"
    padding: 12px 16px
  button-secondary:
    backgroundColor: "#008bdc"
    textColor: "{colors.background}"
    typography: "{typography.label-md}"
    rounded: "{rounded.full}"
    padding: 8px 20px
    border: 1px solid null
  card:
    backgroundColor: "{colors.background}"
    rounded: "{rounded.lg}"
    padding: 24px
---

# Internshala

## Overview
A busy, high-energy job and internship portal for students and fresh graduates in India. The hero is deep navy with a bold sign-up box, then pale blue bands carry rows of cards. It feels practical and quick, built to get young job seekers to the next listing.

Personality: Practical, Energetic, Clear, Friendly.

## Colors
- Use primary (#00a5ec) for the main call to action and key links only, such as Know More and View details.
- Use on-primary (#ffffff) for text sitting on primary or on the dark blue hero, never on pale surfaces.
- Use blue-400 (#008bdc) for selected filter pills and pressed or secondary buttons, so they read as one step darker than primary.
- Use surface (#eeeeee) and the pale blue bands for section backgrounds, with background (#ffffff) for cards and the page base.
- Use text (#484848) for body copy and inverse (#333333) for headings. Use muted (#666666) and neutral-400 (#8a8a8a) for meta text like locations and durations.
- Use border (#eeeeee) and neutral-150 (#dddddd) for hairlines and dividers, and blue-700 (#083269) only for the dark hero and stats band.

## Typography
- Use display-lg (40px, weight 800) for the hero headline only, and headline-md (32px, weight 700) for major section titles.
- Use title-md (18px, weight 600) for card titles and sub-section headings like Fresher Jobs.
- Use body-md (14px, weight 400) for descriptions, company names and details.
- Use label-md (14px, weight 600) for buttons and links, and body-sm (12px, weight 500) for tags and small badges.
- Set everything in Inter var. Pair headings and body by size and weight alone, not by switching typefaces.

## Layout & Spacing
- Work on the 4px base scale, using steps such as 8, 12, 16, 24 and 32 for gaps and padding. Keep all new spacing on these steps.
- Align content to one shared left edge with generous section padding, and stack sections as full-width bands.
- Show cards in a row of four on desktop, with a horizontal slider and arrow controls beneath when there are more.
- Keep the density moderate: cards hold a title, company, a few meta lines and a footer action, with white space between them.

## Components
- Primary buttons use primary background, on-primary text, 4px radius, 12px by 16px padding and label-md text. Use them for the main action only.
- Filter pills use full-round radius, 8px by 20px padding and a single active state in blue-400. Inactive pills sit on white with a light border.
- Cards use white background, 16px radius, 24px padding and a very soft shadow. Do not add a border on top of the shadow.
- Links are primary-coloured, weight 600, with no underline and a small chevron. Use an underline only for inline text links in legal copy.

## Elevation
- sm: `rgba(0, 0, 0, 0.12) 0px 1px 0.5px 0px`
- md: `rgba(37, 98, 173, 0.08) 0px 2px 4px 0px`
- lg: `rgba(136, 166, 255, 0.04) 0px 1px 24px 0px`

## Do's and Don'ts
- Do keep primary for the one main action in each block, so the eye knows where to go.
- Do reuse the card and pill patterns so every new listing matches the rows above.
- Do lead with the job or course title, then company and key facts in smaller text.
- Do keep each section on the same left edge and the same card count.
- Don't avoid pale-blue or white text on primary, which fails contrast and is hard to read.
- Don't avoid inventing new button sizes or radii, since the page already has too many variants.
- Don't avoid adding extra accent colours beyond primary and one or two supporting blues.
- Don't avoid mixing several grey shades for body text. Stick to text and muted.

## Source
Measured from https://internshala.com/ with PageProofer's design system extractor (https://pageproofer.com/design-system-extractor/). Check the values against your own source files before treating them as final.
