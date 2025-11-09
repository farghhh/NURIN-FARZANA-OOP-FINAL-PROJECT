//Main.js

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  mainWindow.loadFile('index.html');
}

app.whenReady().then(createWindow);

const dataPath = path.join(__dirname, "data.txt");

ipcMain.handle("save-review-data", async (event, data) => {
    try {
        fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
        console.log("✅ Reviews saved to:", dataPath);
        return { success: true, path: dataPath };
    } catch (err) {
        console.error("❌ Error saving reviews:", err);
        return { success: false, error: err.message };
    }
});

ipcMain.handle("load-review-data", async () => {
    try {
        if (fs.existsSync(dataPath)) {
            const content = fs.readFileSync(dataPath, "utf8");
            return JSON.parse(content);
        } else {
            return {};
        }
    } catch (err) {
        console.error("❌ Error reading data:", err);
        return {};
    }
});