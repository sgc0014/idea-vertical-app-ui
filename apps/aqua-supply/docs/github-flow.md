# 🧬 GitHub Flow – Team Guidelines

This document outlines the GitHub Flow we follow for collaborative development and safe production deployments.

---

## 🔁 Branch Strategy

### `main`

- **Production branch**
- Reflects the live/stable state of the application.
- Only updated from `develop` after tested and verified.

### `develop`

- **QA/staging branch**
- Active feature development happens here.
- Pull requests are merged into this branch (via squash merge).
- Used for QA and pre-production testing.

### `feature/*`

- Branches created off of `develop`.
- Used for individual features, bug fixes, or enhancements.
- Naming convention:
  - `feature/CPD-619-login-page`
  - `feature/CPD-620-fix-navbar-crash`

---

### `fixes/*`

- Branches created off of `develop`.
- Used bug fixes, or minor feedbacks.
- Naming convention:
  - `fixes/CPD-619-login-page`
  - `fixes/CPD-620-fix-navbar-crash`

---

## 🧱 Typical Flow

### 1. Create a feature branch

git checkout develop
git pull
git checkout -b feature/your-feature-name

### 2. Work, commit, and push

Use clear, meaningful commit messages.
Push your feature branch frequently:

### 3. Create a Pull Request to develop

Use Squash and Merge.
Title the PR meaningfully.
Include testing steps, screenshots, or context if needed.
Request review and wait for approval.

### 4.Merge to develop

Always squash and merge to keep history clean.
QA team tests on the develop branch.

### 5.Promote to main

---

#⚙️ Hotfixes

##Urgent fix in production
1.Create a branch from main:
2.Fix the issue, test, and PR to main
3.After merging to main, also merge it back to develop

##Normal priority fix in production
1.Create a branch from develop:
2.Fix the issue, test, and PR to develop
