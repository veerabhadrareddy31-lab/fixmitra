# FixMitra – Voice-First Civic Complaint Assistant

FixMitra is a voice-first civic assistance prototype that helps citizens report neighbourhood problems through a conversational interface.

## Problem
Reporting civic issues can involve lengthy forms and typing. This can make digital complaint services difficult for people who prefer speaking.

## Solution
FixMitra guides citizens through describing an issue, identifying its category, providing a location, reviewing the complaint and saving it locally.

## Features
- Voice-based complaint reporting.
- English and Telugu language options.
- Hindi support in the interface.
- Garbage, road, water, drainage, streetlight and other categories.
- GPS and manual location entry.
- Complaint review and confirmation.
- Searchable complaint history.
- Browser-based complaint persistence.
- Responsive user interface.

## Technology
- React and JavaScript
- Vite
- Tailwind CSS
- Lucide React
- Web Speech API
- Browser Geolocation API
- LocalStorage

## Requirements
- Node.js 20.19+ or 22.12+
- npm
- Chrome or Edge recommended for speech features

## Installation

Clone the repository:

~~~bash
git clone YOUR_PUBLIC_GITHUB_REPOSITORY_URL
cd YOUR_REPOSITORY_NAME
npm install
npm run dev
~~~

Open the local URL displayed in your terminal, usually http://localhost:5173/.

## Production Build

~~~bash
npm run build
npm run preview
~~~

The production build is generated in the dist directory.

## How It Works
1. Citizen describes a civic issue.
2. FixMitra identifies a likely issue category.
3. Citizen provides or confirms the location.
4. FixMitra prepares a complaint summary.
5. Citizen reviews and confirms.
6. Complaint is saved in the browser.
7. Citizen can view and manage saved complaints.

## Prototype Limitations
- Complaints are stored in browser LocalStorage.
- Complaints are NOT sent to government departments.
- Status progression is simulated for demonstration.
- Issue categorisation uses keyword-based application logic, not a trained AI model.
- Speech recognition accuracy and availability depend on browser support, microphone permissions and network conditions.
- GPS requires user permission and a supported browser context.

## Privacy
The current prototype does not use a central backend or government database. Complaint data remains in the browser on the device.

Avoid entering sensitive personal information.

## Future Scope
- Verified government complaint API integrations.
- Secure backend and cloud storage.
- More Indian language support.
- Verified authority routing.
- Real complaint status updates.
- Improved accessibility.

## Project Structure

~~~text
frontend/
├── public/
├── src/
│   ├── components/
│   ├── hooks/
│   ├── lib/
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── index.html
├── package.json
├── package-lock.json
└── vite.config.js
~~~

Built as a voice-first civic technology prototype for the Build for Bharat hackathon.
