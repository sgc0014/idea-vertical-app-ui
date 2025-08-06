## ✅ Pull Request Checklist

Before submitting a pull request, ensure the following:

### 🔧 Code Quality

- [ ] Code builds and runs locally without errors.
- [ ] Code follows the project's ESLint and Prettier rules.
- [ ] No unused variables, functions, or imports.
- [ ] All code is written in TypeScript with proper types (`any` is avoided).
- [ ] Interfaces are used for object definitions (prefer `interface` over `type`).
- [ ] Tailwind classes are used consistently and kept clean/readable.

### 📁 Structure & Modularity

- [ ] Component and logic are in the correct folders (e.g., `components`, `hooks`, `contexts`, etc.).
- [ ] Large components or logic are broken into smaller, reusable pieces.
- [ ] Context logic is wrapped with custom hooks (`useXYZ`) if applicable.

### 💄 UI/UX

- [ ] UI matches the design/figma file or project standard.
- [ ] Components are responsive and tested across screen sizes.
- [ ] Loading, empty, and error states are handled.
- [ ] Semantic HTML elements are used (`<button>`, `<section>`, `<nav>`, etc.).

### 🌐 Environment & Config

- [ ] Any new env vars are added to `.env.example`.
- [ ] API endpoints or third-party keys are behind `process.env.NEXT_PUBLIC_*`.

### 📝 Documentation

- [ ] All functions/components have clear comments if not self-explanatory.
- [ ] Complex logic is documented with JSDoc-style comments.
- [ ] PR description explains what and why — not just how.

### 🧹 Cleanup

- [ ] No `console.log()` or commented-out code.
- [ ] No leftover test data or mock states in code.

### 🙌 Collaboration

- [ ] PR is small and focused on a single purpose.
- [ ] Reviewers are tagged.
- [ ] Linked to related issue, ticket, or design if applicable.
- [ ] Commit messages follow conventional commit style.

---

✅ **Final Note:** Pull requests should leave the codebase in a better state than it was before — cleaner, more maintainable, and more understandable.
