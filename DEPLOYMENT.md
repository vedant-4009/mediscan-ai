# Deploying MediScan AI 🚀

This guide takes you from "it runs on my laptop" to **two public links you can
put on LinkedIn**.

Why two hosts? The frontend is a static React bundle, but the backend loads
**PyTorch + TensorFlow and two real model files (~150 MB of weights)** and needs
roughly 2 GB of RAM. Vercel's serverless functions cap out at 250 MB, and
Render's free plan gives 512 MB — neither can run the real engine. Hugging Face
Spaces gives **2 vCPU / 16 GB RAM for free**, which fits comfortably. So:

| Piece | Host | Free? | Sleeps? |
| --- | --- | --- | --- |
| React frontend | **Vercel** | Yes | Never |
| FastAPI + both ML models | **Hugging Face Spaces** (Docker) | Yes | After ~48 h idle, wakes on visit |
| Auth + scan history | **Supabase** | Yes | Pauses after ~7 days idle |

> Login is **optional** in this app. If Supabase is ever paused, the demo still
> analyses X-rays in guest mode — only history stops being saved. That is
> deliberate: a sleeping database must never make the demo look broken.

Do the steps in order. Steps 2 and 3 both pull from GitHub, so GitHub goes first.

---

## Step 1 — Push to GitHub

From the project folder:

```bash
git init
git add .
git commit -m "Upgrade MediScan AI to multi-disease analysis with Grad-CAM"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main --force
```

`--force` is there because you are replacing an older version of the project in
an existing repo. **It overwrites the remote history** — if there is anything on
that repo you still want, back it up first.

Checks before you push:

- `.gitignore` exists and is not empty (it excludes `node_modules/`, `.venv/`, `build/`, `.env`).
- `backend/model/mediscan_model.h5` is 58 MB. GitHub warns above 50 MB but only
  hard-rejects above 100 MB, so it will go through fine.
- The only credential in the repo is the Supabase **publishable (anon)** key in
  `frontend/src/supabaseClient.js`. That key is designed to ship to browsers and
  is protected by Row Level Security. Never commit a `service_role` key.

---

## Step 2 — Backend on Hugging Face Spaces

1. Sign up at <https://huggingface.co> (free, no card).
2. **New → Space**. Name it `mediscan-ai`. Choose **Docker → Blank**, hardware
   **CPU basic (free)**, visibility **Public**. Create it.
3. Push this repo to the Space. It is just a second git remote:

   ```bash
   git remote add space https://huggingface.co/spaces/<hf-username>/mediscan-ai
   git push space main
   ```

   When git asks for a password, paste a **Hugging Face access token** with
   *write* permission (Settings → Access Tokens), not your account password.

4. Watch the **Building** logs. The first build takes **15–25 minutes** because
   it installs PyTorch and TensorFlow and bakes the pretrained DenseNet weights
   into the image. Near the end you should see:

   ```
   multi-disease : True 18 pathologies
   pneumonia     : True
   ```

   If the multi-disease line says `False`, the build fails on purpose rather
   than shipping a half-working demo — read the error above it.

5. Your backend URL is `https://<hf-username>-mediscan-ai.hf.space`.
   Confirm it: open `https://<hf-username>-mediscan-ai.hf.space/health` and you
   should get JSON showing both models loaded.

**Why the build bakes the weights in:** otherwise the first visitor triggers a
~90 MB download mid-request and the app looks frozen.

---

## Step 3 — Frontend on Vercel

1. Sign in at <https://vercel.com> with GitHub.
2. **Add New → Project**, import your repo. `vercel.json` already tells Vercel
   how to build from `frontend/`, so leave the defaults alone.
3. Add **Environment Variables** (Settings → Environment Variables):

   | Name | Value |
   | --- | --- |
   | `REACT_APP_API_URL` | `https://<hf-username>-mediscan-ai.hf.space` |
   | `REACT_APP_SUPABASE_URL` | `https://<your-ref>.supabase.co` |
   | `REACT_APP_SUPABASE_ANON_KEY` | your publishable / anon key |

4. **Deploy.** You get `https://<project>.vercel.app` — that is your demo link.

> These variables are baked in at build time by Create React App. If you change
> one later you must **redeploy**, not just save.

---

## Step 4 — Stop everything falling asleep

`.github/workflows/keepalive.yml` pings Supabase and the Space every Monday and
Thursday. Add three repo secrets to switch it on
(**Settings → Secrets and variables → Actions**):

| Secret | Value |
| --- | --- |
| `SUPABASE_URL` | `https://<your-ref>.supabase.co` |
| `SUPABASE_ANON_KEY` | your publishable / anon key |
| `BACKEND_URL` | `https://<hf-username>-mediscan-ai.hf.space` |

Then run it once by hand (**Actions → Keep services awake → Run workflow**) to
confirm it works. Missing secrets are skipped, so it never fails noisily.

GitHub disables scheduled workflows in repos untouched for 60 days; any commit
re-enables them.

---

## Step 5 — Check it like a stranger would

Open the Vercel link in a **private window** (so you are not logged in) and:

- [ ] Landing page loads, dark/light toggle works.
- [ ] **"Analyze an X-ray now"** works with no account.
- [ ] Upload a real chest X-ray → per-condition bars + Grad-CAM heatmap appear.
      The very first request may take up to a minute while the Space wakes; the
      UI says so after 12 seconds.
- [ ] PDF export downloads.
- [ ] Upload a non-image file → a clear error, no crash.
- [ ] Log in → analyse → the scan appears under **History**.
- [ ] Open it on your phone.

---

## When something breaks

| Symptom | Cause | Fix |
| --- | --- | --- |
| `Failed to fetch` on login | Supabase project auto-paused | Open the Supabase dashboard and restore it; then set up Step 4 |
| `Could not reach the analysis server` | `REACT_APP_API_URL` wrong, or Space asleep/crashed | Open `<backend>/health` directly; check the Space logs |
| Analysis hangs ~60 s then works | Normal cold start | Step 4 keeps it warm |
| Vercel build fails on a lint warning | CRA treats warnings as errors when `CI=true` | Already handled — `vercel.json` builds with `CI=false` |
| Space build killed | Ran out of build disk/time | Rebuild ("Factory reboot"); builds are cached after the first |

---

## Honest limits worth stating out loud

- Not a medical device, not clinically validated, **research and education only**.
- The multi-disease model is pretrained on public datasets (NIH ChestX-ray14,
  CheXpert, MIMIC-CXR, PadChest). It was not trained or validated by this
  project, and performance on your images is unknown.
- It expects a **frontal chest radiograph**. Feed it anything else and it will
  still output numbers — they will be meaningless.
- Grad-CAM shows where the model looked. That is not proof it looked for the
  right reason.
