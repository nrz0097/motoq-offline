# **App Name**: DriveWise

## Core Features:

- Vehicle Management: Add, view, and edit vehicle details including name and license plate number.
- Service Log Management: Record, view, and edit service entries with odometer readings, dates, and descriptions.
- Document Management: Store and manage vehicle-related documents with type, attached photo (Base64), and expiration dates.
- Next Service Progress & Reminder: Display vehicle cards with progress bars indicating the next service milestone based on configurable interval settings and provide visual 'Time to Service' alerts.
- Document Data Extraction: A generative AI tool to automatically extract relevant data (such as document type or expiration date) from uploaded document photos.
- Data Backup & Restore: Enable users to download all IndexedDB data as a JSON file and upload a JSON file to restore/overwrite current data.
- PWA Installability & Navigation: Ensure the application is a fully installable PWA with a manifest.json and features a fixed bottom navigation bar for intuitive mobile-first access.

## Style Guidelines:

- Background color: A deep, sophisticated dark grey with a subtle cool undertone (#14171A), creating a sleek and modern minimalist foundation.
- Primary accent color: A vibrant, electric blue (#4BA0F5) to highlight interactive elements, current selections, and emphasize key information, ensuring strong contrast against the dark background.
- Secondary accent color: A bright, clear teal-cyan (#11AFC6) used for progress indicators, secondary actions, and visual cues, complementing the primary blue.
- Headline and Body font: 'Inter' (sans-serif) for its modern, clean, and highly readable appearance, aligning with a minimalist design.
- Mobile-only layout enforced by a maximum width of 480px, horizontally centered on larger screens, optimizing for small form factors.
- Persistent bottom navigation bar providing clear and accessible primary navigation throughout the application.
- Use minimalist, crisp line icons that visually complement the modern, clean aesthetic without clutter.
- Implement subtle, smooth transitions for page changes and element interactions to enhance user experience without being distracting.