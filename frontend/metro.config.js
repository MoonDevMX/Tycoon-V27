// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");
const path = require('path');
const { FileStore } = require('metro-cache');

const config = getDefaultConfig(__dirname);

// Use a stable on-disk store (shared across web/android)
const root = process.env.METRO_CACHE_ROOT || path.join(__dirname, '.metro-cache');
config.cacheStores = [
  new FileStore({ root: path.join(root, 'cache') }),
];


// Container has limited inotify watchers — restrict watch scope and use polling for node_modules
config.watchFolders = [
  path.join(__dirname, 'src'),
  path.join(__dirname, 'app'),
  path.join(__dirname, 'assets'),
];
config.resolver.blockList = [
  /node_modules\/.*\/__tests__\/.*/,
  /node_modules\/.*\/test\/.*/,
  /node_modules\/.*\/tests\/.*/,
  /node_modules\/.*\/(android|ios|windows|macos)\/.*/,
  /\.git\/.*/,
];
config.watcher = {
  ...(config.watcher || {}),
  additionalExts: [],
  healthCheck: { enabled: false },
  watchman: { deferStates: ['hg.update'] },
  unstable_workerThreads: false,
};
config.maxWorkers = 2;

module.exports = config;
