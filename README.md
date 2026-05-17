# Career Profile Website

Personal career profile website for Navjot Singh. The site is fully static and is configured to deploy from the `public/` folder with GitHub Pages.

## What's Included

- `public/index.html` with profile, skills, experience, projects, education, gallery, and contact sections.
- `public/styles.css` for the responsive visual design.
- `public/images/` containing the site photos.
- `.github/workflows/pages.yml` for GitHub Pages deployment.
- `server.js` for local preview only. GitHub Pages does not use Node or Railway.

## Local Preview

```sh
npm start
```

Then open `http://localhost:3000`.

## Deploying With GitHub Pages

1. Push this repository to GitHub on the `main` branch.
2. In the GitHub repository, go to **Settings > Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. Push a commit to `main`, or run the `Deploy to GitHub Pages` workflow manually from the **Actions** tab.

The workflow publishes the contents of `public/` directly, so `public/index.html` becomes the home page.
