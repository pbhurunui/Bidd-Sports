const sharp = require('sharp');
const fs = require('fs');

// Create a simple SVG logo programmatically
const svgLogo = `
<svg width="512" height="512" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#0066cc;stop-opacity:1" />
      <stop offset="100%" style="stop-color:#ffd700;stop-opacity:1" />
    </linearGradient>
  </defs>
  
  <!-- Background circle -->
  <circle cx="256" cy="256" r="240" fill="url(#grad1)" stroke="#004499" stroke-width="8"/>
  
  <!-- Running track -->
  <ellipse cx="256" cy="256" rx="180" ry="80" fill="none" stroke="#ffffff" stroke-width="12" opacity="0.8"/>
  <ellipse cx="256" cy="256" rx="140" ry="60" fill="none" stroke="#ffffff" stroke-width="8" opacity="0.6"/>
  
  <!-- Letter B -->
  <text x="256" y="300" font-family="Arial, sans-serif" font-size="192" font-weight="bold" fill="#ffffff" text-anchor="middle">B</text>
  
  <!-- Small trophy -->
  <path d="M200 100 L220 80 L240 100 L220 120 Z" fill="#ffd700" opacity="0.9"/>
  <rect x="216" y="120" width="8" height="32" fill="#ffd700" opacity="0.9"/>
  
  <!-- Small medal -->
  <circle cx="312" cy="100" r="24" fill="#ffd700" opacity="0.9"/>
  <rect x="304" y="124" width="16" height="40" fill="#0066cc" opacity="0.7"/>
</svg>
`;

async function createLogos() {
  try {
    // Create 512x512 PNG
    await sharp(Buffer.from(svgLogo))
      .png()
      .resize(512, 512)
      .toFile('public/bidd-sports.png');
    
    // Create 192x192 icon
    await sharp(Buffer.from(svgLogo))
      .png()
      .resize(192, 192)
      .toFile('icons/icon-192.png');
    
    // Create 512x512 icon
    await sharp(Buffer.from(svgLogo))
      .png()
      .resize(512, 512)
      .toFile('icons/icon-512.png');
    
    console.log('✅ All logo files created successfully!');
    console.log('Created:');
    console.log('  - public/bidd-sports.png (512x512)');
    console.log('  - icons/icon-192.png (192x192)');
    console.log('  - icons/icon-512.png (512x512)');
    
  } catch (error) {
    console.error('❌ Error creating logos:', error);
  }
}

createLogos();