// Prints the Roku BrightScript console (port 8085) for a few seconds.
import net from "node:net";
const ip = process.env.ROKU_IP;
const secs = Number(process.argv[2] || 8);
const sock = net.connect(8085, ip);
sock.setEncoding("utf8");
sock.on("data", (d) => process.stdout.write(d));
sock.on("error", (e) => console.error("console error", e.message));
setTimeout(() => { sock.destroy(); process.exit(0); }, secs * 1000);
