# SBX Browser Kits

[Find a kit and copy its launch commands](https://shelajev.github.io/sbx-browser-kits/)

Run Chromium and Codex together in a Docker Sandbox with a separate browser profile. Choose the app and the sign-in method you normally use.

| App | Try it | Sign-in options |
| --- | --- | --- |
| [Sessionize](https://github.com/shelajev/sessionize-sbx-kit) | Review saved talks with Codex. | Classic Login or Google |
| [YouTube Studio](https://github.com/shelajev/youtube-studio-sbx-kit) | Compare your five most viewed videos over 90 days. | Google |
| [LinkedIn](https://github.com/shelajev/linkedin-sbx-kit) | Draft follow-ups from notes. Browse and send messages yourself. | LinkedIn password or Google |

Install [Docker Sandboxes](https://docs.docker.com/ai/sandboxes/) and set up [Codex access](https://developers.openai.com/codex/auth/). Check that `sbx create --help` lists `--display`.

Run the selected `sbx run` command from a new empty folder. SBX shares that folder with the sandbox. Sign in yourself in the sandbox Chromium window. Sessionize and Studio give Codex browser tools. Both LinkedIn configurations use `automation=off`. See [sandbox access](https://shelajev.github.io/sbx-browser-kits/security.html) for account permissions, network checks and clipboard settings.

## Work on the site

Open `index.html` directly or serve this directory on a static host. Keep `index.html`, `security.html`, `site.css`, `site.js` and `assets/` together. Relative links support a repository subpath. Fonts and their licenses live in `assets/fonts/`.

The HTML contains all five launch recipes. Native disclosures and radio buttons work without JavaScript. The script filters the index, adds copy buttons and moves the illustration slightly on scroll when motion is enabled.

When updating a recipe, check the versions in the app repository linked above. Keep the pinned [Chromium](https://github.com/shelajev/chromium-display-sbx-kit) and [Google Sign-in](https://github.com/shelajev/youtube-studio-sbx-kit/tree/main/google-signin) versions together. Sessionize and Studio use different Google Sign-in versions.
