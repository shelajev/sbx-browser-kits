# Publish a kit in the marketplace

This registry lists kits from one Docker Hub namespace. The file `registry/ID.yaml` always maps to `docker.io/olegselajev241/sbx-ID`. Publish a public tag for both linux/amd64 and linux/arm64. If you lack push access, ask the namespace owner to publish the kit before you run the pin command. Test sign-in in a fresh sandbox before you open a pull request. The marketplace builds the commands, kit cards and network notes from that file.

## Update a version

Run these commands from the root of the sbx-browser-kits repository with Node 24 and curl. Replace `chromium-display` with your kit ID and `2.2.7` with the release you tested.

```sh
npm ci --ignore-scripts
npm run pin -- chromium-display 2.2.7
npm test
npm run build
npm run verify
git diff -- registry/
```

The pin command reads the public tag on Docker Hub, checks Linux support for amd64 and arm64, then writes the version and digest. Updating Chromium changes every quickstart. Updating a sign-in provider changes only the commands that use it.

Open `_site/marketplace.html` to preview the result. Check the default command, the sign-in options and the network notes. Commit the YAML file. Leave `_site` out of Git.

## Add an application

Create `registry/example.yaml` for a kit named `docker.io/olegselajev241/sbx-example`. This fictional app shows the smallest setup for email and Google sign-in.

```yaml
kind: app
title: Example
access: access to example.org on port 443.
address: https://example.org/login
task: Access the publication and its editor in sandbox Chromium.
modes: [manual]
logins:
  email: example-email
  google-signin: example-google
```

Run `npm run pin -- example 1.0.0` with the actual name and version. Follow the same checks as a version update. Give each login a unique sandbox name. The `email` option needs only the app and Chromium, while every other key must match a provider file.

Describe what the app kit makes accessible in `task`. Keep workflows and prompts out of the kit and the setup instructions.

In the app kit itself, add `com.docker.sandbox/agent-context@1` with a short `context.md`. The description appears in the agent’s kit list, so name the service and mention Chromium there. Include the app URL in the context. For service questions, suggest checking the browser first when automation is enabled, even in an empty workspace. Leave sign-in to the user and respect manual mode. See the [Advocu example](https://github.com/shelajev/advocu-sbx-kit/tree/main/advocu).

The first login and the first browsing mode are the defaults. Every mode applies to every login in that file. List only combinations you tested. For shared browsing, add `shared` to the modes. Set `explicitAgent: true` if the kit needs `automation=agent` to enable sharing. To offer a detachable window, append `advanced` after `shared`. For example, `modes: [manual, shared, advanced]` defaults to Manual. Advanced requires Shared and always passes `automation=advanced` immediately after Chromium. Keep manual-only apps at `modes: [manual]`. See [DEV Community](registry/devto.yaml) for an example.

The site links to `github.com/shelajev/example-sbx-kit` by default. Only repositories under `shelajev` are supported. If the default link is wrong, set `source` to the repository name ending in `-sbx-kit` and an optional `/tree/main/` subdirectory as in [Google Sign-in](registry/google-signin.yaml). Write the `access` field so it completes the sentence "Example kit adds ...".

## Add a sign-in provider

Copy [GitHub Sign-in](registry/github-signin.yaml) to a new file. Replace the title, network access and warning. Run the pin command for the new provider. Add its ID under `logins` in each app where you tested it. A provider alone never adds a login option.

## Review and release

Compare the network note with the kit policy. Check the source link and any warning about account access. The build checks that each public tag still matches its recorded digest. The generated commands use numbered tags, so a later change on Docker Hub can still affect what people install. Investigate a mismatch before accepting a new digest.

Pull requests do not start workflows. Run the checks locally before merging. After the one-time [Pages setup](README.md#first-deployment), merging to main publishes the static site when the checks pass. A daily check reports tag changes in GitHub Actions. If Hub is unavailable, retry the failed job. To roll back a listing, revert its registry change and run the checks again.
