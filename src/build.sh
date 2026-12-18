set -eu
node_modules/.bin/esbuild entry.tsx --bundle --platform=browser --target=es2020 --jsx=automatic --minify --legal-comments=inline --outfile=picker.js
node_modules/.bin/tailwindcss -i main.css -o picker.css --minify
