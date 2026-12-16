#!/bin/bash
# Rebuild the app from the prototype in ~/dev/growth/.mockups, then commit and push to publish.
set -e
cd "$(dirname "$0")"
SRC=~/dev/growth/.mockups
cp "$SRC/musclemap-male.js" "$SRC/might-logo.js" .
cp ~/dev/growth/motion/might-motion.js ~/dev/growth/motion/moves.js ~/dev/growth/motion/gallery.html motion/
sed -e 's|<html lang="en">|<html lang="en" data-app>|' -e '/FIGMA-CAPTURE/d' "$SRC/ember-home-today.html" > index.html
sed -e '/FIGMA-CAPTURE/d' "$SRC/ember-home-today.html" > boards.html   # every screen at once, for review
python3 - <<'PY'
s = open('index.html').read()
s = s.replace('<title>MIGHT · Body map + demos</title>', '<title>MIGHT</title>\n<link rel="manifest" href="manifest.webmanifest">\n<link rel="apple-touch-icon" href="apple-touch-icon.png">\n<link rel="icon" href="icon-192.png">', 1)
s = s.replace('</body>', '<script>if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");</script>\n</body>', 1)
open('index.html', 'w').write(s)
PY
sed -i '' "s/const C = \"might-[^\"]*\"/const C = \"might-$(date +%s)\"/" sw.js
rsync -a --delete --exclude wf-raw ~/dev/growth/site/ case-study/   # the case-study page
echo built
