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

## Daily activity

Subscribe to the [Atom feed](https://raw.githubusercontent.com/shelajev/sbx-browser-kits/activity/feed.atom) for the latest 100 public issues and pull requests. The [activity workflow](https://github.com/shelajev/sbx-browser-kits/actions/workflows/activity.yml) checks the marketplace and each distinct public registry source daily at 06:37 UTC. Private or missing repositories are identified in the summary and excluded from publication. Each summary separates open issues and PRs. The activity branch records public counts and IDs only in state.json and public titles and links in feed.atom.

The first run treats only the preceding 24 hours as new. Subsequent runs compare IDs with the previous successful snapshot, including items already closed. Newly listed repositories bring their history into that comparison. Run manually on main to refresh. A failed fetch leaves the snapshot untouched.

Optional plain-text email uses three repository Actions secrets. Set ACTIVITY_FROM to a Resend-verified sender, ACTIVITY_TO to the recipient and RESEND_API_KEY to a sending-only key. Leave all three unset for feed-only operation. With delivery enabled, only new items trigger mail. There is no catch-up email for items already recorded before enabling delivery. A rejected request fails the run before publishing the next snapshot. Retrying an identical batch uses the same idempotency key.
