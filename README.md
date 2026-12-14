# a13n-pet

![Ten a13n-pet companions peeking into the Strawberry Letter Harness WebUI from the top and sides](https://raw.githubusercontent.com/saurlax/a13n-pet/main/.github/assets/cover.webp)

**a13n-pet** is a multi-pet desktop companion and manager App Plugin for [a13n Harness UI](https://github.com/converge-ai-labs/agent-foundation), with **a13n-chan** built in as the default pet. Place one or more companions along the bottom edge of the owner WebUI, manage them from the sidebar **Pets** page, and pair them with the **Strawberry Letter** theme.

## Try it

Requires Python 3.13 or newer. The plugin runs on Harness UI 0.54.x, and the Strawberry Letter theme requires a build with App Plugin theme support.

### Install from PyPI (recommended)

Use `uv` to install the plugin from PyPI and launch Harness WebUI in one command.

```sh
uv tool run --python 3.13 --with a13n-pet a13n-harness-ui webui
```

Open the local URL printed by Harness UI and sign in as the owner. **a13n-chan** appears on the main WebUI by default, and a **Pets** entry appears in the left sidebar.

### Run from source

For a local checkout, run the following command from the repository root.

```sh
uv tool run --python 3.13 --from 'a13n-harness-ui==0.54.0' --with . a13n-harness-ui webui
```

If you installed Harness UI as a uv tool from an Agent Foundation checkout, run the following command from the `a13n-pet` checkout to add the plugin to that tool environment. Then restart the WebUI.

```sh
uv pip install --python "$(uv tool dir)/a13n-harness-ui/bin/python" --no-deps .
```

### Disable the plugin

Add the following to your Harness UI configuration and restart the WebUI.

```yaml
app_plugins:
  apps:
    a13n-pet:
      enabled: false
```

## Sidebar Pet manager & multi-pet support

Open **Pets** in the sidebar (also reachable from **Settings → Apps → Pets**) to:

- **Place multiple pets**: Add multiple pet instances to the workbench at once, or temporarily hide the overlay without disabling the plugin.
- **Customize each pet**: Edit nicknames, adjust size (`72px–180px`), pick a resting anchor (`left` / `center` / `right`), toggle autonomous patrol, and toggle Agent activity sync per pet.
- **Control pets live**: Trigger a reaction, put a pet to sleep / wake it up, reset its position, and inspect its real-time pose.
- **Browse the Pet catalog**: Add a13n-chan, DeepSeek, GPT, Claude, Kimi, Qwen, Gemini, Grok, MiniMax, or Doubao. Each built-in pack has its own art for patrol, work, sleep, and reactions.

The AI companions are fan designs. The DeepSeek whale maid adapts ZipZipPipe's design, based on 上善无形's 溟月, under CC BY-NC-SA 4.0. [Model-sheet references by 花糕](https://www.mfuns.net/article/122451) · [ZipZipPipe](https://space.bilibili.com/4168597) · [上善无形](https://space.bilibili.com/4456176) · [DeepSeek character license](https://github.com/PC2005-cloud/dsh-pet#许可)

Click any companion to see an animated reaction. One mouse reaction playfully follows your live pointer for a moment. Drag a pet with the mouse or touch—she flails when lifted and settles back after landing. Auto-sleep timeout is configurable in the Pet manager (default 90 seconds). Reduced-motion settings disable autonomous movement and replace sprite loops with their first frames.

## Strawberry Letter theme

On Harness WebUI builds with App Plugin theme support ([#2204](https://github.com/converge-ai-labs/agent-foundation/pull/2204)), choose **Strawberry Letter** under **Settings → Preferences → Appearance**. It adds blush paper, dotted margins, lavender curves, and candy-pink primary buttons. Companions are available with any theme.

Buttons and menu items squash on press and spring back on release. Primary mouse clicks scatter petals and little stars across the workbench. Both effects follow the system's reduced-motion and forced-color preferences.

To make it the WebUI default, set the following in the Harness UI configuration:

```yaml
app_plugins:
  surfaces:
    theme: a13n-pet:strawberry-letter
```

## Activity mapping

The [Harness UI activity bridge](https://github.com/converge-ai-labs/agent-foundation/blob/d5a28b98b114d6548f12aa5b76e97b65201a09b3/frontend/apps/a13n-harness-ui/src/app-plugins/host-activity.ts) exposes the overall state (`idle`, `busy`, `waiting`), counts and IDs of running and waiting root Threads, and the focused Thread's phase.

| Signal | Companion |
| --- | --- |
| Focused Thread is `preparing` or `running_tool` | Searches in place with a magnifier |
| Focused Thread is `thinking` or host is `busy` with no more specific focused phase | Sits and turns pages |
| Focused Thread is `streaming` | Turns pages faster |
| Focused Thread is `waiting_input` or host is `waiting` without a more specific focused phase | Stands and displays an ellipsis |
| Focused Thread is `error` and the host is otherwise idle with fresh status | Stands and displays an alert |
| No activity, or activity data is unavailable | Walks (if patrol is enabled), stands, then sleeps on the inactivity timer |

## Architecture

- [App manifest](src/a13n_pet/__init__.py) declares the `a13n-pet` App Plugin via the `a13n_harness_ui.app_plugins` entry point.
- [Plugin entry](src/a13n_pet/static/index.js) registers the sidebar item (`Pets`), management page, settings view, and overlay stage.
- [Pet catalog](src/a13n_pet/static/catalog.js) defines the species pack registry (`a13n-chan` default pack under `src/a13n_pet/static/pets/a13n-chan/`).
- [Pet store](src/a13n_pet/static/store.js) persists multi-pet state via `app.storage`, syncs across views/tabs, and provides a live command & runtime pose bus.
- [Overlay stage](src/a13n_pet/static/stage.js) renders all visible pet instances with drag, patrol, reactions, sleep, and host activity mapping.
- [Pet manager](src/a13n_pet/static/manager.js) renders the sidebar Pet management page, sidebar count badge, and Settings view.
- [Activity mapping](src/a13n_pet/static/activity.js) turns the host snapshot and focused phase into a pose.
- [Sprite stylesheet](src/a13n_pet/static/overlay.css) and [Manager stylesheet](src/a13n_pet/static/manager.css) style the overlay and management views.
- [Theme stylesheet](src/a13n_pet/static/strawberry-letter.css) applies the Strawberry Letter palette and decorative details.

Build the wheel and source distribution with `uv build`. See the [Harness UI App Plugin contract](https://github.com/converge-ai-labs/agent-foundation/blob/release/a13n-harness-ui-v0.54.0/spec/a13n-harness-ui/15-app-plugins.md).
