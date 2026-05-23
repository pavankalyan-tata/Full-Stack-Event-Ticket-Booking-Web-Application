// services/imageService.js — Photorealistic event images via Pollinations.ai (free, no API key)
const fs   = require('fs');
const path = require('path');

const IMAGES_DIR = path.join(__dirname, '..', 'public', 'images');
if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR, { recursive: true });

// ── Rich photorealistic scene descriptions per department ────────────────────
const DEPT_SCENES = {
  'Computer Science & Engineering':
    'university students intensely working on laptops during a competitive coding hackathon, ' +
    'rows of computers with glowing screens showing code editors, focused participants, ' +
    'neon ambient lighting, modern computer lab, programming competition',

  'Information Technology':
    'tech students collaborating around large monitors showing dashboards and network diagrams, ' +
    'IT project presentation in university auditorium, modern tech workspace, ' +
    'glowing blue server room, data visualization screens, networking event',

  'Electronics & Communication':
    'engineering students assembling circuit boards and testing with oscilloscopes at lab benches, ' +
    'electronic components and soldering tools spread on tables, PCB prototypes, ' +
    'multimeters and measurement instruments, electronics workshop',

  'Mechanical Engineering':
    'mechanical engineering students working with CNC machines and robotic arms in an industrial workshop, ' +
    'metal fabrication, 3D printers, engineering blueprints pinned on walls, ' +
    'safety goggles and hard hats, industrial machinery',

  'Civil Engineering':
    'civil engineering and architecture students presenting scale models of buildings and bridges, ' +
    'construction drawings and AutoCAD designs on monitors, surveying equipment outdoors, ' +
    'structural models, site visit with hard hats',

  'Electrical Engineering':
    'electrical engineering students testing high voltage equipment and circuit setups, ' +
    'power electronics lab with oscilloscope waveforms, electrical panels, ' +
    'students analyzing circuit boards, energy systems demonstration',

  'MBA / Management':
    'business school students giving confident presentations in a modern seminar hall, ' +
    'audience of well-dressed students, PowerPoint slides projected on screen, ' +
    'panel discussion with microphones, professional networking event, conference room',

  'All Departments':
    'vibrant college cultural and technical festival with hundreds of diverse students, ' +
    'colorful stage performances and exhibition stalls, crowd of enthusiastic university students, ' +
    'decorative banners and stage lighting, fest atmosphere, outdoor campus event',
};

const DEFAULT_SCENE =
  'exciting college event with enthusiastic students in a university auditorium, ' +
  'dramatic stage lighting, professional event setup, large audience of students';

// ── Build a photorealistic prompt ────────────────────────────────────────────
function buildPrompt(name, department, description) {
  const scene = DEPT_SCENES[department] || DEFAULT_SCENE;
  const extra  = description ? ` Topic: ${description}.` : '';
  return (
    `Photorealistic professional photography of ${scene}.${extra} ` +
    `Event name context: "${name}". ` +
    `Shot with Canon EOS camera, 24mm lens, shallow depth of field, cinematic lighting, ` +
    `vivid colors, high detail, 4K quality, landscape photo. ` +
    `NO text, NO words, NO watermarks in the image.`
  );
}

// ── Download image from Pollinations.ai and save locally ─────────────────────
async function generateAndSaveImage(eventId, name, department, description, attempt = 1) {
  const MAX_ATTEMPTS = 3;
  try {
    console.log(`🎨 Generating image for event #${eventId}: "${name}" (attempt ${attempt})...`);

    const prompt = buildPrompt(name, department, description);
    const seed   = eventId * 1337;
    const encoded = encodeURIComponent(prompt);
    const url = `https://image.pollinations.ai/prompt/${encoded}?width=800&height=450&nologo=true&seed=${seed}&enhance=true&model=flux-realism`;

    const response = await fetch(url, {
      headers: { 'User-Agent': 'TicketApp/1.0' },
      signal: AbortSignal.timeout(90000), // 90s timeout
    });

    // Rate limited — back off and retry
    if (response.status === 429) {
      if (attempt < MAX_ATTEMPTS) {
        const wait = attempt * 15000; // 15s, 30s
        console.warn(`⏳ Rate limited on event #${eventId}, retrying in ${wait / 1000}s...`);
        await new Promise(r => setTimeout(r, wait));
        return generateAndSaveImage(eventId, name, department, description, attempt + 1);
      }
      throw new Error('Rate limited after ' + MAX_ATTEMPTS + ' attempts');
    }

    if (!response.ok) {
      throw new Error(`Pollinations returned HTTP ${response.status}`);
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('image')) {
      throw new Error(`Unexpected content-type: ${contentType}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    const buffer      = Buffer.from(arrayBuffer);

    if (buffer.length < 5000) {
      throw new Error(`Image too small (${buffer.length} bytes)`);
    }

    const filename = `event-${eventId}.jpg`;
    const filepath = path.join(IMAGES_DIR, filename);
    fs.writeFileSync(filepath, buffer);

    const imageUrl = `/public/images/${filename}`;
    console.log(`✅ Image saved → ${imageUrl} (${Math.round(buffer.length / 1024)} KB)`);
    return imageUrl;

  } catch (err) {
    console.error(`❌ Image generation failed for event #${eventId}:`, err.message);
    return null;
  }
}

module.exports = { generateAndSaveImage };
