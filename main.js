const { app, BrowserWindow } = require("electron");
const path = require("path");
const { fork } = require("child_process");

let mainWindow;
let nextServer;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    show: false, // hide until loaded
    autoHideMenuBar: true, // hide the menu bar
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  // Load the next.js server
  mainWindow.loadURL("http://localhost:3000");

  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    mainWindow.maximize();
  });

  mainWindow.on("closed", function () {
    mainWindow = null;
  });
}

// Start Next.js before opening the window
function startNextJs() {
  return new Promise((resolve, reject) => {
    nextServer = fork(path.join(__dirname, "server.js"), [], {
      cwd: __dirname,
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
      stdio: "pipe", // pipe to read output
    });

    nextServer.stdout.on("data", (data) => {
      const output = data.toString();
      console.log(output);
      // Resolve promise when Next.js is ready
      if (output.includes("Ready on http://localhost:3000")) {
        resolve();
      }
    });

    nextServer.stderr.on("data", (data) => {
      console.error(data.toString());
    });

    nextServer.on("error", (err) => {
      console.error("Failed to start Next.js process.", err);
      reject(err);
    });
  });
}

app.on("ready", async () => {
  try {
    await startNextJs();
    createWindow();
  } catch (err) {
    console.error("Initialization failed:", err);
    app.quit();
  }
});

app.on("window-all-closed", function () {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// Cleanup Next.js process when Electron app closes
app.on("will-quit", () => {
  if (nextServer) {
    nextServer.kill();
  }
});
