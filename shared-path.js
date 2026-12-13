const fs = require("node:fs");
const path = require("node:path");

// Inside the control room the live shared code is used. In this repository on its own, the copy in ./shared is.
const live = path.resolve(__dirname, "../packages/shared");
module.exports = fs.existsSync(live) ? live : path.resolve(__dirname, "shared");
