# Push to GitHub Pages (Windows)

This project is configured for:
- Repository: `https://github.com/chihab-gheraibia/tokwatt-dashboard`
- Live URL after successful deployment: `https://chihab-gheraibia.github.io/tokwatt-dashboard/`

## 1. Prepare the project
1. Extract the ZIP to a normal folder (not inside another ZIP).
2. Install Git for Windows, GitHub CLI and Node.js 20.19+; Python 3.10+ is also required.
3. Double-click `START_LOCAL.bat` once. It downloads the public CSVs, builds the dashboard data and checks that the app starts locally.
4. Stop the local server with `Ctrl+C` when ready.

## 2. Sign in and push
Open PowerShell in the extracted project folder:

```powershell
gh auth login
git init
git branch -M main
git remote add origin https://github.com/chihab-gheraibia/tokwatt-dashboard.git
git add .
git commit -m "feat: build TokWatt research dashboard"
git push -u origin main
```

If Git says `origin` already exists, inspect it with `git remote -v` and do not add it again. If the push is rejected because the GitHub repository already contains a README or other initial commit, integrate that history before pushing:

```powershell
git pull origin main --allow-unrelated-histories
# Resolve any conflicts, then:
git add .
git commit -m "merge: integrate existing repository history"
git push -u origin main
```

Do not force-push. If the target repository already has project code, review it before merging rather than overwriting it.

## 3. Enable GitHub Pages
In the GitHub repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**.

The included workflow will then fetch the ten source tables, run the Python tests, build the frontend and deploy the site whenever you push to `main`. Follow **Actions** in GitHub to watch the run.

## 4. Verify the live site
After the workflow succeeds, open:

https://chihab-gheraibia.github.io/tokwatt-dashboard/

If the workflow fails, open the failed run in the **Actions** tab and inspect the first failing step. Do not enable Pages with the legacy branch-folder deployment option; this project uses the Actions workflow.
