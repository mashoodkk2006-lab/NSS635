import { execFile, execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export type BgRemovalProvider = "remove.bg" | "local-rembg" | null;

const globalForBg = globalThis as unknown as {
  __localRembgAvailable?: boolean;
};

function getPythonCommand(): string {
  return process.env.PYTHON_PATH?.trim() || "python";
}

function getScriptPath(): string {
  return path.join(/*turbopackIgnore: true*/ process.cwd(), "scripts", "remove_bg.py");
}

export function isLocalRembgAvailable(): boolean {
  if (typeof globalForBg.__localRembgAvailable === "boolean") {
    return globalForBg.__localRembgAvailable;
  }

  try {
    const scriptPath = getScriptPath();
    if (!fs.existsSync(/*turbopackIgnore: true*/ scriptPath)) {
      globalForBg.__localRembgAvailable = false;
      return false;
    }
    execFileSync(/*turbopackIgnore: true*/ getPythonCommand(), ["-c", "import rembg, PIL"], {
      stdio: "ignore",
      timeout: 8000,
    });
    globalForBg.__localRembgAvailable = true;
    return true;
  } catch {
    globalForBg.__localRembgAvailable = false;
    return false;
  }
}

export function getBgRemovalCapabilities(): {
  configured: boolean;
  provider: BgRemovalProvider;
} {
  if (process.env.REMOVE_BG_API_KEY?.trim()) {
    return { configured: true, provider: "remove.bg" };
  }
  if (isLocalRembgAvailable()) {
    return { configured: true, provider: "local-rembg" };
  }
  return { configured: false, provider: null };
}

export async function removeBackgroundLocally(
  inputPath: string,
  outputPath: string
): Promise<void> {
  const scriptPath = getScriptPath();
  await execFileAsync(/*turbopackIgnore: true*/ getPythonCommand(), [scriptPath, inputPath, outputPath], {
    timeout: 60000,
    maxBuffer: 4 * 1024 * 1024,
  });

  if (!fs.existsSync(/*turbopackIgnore: true*/ outputPath)) {
    throw new Error("Background removal finished without producing an output image.");
  }
}
