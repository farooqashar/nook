const { createRequire } = require("node:module");

process.env.BABEL_ENV = "development";
process.env.NODE_ENV = "development";
require("react-scripts/config/env");

const configPath = require.resolve("react-scripts/config/webpackDevServer.config");
const createConfig = require(configPath);
const WebpackDevServer = createRequire(configPath)("webpack-dev-server");

WebpackDevServer.prototype.close ??= function () {
  return this.stop();
};

require.cache[configPath].exports = (...args) => {
  // Translate CRA 5's dev-server options to the webpack-dev-server 5 API.
  const { https, onBeforeSetupMiddleware, onAfterSetupMiddleware, ...config } =
    createConfig(...args);

  return {
    ...config,
    server: https ? { type: "https", options: https === true ? {} : https } : "http",
    setupExitSignals: false,
    setupMiddlewares(middlewares, devServer) {
      const collect = (target) =>
        Object.assign(Object.create(devServer), {
          app: {
            use(path, middleware) {
              target.push(middleware ? { path, middleware } : path);
            },
          },
        });
      const before = [];
      const after = [];
      onBeforeSetupMiddleware(collect(before));
      onAfterSetupMiddleware(collect(after));
      const bundle = middlewares.findIndex(({ name }) => name === "webpack-dev-middleware");
      middlewares.splice(bundle, 0, ...before);
      return [...middlewares, ...after];
    },
  };
};

require("react-scripts/scripts/start");
