# Public Frontend Deployment Guide (FinLedger)

The `frontend/` directory is pure HTML5, CSS3, and Vanilla JavaScript (`index.html`, `overview.html`, `transactions.html`, `analytics.html`, `planning.html`) with the live AWS API Base URL (`https://yfnp4isfk3.execute-api.ap-south-1.amazonaws.com`) already wired in `frontend/js/api.js`.

## Option 1: Vercel (Instant Public URL from `piyush` Branch)

Run inside `c:\AWS Project\frontend`:

```powershell
cd "c:\AWS Project\frontend"
npx vercel --prod
```

- Log in with GitHub/Vercel when prompted and accept the default static project settings.
- Vercel outputs a live HTTPS URL (e.g., `https://finledger-xxx.vercel.app`) immediately without merging to `main`.

## Option 2: GitHub Pages (Included Workflow)

`.github/workflows/deploy-pages.yml` is included on the `piyush` branch:

1. Open a Pull Request from `piyush` into `main` on GitHub (`Mahika2612/ExpenseTracker`).
2. Once merged, go to **Repository Settings -> Pages** and set **Source** to **GitHub Actions**.
3. The workflow deploys `frontend/` automatically to `https://mahika2612.github.io/ExpenseTracker/`.

## Option 3: AWS S3 Static Website Hosting

1. Create an S3 bucket in `ap-south-1`, disable "Block all public access", and enable **Static website hosting** with index document `index.html`.
2. Upload the contents of `frontend/` (`index.html`, `overview.html`, `transactions.html`, `analytics.html`, `planning.html`, `css/`, `js/`).
3. Attach a public `s3:GetObject` bucket policy for `arn:aws:s3:::<bucket-name>/*`.
