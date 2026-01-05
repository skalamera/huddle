# Favicon Setup Instructions

Your logo.svg has been copied to `/public/logo.svg` and will work as a favicon in modern browsers.

## Required PNG Sizes

To ensure compatibility across all devices and browsers, you need to create PNG versions of your logo in these sizes:

1. **favicon-16x16.png** (16×16 pixels) - Browser tabs
2. **favicon-32x32.png** (32×32 pixels) - Browser bookmarks
3. **apple-touch-icon.png** (180×180 pixels) - iOS home screen
4. **android-chrome-192x192.png** (192×192 pixels) - Android home screen (optional)
5. **android-chrome-512x512.png** (512×512 pixels) - Android splash screen (optional)

## How to Create PNG Files

### Option 1: Online Tool (Easiest)
1. Go to https://favicon.io/favicon-converter/ or https://realfavicongenerator.net/
2. Upload your `logo.svg`
3. Download the generated favicon package
4. Extract and copy the PNG files to `/public/` folder

### Option 2: Using Design Software
1. Open `logo.svg` in Figma, Sketch, or Adobe Illustrator
2. Export as PNG in each required size
3. Save them with the exact filenames listed above in `/public/`

### Option 3: Command Line (if you have ImageMagick)
```bash
cd public
convert logo.svg -resize 16x16 favicon-16x16.png
convert logo.svg -resize 32x32 favicon-32x32.png
convert logo.svg -resize 180x180 apple-touch-icon.png
convert logo.svg -resize 192x192 android-chrome-192x192.png
convert logo.svg -resize 512x512 android-chrome-512x512.png
```

## Current Status

✅ SVG favicon configured (works in modern browsers)
⏳ PNG files needed for full compatibility

Once you add the PNG files, the favicon will display correctly when:
- Bookmarking the site
- Adding to iOS home screen
- Adding to Android home screen
- Viewing in browser tabs

