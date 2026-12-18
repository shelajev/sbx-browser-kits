# sbx Browser Kits · Orbit

Choose the agent, browser access and app in one Docker Sandboxes command.

Open index.html or serve this directory as a static site. All artwork, scripts and fonts are local. Keep the marketplace and security pages alongside the homepage. No build or API key is required.

The marketplace builds commands locally and never runs them. Edit kits.js for the kit references. Keep the static HTML fallback in sync. The combinations reflect Chromium tool registration and the sbx CLI agent list. Live app sign-ins and every agent combination have not been tested.

The artwork was generated for this site using Gemini Nano Banana 3. Font licenses are in assets/.

## Glass study
GlassTabs comes from https://github.com/bilalgursen/liquid-glass at eb79ea775ff7f099145a2731c4468dc756337fbf. See src/LICENSE and NOTICES.txt.

To rebuild the selector in sbx, run from the site folder

    cd src
    git clone --no-checkout https://github.com/bilalgursen/liquid-glass.git upstream
    git -C upstream checkout eb79ea775ff7f099145a2731c4468dc756337fbf -- src/components/liquid-glass
    mkdir -p components
    cp -R upstream/src/components/liquid-glass components/
    npm ci --ignore-scripts --min-release-age=7
    bash build.sh
    cp picker.css picker.js ../
