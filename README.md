# sbx Browser Kits · Orbit

Choose the agent, browser access and app in one Docker Sandboxes command.

[Publish a kit](REGISTRY.md) by adding a YAML file to [registry](registry/). To preview the site in SBX with Node 24, run `npm ci --ignore-scripts` and `npm run build`, then open `_site/index.html`. The site needs no running server. It displays commands without executing them. Checks cover command generation. Live sign-ins still need manual testing.

## First deployment

Require a maintainer review and a passing build on main. Before merging the registry migration, change Settings → Pages → Source from the main branch to GitHub Actions. The workflow publishes only the generated `_site` directory. Pull requests and daily Hub checks never deploy. To retry, run the Kit marketplace workflow on main. To undo the migration, revert it before switching Pages back to the main branch root.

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
