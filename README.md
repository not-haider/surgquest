# SURGQUEST

SURGQUEST is a static study tracker for the surgery exam blueprint. It runs entirely in the browser: no accounts, server, API keys, database, or build step are needed.

## Run locally

Open `index.html` in a browser, or serve this folder with any static file server.

## Publish with GitHub Pages

1. Add the files in this folder to the root of a GitHub repository and push them to the `main` branch.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then select `main` and `/(root)`. Save.
4. Open the Pages URL shown there. For a project repository it will usually be `https://YOUR-USERNAME.github.io/REPOSITORY/`.

There is no Supabase setup or secrets configuration. GitHub Pages serves the HTML, CSS, and JavaScript as a static site.

## Progress and privacy

Topic progress, notes, and personal challenges are saved in this browser's local storage. They stay on this device and browser profile; they do not sync across devices or browsers. Clearing browser site data removes the saved progress.

## License

MIT. See [LICENSE](LICENSE).
