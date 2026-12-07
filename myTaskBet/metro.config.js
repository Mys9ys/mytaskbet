const path = require('path');
const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '..');

/** RN app lives in myTaskBet/; ignore legacy root node_modules for resolution */
const config = {
  watchFolders: [projectRoot],
  resolver: {
    blockList: [new RegExp(`^${escapeRegExp(workspaceRoot)}\\\\node_modules\\\\.*`)],
    nodeModulesPaths: [
      path.resolve(projectRoot, 'node_modules'),
      path.resolve(workspaceRoot, 'node_modules'),
    ],
  },
};

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = mergeConfig(getDefaultConfig(projectRoot), config);
