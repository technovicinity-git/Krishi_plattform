# Deployment

hadiana.com runs on a Namecheap VPS (Ubuntu 24.04): Next.js under pm2 (`krishi`, port 3000) behind Nginx with a Let's Encrypt certificate.

## Automatic (GitHub Actions)

| Workflow | When | What |
|---|---|---|
| **CI** (`ci.yml`) | every pull request, every push to `main` | web: typecheck, lint, tests, build · mobile: generated files, analyze, tests |
| **Deploy** (`deploy.yml`) | CI passed on a push to `main`, or by hand | deploys that exact commit to hadiana.com, then checks the live site |
| **Android APK** (`android-apk.yml`) | push to `main` that changes `mobile/`, tag `app-v*`, or by hand | release-signed APK as an artifact; on `app-v*` tags also a GitHub Release |

Repository secrets (Settings → Secrets and variables → Actions):

- `VPS_SSH_KEY`: private key whose public half is in the server's `/root/.ssh/authorized_keys` with `command="/root/deploy-krishi.sh"`, so it can only deploy.
- `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`: the app's release signing key (alias `krishi`). Keep a backup of the keystore: losing it means users must uninstall to get updates, and Google Play won't accept updates.

**Database migrations are not automatic.** Apply them with `yarn db:migrate` (in `web/`) before merging code that needs them.

## The deploy script

`deploy-krishi.sh` is installed on the server as `/root/deploy-krishi.sh`. After changing it here, copy it to the server again.

It takes a commit id (or nothing for the latest `main`), refuses anything that isn't a commit on `main`, builds, restarts, and checks `http://127.0.0.1:3000/en`. If the build or that check fails, it rebuilds and restarts the previous version.

By hand:

```bash
ssh -i ~/.ssh/krishi_vps root@104.207.66.239 /root/deploy-krishi.sh
```

## Server layout

- Code: `/var/www/krishi` (a clone of `main`, using a read-only GitHub deploy key)
- Env: `/var/www/env/krishi.env`, linked as `web/.env`
- Logs: `pm2 logs krishi`
