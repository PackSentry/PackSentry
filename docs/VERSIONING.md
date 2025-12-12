_Last updated: 2025-12-11_

# PackSentry – Version Management

PackSentry uses automatic semantic versioning to track releases and development progress.

## Version Scheme

- **0.x.x** - Pre-production development builds
- **1.0.0** - First MVP release (production-ready)

## How It Works

Version numbers are automatically updated by a GitHub Actions workflow when code is pushed to the `dev` or `main` branches. The system analyzes commit messages since the last git tag and determines the appropriate version bump.

### Version Bump Rules

| Commit Type | Version Bump | Example |
|------------|--------------|---------|
| `feat:` | Minor (0.1.0 → 0.2.0) | New features |
| `fix:` | Patch (0.1.0 → 0.1.1) | Bug fixes |
| `feat!:` or `BREAKING CHANGE:` | Major (0.x.x → 1.0.0) | Breaking changes |
| `docs:`, `chore:`, `refactor:`, etc. | No change | Non-version-affecting changes |

### Version Storage

The version number is stored in two places:
1. **`package.json`** - Standard Node.js/Next.js version field
2. **`VERSION`** - Standalone text file for easy access

Both files are automatically updated together to keep them in sync.

## Automatic Version Bumping

### CI/CD Workflow

The `.github/workflows/version-bump.yml` workflow:
1. Triggers on push to `dev` or `main` branches
2. Analyzes commits since the last git tag
3. Determines bump type based on conventional commit messages
4. Updates `package.json` and `VERSION` file
5. Creates a git tag (e.g., `v0.2.0`)
6. Commits and pushes the changes back to the repository

### Commit Message Examples

**Minor bump (0.1.0 → 0.2.0):**
```
feat: add packing screen UI
feat: implement CSV product import
```

**Patch bump (0.1.0 → 0.1.1):**
```
fix: handle duplicate barcode scans correctly
fix: prevent race condition in order status updates
```

**Major bump (0.9.0 → 1.0.0):**
```
feat!: redesign authentication system

BREAKING CHANGE: User authentication now requires OAuth only
```

Or:
```
feat!: migrate to new database schema

BREAKING CHANGE: Order status enum values have changed
```

**No version bump:**
```
docs: update API documentation
chore: update dependencies
refactor: reorganize component structure
test: add unit tests for scan validation
```

## Manual Version Bumping

For special cases (like the MVP release to v1.0.0), you can manually trigger a version bump:

### Option 1: GitHub Actions Manual Trigger

1. Go to the "Actions" tab in GitHub
2. Select "Version Bump" workflow
3. Click "Run workflow"
4. Choose the release type (major/minor/patch)
5. Click "Run workflow"

### Option 2: Special Commit Message

Include `BREAKING CHANGE:` in your commit message footer:
```
feat: complete MVP feature set

BREAKING CHANGE: This release marks the production-ready MVP
```

### Option 3: Command Line

You can also run the version bump script locally:
```bash
node scripts/version-bump.js major  # for MVP release
node scripts/version-bump.js minor  # for feature release
node scripts/version-bump.js patch  # for bug fix release
```

Note: Local runs won't create git tags or push changes. Use this for testing or if you need to manually commit the version changes.

## MVP Release (v1.0.0)

When PackSentry is ready for its first production release:

1. **Ensure all MVP features are complete** and tested
2. **Use one of the manual version bump methods** to trigger a major version bump
3. The version will automatically change from `0.x.x` to `1.0.0`
4. A git tag `v1.0.0` will be created
5. This tag marks the official MVP release

After v1.0.0, normal semantic versioning continues:
- `1.0.0` → `1.0.1` (patch)
- `1.0.0` → `1.1.0` (minor)
- `1.0.0` → `2.0.0` (major/breaking)

## Accessing Version in Code

### Next.js Environment Variable

The version can be accessed in your Next.js application:

```typescript
// Read from package.json
import packageJson from '../package.json';
const version = packageJson.version;

// Or read from VERSION file
import fs from 'fs';
const version = fs.readFileSync('VERSION', 'utf8').trim();
```

### API Route Example

Create an API route to expose the version:

```typescript
// src/app/api/version/route.ts
import { readFileSync } from 'fs';
import { join } from 'path';

export async function GET() {
  const version = readFileSync(join(process.cwd(), 'VERSION'), 'utf8').trim();
  return Response.json({ version });
}
```

### Build-time Injection

You can also inject the version at build time using environment variables in `next.config.js`:

```javascript
const { readFileSync } = require('fs');
const version = readFileSync('./VERSION', 'utf8').trim();

module.exports = {
  env: {
    APP_VERSION: version,
  },
};
```

## Git Tags

Each version bump creates a git tag with the format `v{version}` (e.g., `v0.2.0`, `v1.0.0`). These tags:
- Mark release points in the project history
- Can be used for deployment triggers
- Enable easy rollback to specific versions
- Are automatically pushed to the repository

To view all tags:
```bash
git tag -l
```

To checkout a specific version:
```bash
git checkout v0.2.0
```

## Troubleshooting

### Version didn't bump

- Check that your commit messages follow conventional commit format
- Ensure commits are on the `dev` or `main` branch
- Verify the GitHub Actions workflow ran successfully
- Check workflow logs for errors

### Multiple commits, single bump

The workflow analyzes all commits since the last tag and determines the highest priority bump:
- If you have both `feat:` and `fix:` commits, it will do a minor bump (feat takes priority)
- If you have `feat:` and `BREAKING CHANGE:`, it will do a major bump

### Manual version edits

**Don't manually edit `package.json` or `VERSION` file.** The automated system will overwrite manual changes. If you need a specific version, use the manual workflow trigger instead.

## Related Documentation

- `CONTRIBUTING.md` - Commit message conventions
- `.github/workflows/version-bump.yml` - CI/CD workflow definition
- `scripts/version-bump.js` - Version bumping script

