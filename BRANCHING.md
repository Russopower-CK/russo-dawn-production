# Shopify Theme Branch Guide

`main` is production and the source of truth. `dev` is for experiments. Run these commands in the theme repository in VS Code's PowerShell terminal.

## Before changing branches

```powershell
git status
```

Start with a clean working tree. Commit or stash unfinished work first. Shopify/PageFly may add commits to either branch, so fetch before comparing.

## Check what's different

```powershell
git fetch origin
git diff --name-status origin/main origin/dev
git diff --stat origin/main origin/dev
```

- `A` = added, `M` = modified, `D` = deleted.
- To see the actual edits: `git diff origin/main origin/dev`
- No output from `git diff` means tracked file contents match. This does **not** mean the branches have identical history.

## Choose how to bring dev changes to main

**Merge** when you're wrapping up an experiment cycle and are okay with all `dev` commits becoming part of `main`'s history, even if you reject some file changes.

**Restore** when you want to promote file versions without merging `dev` history, especially if you may promote other experiments later. `restore` means “take this file's version from that branch”; it does **not** create a commit.

### Option A: Merge, review, reject files, commit

Start clean on `main`:

```powershell
git switch main
git pull --ff-only origin main
git fetch origin dev
git merge --no-commit --no-ff origin/dev
```

In VS Code, review the staged changes. For a file you **reject**, return both its staged and working copies to pre-merge `main` (replace the example path):

```powershell
git restore --source=HEAD --staged --worktree -- snippets/header-search.liquid
```

Keep approved files staged. Resolve any merge conflicts before committing. Check:

```powershell
git diff --cached --stat
git status
```

Then commit the merge and push:

```powershell
git commit -m "Promote approved dev changes"
git push origin main
```

**Important:** Merely *unstaging* a file does not reject its changes. The merge records all `dev` commits as merged, including commits containing rejected changes. Those changes won't automatically be offered again by a later merge.

To cancel an unfinished merge instead: `git merge --abort`.

### Option B: Restore selected files without merging history

Start clean on `main`:

```powershell
git switch main
git pull --ff-only origin main
git fetch origin dev
```

Review changed file names with `git diff --name-status main origin/dev`, then bring over whichever files you want (example):

```powershell
git restore --source=origin/dev --worktree -- assets/product-modal.js
```

This replaces that file with its `dev` version, **not** an intelligent line-by-line merge. For a brand-new file on `dev`, the same command works. Repeat for other files. In VS Code Source Control, inspect diffs, stage approved files, and commit:

```powershell
git diff --cached --stat
git commit -m "Promote selected dev files"
git push origin main
```

Other experiments stay on `dev` for later. Avoid restoring the entire repository (`-- .`) unless you're comfortable replacing every shared file with the `dev` version.

## Check before pushing

```powershell
git status
git diff --stat origin/main HEAD
git log --oneline origin/main..HEAD
```

- `diff` shows the combined **committed file changes** not yet on remote `main`.
- `log` shows the **commits** to push. Four commits can change only three files.
- During an unfinished merge, use `git diff --cached --stat` to inspect staged changes; `HEAD` does not include the pending merge.

## Start a fresh dev cycle: make dev exactly match main

**Only when you're ready to discard remaining dev experiments.** This rewrites remote `dev` history. Make sure nobody needs its unpromoted work.

```powershell
git switch main
git pull --ff-only origin main
git switch dev
git reset --hard main
git fetch origin dev
git push --force-with-lease origin dev
```

If the force-with-lease push is rejected, stop and inspect new remote work instead of forcing harder.

Verify after pushing:

```powershell
git switch main
git fetch origin
git diff --stat main origin/dev
git rev-parse main origin/dev
```

No diff output means tracked files match; identical hashes mean both branches point to the exact same commit.

## Keep unfinished dev work while updating it from production

```powershell
git switch main
git pull --ff-only origin main
git switch dev
git merge main
```

This merges newer production changes into `dev` without intentionally discarding experiments. Resolve conflicts if Git reports any, then push `dev` when ready.
