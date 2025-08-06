# 🧠 Frontend Development Guidelines

> This document outlines best practices

---

##🧑‍💻 TypeScript & Code Style

- Always use TypeScript (.tsx / .ts).
- Prefer interface over type for object definitions.
- Avoid using any; define proper types.
- Destructure props and keep components pure.

##📘 Documentation

- Add comments for non-obvious logic.
- Use doc comments (/\*_ ... _/) for exported functions and complex types.

---

## 🎨 Tailwind CSS Guidelines

- Prefer Tailwind utility classes for styling.
- Keep class lists short and readable.
- Use `clsx` or `classnames` for conditional styling.
- Avoid custom CSS unless absolutely necessary.

Example:

```tsx
import clsx from 'clsx';

export const Button = ({ label, variant = 'primary' }) => {
  return (
    <button
      className={clsx(
        'px-4 py-2 rounded text-white',
        variant === 'primary' && 'bg-blue-600',
        variant === 'secondary' && 'bg-gray-600'
      )}
    >
      {label}
    </button>
  );
};
```
