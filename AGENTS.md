<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Project-Specific UI Rules

- **Footer contact details:** Email and phone number in the footer (`src/components/FooterClient.tsx`) must **never** be rendered as clickable links (`mailto:` / `tel:`) unless explicitly requested by the user. Keep them as plain text.
