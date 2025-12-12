#!/usr/bin/env node

/**
 * Automatic version bumping script for PackSentry
 * 
 * Analyzes commits since last tag and bumps version according to conventional commits:
 * - feat: → minor bump (0.1.0 → 0.2.0)
 * - fix: → patch bump (0.1.0 → 0.1.1)
 * - BREAKING CHANGE: or feat!: → major bump (0.x.x → 1.0.0)
 * 
 * Updates both package.json and VERSION file, creates git tag, and commits changes.
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.resolve(__dirname, '..');
const PACKAGE_JSON = path.join(ROOT_DIR, 'package.json');
const VERSION_FILE = path.join(ROOT_DIR, 'VERSION');

// Get current version from package.json or VERSION file
function getCurrentVersion() {
  if (fs.existsSync(PACKAGE_JSON)) {
    const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON, 'utf8'));
    if (pkg.version) {
      return pkg.version;
    }
  }
  
  if (fs.existsSync(VERSION_FILE)) {
    return fs.readFileSync(VERSION_FILE, 'utf8').trim();
  }
  
  // Default to 0.1.0 if no version exists
  return '0.1.0';
}

// Parse version string into parts
function parseVersion(version) {
  const match = version.match(/^(\d+)\.(\d+)\.(\d+)(?:-.*)?$/);
  if (!match) {
    throw new Error(`Invalid version format: ${version}`);
  }
  return {
    major: parseInt(match[1], 10),
    minor: parseInt(match[2], 10),
    patch: parseInt(match[3], 10),
    raw: version
  };
}

// Bump version based on type
function bumpVersion(currentVersion, bumpType) {
  const parsed = parseVersion(currentVersion);
  
  switch (bumpType) {
    case 'major':
      // For MVP release, go from 0.x.x to 1.0.0
      if (parsed.major === 0) {
        return '1.0.0';
      }
      return `${parsed.major + 1}.0.0`;
    case 'minor':
      return `${parsed.major}.${parsed.minor + 1}.0`;
    case 'patch':
      return `${parsed.major}.${parsed.minor}.${parsed.patch + 1}`;
    default:
      throw new Error(`Unknown bump type: ${bumpType}`);
  }
}

// Get commits since last tag
function getCommitsSinceLastTag() {
  try {
    // Get the last tag
    const lastTag = execSync('git describe --tags --abbrev=0 2>/dev/null || echo ""', {
      encoding: 'utf8',
      cwd: ROOT_DIR
    }).trim();
    
    if (!lastTag) {
      // No tags exist, get all commits
      return execSync('git log --pretty=format:"%s"', {
        encoding: 'utf8',
        cwd: ROOT_DIR
      }).trim().split('\n').filter(Boolean);
    }
    
    // Get commits since last tag
    const commits = execSync(`git log ${lastTag}..HEAD --pretty=format:"%s"`, {
      encoding: 'utf8',
      cwd: ROOT_DIR
    }).trim();
    
    return commits ? commits.split('\n').filter(Boolean) : [];
  } catch (error) {
    console.warn('Warning: Could not get commits since last tag:', error.message);
    return [];
  }
}

// Determine bump type from commit messages
function determineBumpType(commits) {
  if (commits.length === 0) {
    return null; // No commits, no bump
  }
  
  let hasBreaking = false;
  let hasFeature = false;
  let hasFix = false;
  
  for (const commit of commits) {
    const message = commit.toLowerCase();
    
    // Check for breaking changes
    if (message.includes('breaking change:') || 
        message.includes('breaking:') ||
        message.match(/^feat!:/) ||
        message.match(/^fix!:/)) {
      hasBreaking = true;
    }
    
    // Check for features
    if (message.match(/^feat/)) {
      hasFeature = true;
    }
    
    // Check for fixes
    if (message.match(/^fix/)) {
      hasFix = true;
    }
  }
  
  // Priority: breaking > feature > fix
  if (hasBreaking) {
    return 'major';
  }
  if (hasFeature) {
    return 'minor';
  }
  if (hasFix) {
    return 'patch';
  }
  
  // No version-affecting changes (docs, chore, refactor, etc.)
  return null;
}

// Update package.json version
function updatePackageJson(newVersion) {
  if (!fs.existsSync(PACKAGE_JSON)) {
    // Create basic package.json if it doesn't exist
    const pkg = {
      name: 'packsentry',
      version: newVersion,
      description: 'Scan-to-verify packing for small ecommerce warehouses',
      private: true
    };
    fs.writeFileSync(PACKAGE_JSON, JSON.stringify(pkg, null, 2) + '\n');
    return;
  }
  
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON, 'utf8'));
  pkg.version = newVersion;
  fs.writeFileSync(PACKAGE_JSON, JSON.stringify(pkg, null, 2) + '\n');
}

// Update VERSION file
function updateVersionFile(newVersion) {
  fs.writeFileSync(VERSION_FILE, newVersion + '\n');
}

// Main execution
function main() {
  const currentVersion = getCurrentVersion();
  console.log(`Current version: ${currentVersion}`);
  
  // Check if manual bump type is provided (for MVP release)
  const manualBumpType = process.env.RELEASE_TYPE || process.argv[2];
  let bumpType;
  
  if (manualBumpType === 'major' || manualBumpType === 'minor' || manualBumpType === 'patch') {
    bumpType = manualBumpType;
    console.log(`Manual bump type specified: ${bumpType}`);
  } else {
    // Analyze commits
    const commits = getCommitsSinceLastTag();
    console.log(`Found ${commits.length} commit(s) since last tag`);
    
    bumpType = determineBumpType(commits);
    
    if (!bumpType) {
      console.log('No version-affecting changes detected. Version unchanged.');
      process.exit(0);
    }
    
    console.log(`Bump type determined: ${bumpType}`);
  }
  
  const newVersion = bumpVersion(currentVersion, bumpType);
  console.log(`New version: ${newVersion}`);
  
  // Update files
  updatePackageJson(newVersion);
  updateVersionFile(newVersion);
  
  console.log(`Updated ${PACKAGE_JSON} and ${VERSION_FILE} to version ${newVersion}`);
  
  // Write version info to file for CI/CD to use
  fs.writeFileSync(path.join(ROOT_DIR, '.version-output'), JSON.stringify({
    version: newVersion,
    changed: true,
    bumpType
  }));
}

if (require.main === module) {
  try {
    main();
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

module.exports = { getCurrentVersion, bumpVersion, determineBumpType };

