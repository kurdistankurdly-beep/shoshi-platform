// Runs once when the server starts. Only the Node.js server runs the morning jobs.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startDaily } = await import("./lib/daily-start");
    startDaily();
  }
}
