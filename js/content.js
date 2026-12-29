// Everything you are likely to replace lives here. Headlines and short texts are in index.html.

export const IMAGES = {
  founder: 'assets/img/founder.webp',            // the full photograph, shown whole at the end
  room: 'assets/img/founder-room.webp',          // same photograph with the founder lifted out (for depth)
  cutout: 'assets/img/founder-cutout.webp',      // the founder, lifted from the same photograph
  macro: 'assets/img/macro-thread.webp',         // seen through the inspection lens
  garments: ['assets/img/garment-peach.webp', 'assets/img/garment-white.webp', 'assets/img/garment-red.webp'],
};

// To show a certificate, save its image in assets/certificates/ and put the path in `image`,
// for example image: 'assets/certificates/udyam.webp'. Without an image only its name and date appear.
// Hide PAN, GSTIN, phone, email, address, registration numbers and QR codes in the image first. The same images are shown larger near the end of index.html.
export const CERTIFICATES = [
  { title: 'MSME Udyam Registration', date: '27 August 2021', image: 'assets/certificates/udyam.webp' },
  { title: 'MSME ZED Pledge Certificate', date: '13 January 2026', image: 'assets/certificates/zed-pledge.webp' },
  { title: 'Walmart Vriddhi Path 2 Certificate', date: '14 December 2026', image: 'assets/certificates/walmart-vriddhi.webp' },
  { title: 'Trade Mark WELTA, Class 25', date: 'Registered', image: 'assets/certificates/trademark.webp' },
  { title: 'GST Registration', date: '10 January 2026', image: null },
];

// The workshop chapter: cloths on a line, two for each caption (texts in index.html, data-cap w0 to w3).
// `video` is optional: a short silent loop, H.264 MP4. `image` shows until it plays, and always for people who prefer less motion.
const work = n => `assets/work/${n}`;
export const WORKSHOP = [
  [{ image: work('lucknow-gate.webp'), video: work('lucknow-gate.mp4') }, { image: work('lucknow-mosque.webp'), video: work('lucknow-mosque.mp4') }],
  [{ image: work('block-printing.webp') }, { image: work('workshop.webp'), video: work('workshop.mp4') }],
  [{ image: work('river.webp'), wide: 9 }, { image: work('drying.webp'), video: work('drying.mp4'), wide: 6 }],
  [{ image: work('white-chikankari.webp'), video: work('white-chikankari.mp4') }, { image: work('green-panel.webp'), video: work('green-panel.mp4') }],
];

export const YEARS = ['2021', '2022', '2023', '2024', '2025', '2026', '2027'];

// The map chapter, in the order visited. The cards themselves are in index.html (data-cap m0 to m4).
export const EXHIBITIONS = [
  { id: 'm0', date: 'Nov 2022', city: 'Kolhapur', state: 'Maharashtra', lat: 16.7050, lon: 74.2433, title: 'First Live Exhibition', note: 'WELTA debuted its first live exhibition in Kolhapur, Maharashtra.' },
  { id: 'm1', date: 'Feb 2023', city: 'Kolhapur', state: 'Maharashtra', lat: 16.7050, lon: 74.2433, title: 'Live Exhibition', note: 'Returned to Kolhapur, Maharashtra for a live showcase.' },
  { id: 'm2', date: 'Aug 2023', city: 'Rajkot', state: 'Gujarat', lat: 22.3039, lon: 70.8022, title: 'Rajkot Exhibition', note: 'Showcased WELTA in Rajkot, Gujarat.' },
  { id: 'm3', date: 'Sep 2023', city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lon: 72.5714, title: 'Ahmedabad Exhibition', note: 'Presented WELTA in Ahmedabad, Gujarat.' },
  { id: 'm4', date: 'Dec 2026', city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lon: 80.9462, title: 'DIC · NDTV Ujala Presentation & Exhibition', note: 'Presentation and exhibition in Lucknow via DIC / NDTV Ujala.' },
];

// Cloth colours for the fabric selection scene
export const SWATCHES = ['#2B463A', '#C98A6B', '#E8DFCF', '#E3C77F', '#8E1B2C', '#33407E'];

export const CHAPTERS = [
  ['founder', 'Pooja Pawar'],
  ['craft', 'The Art of Indian Craft'],
  ['p1', 'The Creative Process'],
  ['w0', 'Inside the Workshop'],
  ['y0', 'The Business Journey'],
  ['m0', 'Exhibitions Across India'],
  ['learn', 'Recognition & Learning'],
  ['purpose', 'Crafted with Purpose'],
  ['final', 'WELTA'],
];
