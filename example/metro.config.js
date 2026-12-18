const path = require('path');
const escape = require('escape-string-regexp');
const pak = require('../package.json');

const root = path.resolve(__dirname, '..');

const modules = Object.keys({
  ...pak.peerDependencies,
});

module.exports = {
  projectRoot: __dirname,
  watchFolders: [root],

  // We need to make sure that only one version is loaded for peerDependencies
  // So we block them at the root, and resolve them from example's node_modules
  resolver: {
    blockList: new RegExp(
      modules
        .map((m) => {
          const base = path
            .join(root, 'node_modules', m)
            .split(/[\\\\/]+/)
            .map(escape)
            .join('[\\\\/]');
          return `^${base}($|[\\\\/].*)`;
        })
        .join('|')
    ),

    nodeModulesPaths: [path.join(__dirname, 'node_modules')],
  },

  transformer: {
    getTransformOptions: async () => ({
      transform: {
        experimentalImportSupport: false,
        inlineRequires: true,
      },
    }),
  },
};
