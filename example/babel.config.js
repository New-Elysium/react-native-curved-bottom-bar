const path = require('path');
const pak = require('../package.json');

module.exports = {
  presets: ['module:metro-react-native-babel-preset'],
  plugins: [
    [
      'module-resolver',
      {
        extensions: ['.tsx', '.ts', '.js', '.json'],
        alias: {
          [pak.name]: path.join(__dirname, '..', pak.source),
        },
      },
    ],
    // Must be last: https://docs.swmansion.com/react-native-reanimated/docs/fundamentals/getting-started
    'react-native-reanimated/plugin',
  ],
};
